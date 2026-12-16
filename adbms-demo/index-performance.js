const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const collection = mongoose.connection.db.collection("transportrecords");
  const query = { type: "payments", "data.status": "Approved" };

  await collection.dropIndex("type_1_data.status_1").catch(() => {});
  const before = await collection.find(query).explain("executionStats");
  await collection.dropIndex("adbms_payment_status_compound").catch(() => {});
  await collection.createIndex({ type: 1, "data.status": 1 });
  const after = await collection.find(query).explain("executionStats");
  const indexes = await collection.indexes();

  console.log(JSON.stringify({
    query,
    beforeIndex: {
      nReturned: before.executionStats.nReturned,
      keysExamined: before.executionStats.totalKeysExamined,
      docsExamined: before.executionStats.totalDocsExamined,
      winningStage: before.queryPlanner.winningPlan.stage,
    },
    afterIndex: {
      nReturned: after.executionStats.nReturned,
      keysExamined: after.executionStats.totalKeysExamined,
      docsExamined: after.executionStats.totalDocsExamined,
      winningStage: after.queryPlanner.winningPlan.stage,
    },
    compoundIndexes: indexes.filter((index) => index.key && Object.keys(index.key).length > 1),
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
