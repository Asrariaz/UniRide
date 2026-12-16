const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const collection = mongoose.connection.db.collection("transportrecords");
  const result = await collection.find({ type: "students", "data.area": "Gulshan-e-Iqbal" }).explain("executionStats");
  console.log(JSON.stringify({
    namespace: result.queryPlanner.namespace,
    nReturned: result.executionStats.nReturned,
    totalKeysExamined: result.executionStats.totalKeysExamined,
    totalDocsExamined: result.executionStats.totalDocsExamined,
    winningStage: result.queryPlanner.winningPlan.stage,
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
