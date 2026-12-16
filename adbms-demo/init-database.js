const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");
const { seedDemoData } = require("../backend/demoSeed");
const Account = require("../backend/models/Account");
const Attendance = require("../backend/models/Attendance");
const ChatMessage = require("../backend/models/ChatMessage");
const Notification = require("../backend/models/Notification");
const Reservation = require("../backend/models/Reservation");
const StudentApplication = require("../backend/models/StudentApplication");
const TransportRecord = require("../backend/models/TransportRecord");

async function applyValidator(db, name, validator) {
  const exists = await db.listCollections({ name }).hasNext();
  if (!exists) await db.createCollection(name);
  await db.command({ collMod: name, validator, validationLevel: "strict", validationAction: "error" });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  await applyValidator(db, "accounts", {
    $jsonSchema: {
      bsonType: "object",
      required: ["role", "email", "passwordHash", "name", "active"],
      properties: {
        role: { enum: ["student", "driver", "admin"] },
        email: { bsonType: "string", pattern: "^[^\\s@]+@iobm\\.edu\\.pk$" },
        passwordHash: { bsonType: "string", minLength: 20 },
        name: { bsonType: "string", minLength: 2 },
        active: { bsonType: "bool" },
      },
    },
  });
  await applyValidator(db, "transportrecords", {
    $jsonSchema: {
      bsonType: "object",
      required: ["type", "recordId", "data"],
      properties: {
        type: { enum: ["students", "drivers", "buses", "routes", "schedules", "payments", "attendance", "journeys", "notifications", "unauthorizedAttempts"] },
        recordId: { bsonType: "string", minLength: 1 },
        data: { bsonType: "object" },
      },
    },
  });
  await applyValidator(db, "reservations", {
    $jsonSchema: {
      bsonType: "object",
      required: ["slotId", "busId", "scheduleId", "seatNumber", "studentId", "studentName", "status", "requestedBy"],
      properties: {
        seatNumber: { bsonType: "int", minimum: 1 },
        status: { enum: ["Pending", "Approved", "Occupied", "Rejected", "Cancelled"] },
      },
    },
  });
  await applyValidator(db, "attendances", {
    $jsonSchema: {
      bsonType: "object",
      required: ["studentId", "studentName", "busId", "scheduleId", "serviceDate", "status"],
      properties: {
        serviceDate: { bsonType: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
        status: { enum: ["Present", "Absent", "Excused"] },
      },
    },
  });

  await Promise.all([
    Account.createIndexes(),
    Attendance.createIndexes(),
    ChatMessage.createIndexes(),
    Notification.createIndexes(),
    Reservation.createIndexes(),
    StudentApplication.createIndexes(),
    TransportRecord.createIndexes(),
  ]);
  await seedDemoData();
  console.log(JSON.stringify({
    database: db.databaseName,
    collectionValidation: "configured",
    indexes: "synchronized",
    demoData: "seeded idempotently",
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
