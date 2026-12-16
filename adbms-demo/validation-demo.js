const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const collection = mongoose.connection.db.collection("transportrecords");
  let rejected = false;
  let errorCode = null;
  try {
    await collection.insertOne({
      type: "unsupported-type",
      recordId: "",
      data: {},
    });
  } catch (error) {
    rejected = true;
    errorCode = error.code;
  }
  console.log(JSON.stringify({
    invalidDocument: { type: "unsupported-type", recordId: "", data: {} },
    rejected,
    mongoErrorCode: errorCode,
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
