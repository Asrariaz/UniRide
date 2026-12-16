const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName) throw new Error("Transactions require MongoDB replica set rs0. Run the replica-set setup script first.");

  const db = mongoose.connection.db;
  const collection = db.collection("adbms_transaction_verification");
  await collection.deleteMany({ key: { $in: ["commit-check", "rollback-check"] } });
  const session = await mongoose.startSession();

  await session.withTransaction(async () => {
    await collection.insertOne({ key: "commit-check", result: "committed", createdAt: new Date() }, { session });
  });

  let rollbackObserved = false;
  try {
    await session.withTransaction(async () => {
      await collection.insertOne({ key: "rollback-check", result: "must disappear", createdAt: new Date() }, { session });
      throw new Error("INTENTIONAL_ROLLBACK");
    });
  } catch (error) {
    rollbackObserved = error.message === "INTENTIONAL_ROLLBACK";
  }

  const commitCount = await collection.countDocuments({ key: "commit-check" });
  const rollbackCount = await collection.countDocuments({ key: "rollback-check" });
  await collection.deleteMany({ key: { $in: ["commit-check", "rollback-check"] } });
  await session.endSession();
  console.log(JSON.stringify({
    replicaSet: hello.setName,
    commitCount,
    rollbackCount,
    rollbackObserved: rollbackObserved && rollbackCount === 0,
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
