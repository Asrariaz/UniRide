const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const bcrypt = require("bcryptjs");
const Account = require("../models/Account");
const StudentApplication = require("../models/StudentApplication");
const { accountDefinitions, provisionDemoAccounts } = require("../demoSeed");
const { app } = require("../server");

let server;
let origin;

function request(path, { method = "GET", body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const requestBody = body === undefined ? null : JSON.stringify(body);
    const request = http.request(`${origin}${path}`, {
      method,
      headers: {
        ...(requestBody ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
    }, (response) => {
      let payload = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { payload += chunk; });
      response.on("end", () => {
        resolve({ status: response.statusCode, body: payload ? JSON.parse(payload) : null, headers: response.headers });
      });
    });
    request.on("error", reject);
    if (requestBody) request.write(requestBody);
    request.end();
  });
}

function stubLogin(t, { role, active = true, passwordMatches = true }) {
  const account = {
    id: `test-${role}-id`,
    role,
    email: `test.${role}@iobm.edu.pk`,
    name: `Test ${role}`,
    active,
    studentId: role === "student" ? "IOBM-24-001" : "",
    driverId: role === "driver" ? "DRV-TEST-01" : "",
    area: "",
    profile: {},
    createdAt: new Date("2026-01-01T00:00:00Z"),
    passwordHash: "bcrypt-test-hash",
  };
  t.mock.method(Account, "findOne", (query) => ({
    select: async () => query.role === role ? account : null,
  }));
  const compare = t.mock.method(bcrypt, "compare", async () => passwordMatches);
  return { account, compare };
}

function queryResult(account) {
  return {
    select: async () => account,
    then: (resolve, reject) => Promise.resolve(account).then(resolve, reject),
  };
}

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("login rejects unsupported roles before account lookup", async () => {
  const response = await request("/api/auth/login", {
    method: "POST",
    body: { role: "owner", email: "person@iobm.edu.pk", password: "example" },
  });
  assert.equal(response.status, 400);
  assert.equal(typeof response.body.error, "string");
});

for (const role of ["student", "driver", "admin"]) {
  test(`successful ${role} login returns a signed token and matching account`, async (t) => {
    stubLogin(t, { role });
    const response = await request("/api/auth/login", {
      method: "POST",
      body: { role, email: `test.${role}@iobm.edu.pk`, password: "valid-test-password" },
    });
    assert.equal(response.status, 200);
    assert.equal(typeof response.body.token, "string");
    assert.equal(response.body.user.role, role);
  });
}

test("login rejects invalid passwords", async (t) => {
  stubLogin(t, { role: "student", passwordMatches: false });
  const response = await request("/api/auth/login", {
    method: "POST",
    body: { role: "student", email: "test.student@iobm.edu.pk", password: "wrong-password" },
  });
  assert.equal(response.status, 401);
});

test("login rejects an account used with the wrong role", async (t) => {
  stubLogin(t, { role: "student" });
  const response = await request("/api/auth/login", {
    method: "POST",
    body: { role: "driver", email: "test.student@iobm.edu.pk", password: "valid-test-password" },
  });
  assert.equal(response.status, 401);
});

test("login rejects inactive accounts without comparing their password", async (t) => {
  const { compare } = stubLogin(t, { role: "driver", active: false });
  const response = await request("/api/auth/login", {
    method: "POST",
    body: { role: "driver", email: "test.driver@iobm.edu.pk", password: "valid-test-password" },
  });
  assert.equal(response.status, 401);
  assert.equal(compare.mock.callCount(), 0);
});

test("valid application accepts local Pakistani phone format and omits optional schedule", async (t) => {
  t.mock.method(Account, "exists", async () => false);
  t.mock.method(StudentApplication, "exists", async () => false);
  t.mock.method(bcrypt, "hash", async () => "bcrypt-test-hash");
  let savedApplication;
  t.mock.method(StudentApplication, "create", async (application) => {
    savedApplication = application;
    return { id: "test-application-id", status: "pending" };
  });
  const response = await request("/api/applications", {
    method: "POST",
    body: {
      email: "  NEW.STUDENT@IOBM.EDU.PK ",
      password: "valid-test-password",
      profile: {
        name: " New Student ",
        id: "iobm-24-001",
        phone: "0300 123 4567",
        department: "Computer Science",
        semester: "4",
        area: "Gulshan-e-Iqbal",
        pickupPoint: "NIPA Chowrangi",
      },
    },
  });
  assert.equal(response.status, 202);
  assert.equal(response.body.status, "pending");
  assert.equal(savedApplication.email, "new.student@iobm.edu.pk");
  assert.equal(savedApplication.passwordHash, "bcrypt-test-hash");
  assert.equal(savedApplication.profile.id, "IOBM-24-001");
  assert.equal(savedApplication.profile.phone, "+92 300 123 4567");
  assert.equal("scheduleId" in savedApplication.profile, false);
});

test("invalid application details return field-specific validation errors", async () => {
  const response = await request("/api/applications", {
    method: "POST",
    body: {
      email: "not-an-iobm-email",
      password: "short",
      profile: {
        name: "",
        id: "bad-id",
        phone: "123",
        department: "",
        semester: "13",
        area: "",
        pickupPoint: "",
      },
    },
  });
  assert.equal(response.status, 400);
  for (const field of ["email", "password", "name", "studentId", "phone", "department", "semester", "area", "pickupPoint"]) {
    assert.equal(typeof response.body.fields[field], "string", `expected validation error for ${field}`);
  }
});

test("duplicate pending student applications are rejected", async (t) => {
  t.mock.method(Account, "exists", async () => false);
  t.mock.method(StudentApplication, "exists", async () => true);
  const response = await request("/api/applications", {
    method: "POST",
    body: {
      email: "new.student@iobm.edu.pk",
      password: "valid-test-password",
      profile: {
        name: "New Student",
        id: "IOBM-24-001",
        phone: "+92 300 123 4567",
        department: "Computer Science",
        semester: 4,
        area: "Gulshan-e-Iqbal",
        pickupPoint: "NIPA Chowrangi",
      },
    },
  });
  assert.equal(response.status, 409);
});

test("demo account provisioning preserves existing accounts and reuses an existing admin", async (t) => {
  const existingAdmin = { id: "existing-admin-id", role: "admin", email: "existing.admin@iobm.edu.pk", active: true };
  const existingByEmail = new Map(accountDefinitions
    .filter((definition) => definition.role !== "admin")
    .map((definition) => [definition.email, { id: `existing-${definition.role}`, role: definition.role, email: definition.email, active: true }]));
  t.mock.method(Account, "findOne", (query) => queryResult(query.email
    ? existingByEmail.get(query.email) || null
    : query.role === "admin" ? existingAdmin : null));
  const create = t.mock.method(Account, "create", async () => {
    throw new Error("Existing demo accounts must not be rewritten.");
  });
  const hash = t.mock.method(bcrypt, "hash", async () => {
    throw new Error("Existing passwords must not be rehashed.");
  });
  const previousPassword = process.env.DEMO_ACCOUNT_PASSWORD;
  delete process.env.DEMO_ACCOUNT_PASSWORD;
  t.after(() => {
    if (previousPassword === undefined) delete process.env.DEMO_ACCOUNT_PASSWORD;
    else process.env.DEMO_ACCOUNT_PASSWORD = previousPassword;
  });

  const accounts = await provisionDemoAccounts();
  assert.equal(accounts.size, accountDefinitions.length);
  assert.equal(accounts.get("demo.admin@iobm.edu.pk"), existingAdmin);
  assert.equal(create.mock.callCount(), 0);
  assert.equal(hash.mock.callCount(), 0);
});

test("demo account provisioning hashes a configured secret only for missing accounts", async (t) => {
  const existingAdmin = { id: "existing-admin-id", role: "admin", email: "existing.admin@iobm.edu.pk", active: true };
  const created = [];
  t.mock.method(Account, "findOne", (query) => queryResult(query.email
    ? null
    : query.role === "admin" ? existingAdmin : null));
  t.mock.method(bcrypt, "hash", async (password, rounds) => {
    assert.equal(password, "test-only-demo-password");
    assert.equal(rounds, 12);
    return "bcrypt-test-hash";
  });
  t.mock.method(Account, "create", async (account) => {
    created.push(account);
    return { ...account, id: `created-${created.length}` };
  });
  const previousPassword = process.env.DEMO_ACCOUNT_PASSWORD;
  process.env.DEMO_ACCOUNT_PASSWORD = "test-only-demo-password";
  t.after(() => {
    if (previousPassword === undefined) delete process.env.DEMO_ACCOUNT_PASSWORD;
    else process.env.DEMO_ACCOUNT_PASSWORD = previousPassword;
  });

  const accounts = await provisionDemoAccounts();
  assert.equal(created.length, accountDefinitions.filter((definition) => definition.role !== "admin").length);
  assert.equal(created.every((account) => account.passwordHash === "bcrypt-test-hash" && account.active), true);
  assert.equal(created.some((account) => account.role === "admin"), false);
  assert.equal(accounts.get("demo.admin@iobm.edu.pk"), existingAdmin);
});

test("demo seeding repairs only the configured student and driver demo credentials", async (t) => {
  const previousPassword = process.env.DEMO_ACCOUNT_PASSWORD;
  const demoPassword = "test-only-demo-password";
  const oldHash = await bcrypt.hash("old-test-password", 4);
  const records = new Map(accountDefinitions.map((definition) => {
    let saves = 0;
    return [definition.email, {
      ...definition,
      id: `existing-${definition.role}-${definition.email}`,
      passwordHash: oldHash,
      active: false,
      save: async function save() { saves += 1; this.saveCount = saves; },
    }];
  }));
  t.mock.method(Account, "findOne", (query) => queryResult(query.email
    ? records.get(query.email) || null
    : [...records.values()].find((account) => account.role === query.role) || null));
  const hash = t.mock.method(bcrypt, "hash", bcrypt.hash);
  process.env.DEMO_ACCOUNT_PASSWORD = demoPassword;
  t.after(() => {
    if (previousPassword === undefined) delete process.env.DEMO_ACCOUNT_PASSWORD;
    else process.env.DEMO_ACCOUNT_PASSWORD = previousPassword;
  });

  await provisionDemoAccounts();
  const student = records.get("demo.ayesha@iobm.edu.pk");
  const driver = records.get("demo.usman@iobm.edu.pk");
  const admin = records.get("demo.admin@iobm.edu.pk");
  assert.equal(await bcrypt.compare(demoPassword, student.passwordHash), true);
  assert.equal(await bcrypt.compare(demoPassword, driver.passwordHash), true);
  assert.equal(student.active, true);
  assert.equal(driver.active, true);
  assert.equal(student.saveCount, 1);
  assert.equal(driver.saveCount, 1);
  assert.equal(admin.passwordHash, oldHash);
  assert.equal(admin.active, false);
  assert.equal(admin.saveCount, undefined);
  const demoUsers = accountDefinitions.filter((definition) => definition.role !== "admin");
  assert.equal(hash.mock.callCount(), demoUsers.length);
  for (const definition of demoUsers) {
    const account = records.get(definition.email);
    assert.equal(await bcrypt.compare(demoPassword, account.passwordHash), true);
    assert.equal(account.active, true);
  }
});

test("the three seeded demo emails authenticate only with their configured roles", async (t) => {
  const previousPassword = process.env.DEMO_ACCOUNT_PASSWORD;
  const password = "test-only-demo-password";
  const accounts = new Map();
  t.mock.method(Account, "findOne", (query) => queryResult(query.email
    ? accounts.get(query.email) || null
    : [...accounts.values()].find((account) => account.role === query.role) || null));
  t.mock.method(Account, "create", async (definition) => {
    const account = {
      ...definition,
      id: `seeded-${accounts.size}`,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    };
    accounts.set(account.email, account);
    return account;
  });
  process.env.DEMO_ACCOUNT_PASSWORD = password;
  t.after(() => {
    if (previousPassword === undefined) delete process.env.DEMO_ACCOUNT_PASSWORD;
    else process.env.DEMO_ACCOUNT_PASSWORD = previousPassword;
  });

  await provisionDemoAccounts();
  const demoLogins = [
    ["student", "demo.ayesha@iobm.edu.pk"],
    ["driver", "demo.usman@iobm.edu.pk"],
    ["admin", "demo.admin@iobm.edu.pk"],
  ];
  for (const [role, email] of demoLogins) {
    const account = accounts.get(email);
    assert.equal(account.role, role);
    assert.equal(account.active, true);
    const response = await request("/api/auth/login", {
      method: "POST",
      body: { role, email, password },
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.user.role, role);
    assert.equal(typeof response.body.token, "string");
  }
});

test("account management requires authentication", async () => {
  const response = await request("/api/admin/accounts");
  assert.equal(response.status, 401);
  assert.equal(typeof response.body.error, "string");
});

test("chat messages can only be posted by an authenticated account", async () => {
  const response = await request("/api/chat/Gulshan-e-Iqbal", {
    method: "POST",
    body: { text: "A demo message" },
  });
  assert.equal(response.status, 401);
  assert.equal(typeof response.body.error, "string");
});

test("API base path and health endpoint report whether MongoDB is connected", async () => {
  const responses = await Promise.all([
    request("/api"),
    request("/api/health"),
  ]);
  for (const response of responses) {
    assert.ok([200, 503].includes(response.status));
    assert.ok(["ok", "database_unavailable"].includes(response.body.status));
  }
});

test("development frontend on port 5174 is allowed by CORS", async () => {
  const response = await request("/api/health", {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:5174",
      "Access-Control-Request-Method": "POST",
    },
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers?.["access-control-allow-origin"], "http://localhost:5174");
});

test("reservation management requires student authentication", async () => {
  const response = await request("/api/student/reservations", {
    method: "POST",
    body: { busId: "bus-gulshan", scheduleId: "schedule-mwf-am", seatNumber: 12, action: "request" },
  });
  assert.equal(response.status, 401);
  assert.equal(typeof response.body.error, "string");
});

test("attendance management requires driver authentication", async () => {
  const response = await request("/api/driver/attendance", {
    method: "PUT",
    body: { studentId: "IOBM-23-041", scheduleId: "schedule-mwf-am", status: "Present" },
  });
  assert.equal(response.status, 401);
  assert.equal(typeof response.body.error, "string");
});

test("MongoDB aggregation reports require admin authentication", async () => {
  const response = await request("/api/admin/reports");
  assert.equal(response.status, 401);
  assert.equal(typeof response.body.error, "string");
});
