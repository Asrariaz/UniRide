const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });
require("dotenv").config({ path: path.join(__dirname, ".env.local"), override: true, quiet: true });
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Account = require("./models/Account");

const expectedAccounts = [
  { email: "demo.ayesha@iobm.edu.pk", role: "student" },
  { email: "demo.usman@iobm.edu.pk", role: "driver" },
  { email: "demo.admin@iobm.edu.pk", role: "admin" },
];

async function main() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error("MONGODB_URI (or MONGO_URI) must be configured.");
  await mongoose.connect(uri);

  let allPassed = true;
  const results = [];
  for (const expected of expectedAccounts) {
    const account = await Account.findOne({ email: expected.email }).select("+passwordHash").lean();
    const roleMatches = account?.role === expected.role;
    const active = account?.active === true;
    const passwordMatches = account && process.env.DEMO_ACCOUNT_PASSWORD
      ? await bcrypt.compare(process.env.DEMO_ACCOUNT_PASSWORD, account.passwordHash)
      : null;
    const result = {
      email: expected.email,
      expectedRole: expected.role,
      exists: Boolean(account),
      roleMatches,
      active,
      passwordMatches,
    };
    results.push(result);
    if (!result.exists || !roleMatches || !active || passwordMatches === false) allPassed = false;
  }

  console.log(JSON.stringify({
    database: mongoose.connection.name,
    demoPasswordConfigured: Boolean(process.env.DEMO_ACCOUNT_PASSWORD),
    accounts: results,
    passed: allPassed && results.every((result) => result.passwordMatches === true),
  }, null, 2));
  if (!allPassed || results.some((result) => result.passwordMatches !== true)) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error("Could not verify demo accounts:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
