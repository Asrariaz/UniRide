const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  const result = { database: db.databaseName, stats: await db.stats(), collections: [] };
  for (const { name } of collections) {
    const collection = db.collection(name);
    const projection = name === "accounts"
      ? { passwordHash: 0 }
      : name === "transportrecords"
        ? { "data.receiptDataUrl": 0 }
        : {};
    result.collections.push({
      name,
      documentCount: await collection.countDocuments(),
      indexes: await collection.indexes(),
      sample: await collection.find({}, { projection }).limit(2).toArray(),
    });
  }
  console.log(JSON.stringify(result, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
