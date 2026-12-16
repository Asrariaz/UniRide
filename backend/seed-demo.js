const mongoose = require("mongoose");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config({ path: path.join(__dirname, ".env.local"), override: true });

const { seedDemoData } = require("./demoSeed");

async function main() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) throw new Error("MONGO_URI (or MONGODB_URI) must be configured before seeding demo data.");
  await mongoose.connect(mongoUri);
  await seedDemoData();
  console.log("UniRide demo dataset is ready.");
}

main()
  .catch((error) => {
    console.error("Could not seed UniRide demo data:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
