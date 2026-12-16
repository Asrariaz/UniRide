const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");

async function run() {
  const uri = new URL(process.env.MONGODB_URI || process.env.MONGO_URI);
  uri.pathname = "/uniride_adbms_test";
  uri.searchParams.set("directConnection", "true");
  uri.searchParams.set("replicaSet", "rs0");

  await mongoose.connect(uri.toString());
  const db = mongoose.connection.db;
  const collection = db.collection("adbms_transaction_verification");
  const session = await mongoose.startSession();

  await collection.deleteMany({ key: { $in: ["commit-check", "rollback-check"] } });
  await session.withTransaction(async () => {
    await collection.insertOne({ key: "commit-check", createdAt: new Date() }, { session });
  });

  let rollbackObserved = false;
  try {
    await session.withTransaction(async () => {
      await collection.insertOne({ key: "rollback-check", createdAt: new Date() }, { session });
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
    replicaSet: "rs0",
    commitCount,
    rollbackCount,
    rollbackObserved: rollbackObserved && rollbackCount === 0,
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
