const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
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

test("student signup cannot provision an account with incomplete details", async () => {
  const response = await request("/api/applications", {
    method: "POST",
    body: { role: "admin", email: "person@iobm.edu.pk", password: "long-password" },
  });
  assert.equal(response.status, 400);
  assert.equal(typeof response.body.error, "string");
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
