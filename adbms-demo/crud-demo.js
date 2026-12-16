const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");
const Account = require("../backend/models/Account");
const Attendance = require("../backend/models/Attendance");
const Reservation = require("../backend/models/Reservation");
const TransportRecord = require("../backend/models/TransportRecord");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const studentId = "ADBMS-TEST-001";
  const paymentId = "payment-adbms-crud-test";
  const slotId = "adbms-crud-bus:adbms-crud-schedule:99";
  let accountId = null;

  await Account.deleteMany({ email: "adbms.crud.test@iobm.edu.pk" });
  await TransportRecord.deleteMany({ recordId: { $in: [paymentId] } });
  await Reservation.deleteMany({ slotId });
  await Attendance.deleteMany({ studentId });

  const student = await Account.create({
    role: "student", email: "adbms.crud.test@iobm.edu.pk", passwordHash: "$2b$12$AdbmsCrudTestHashOnlyPlaceholderValue",
    name: "ADBMS CRUD Student", active: true, studentId, area: "Gulshan-e-Iqbal", profile: { id: studentId, name: "ADBMS CRUD Student" },
  });
  accountId = student.id;

  const payment = await TransportRecord.create({
    type: "payments", recordId: paymentId,
    data: { id: paymentId, studentId, studentName: student.name, semester: "ADBMS Demo", reference: "ADBMS-CRUD-REF", paymentDate: "2026-12-14", amount: 62500, method: "Demo", status: "Pending" },
  });
  const reservation = await Reservation.create({
    slotId, busId: "adbms-crud-bus", scheduleId: "adbms-crud-schedule", seatNumber: 99,
    studentId, studentName: student.name, status: "Pending", requestedBy: student.id,
  });
  const attendance = await Attendance.create({
    studentId, studentName: student.name, busId: "adbms-crud-bus", scheduleId: "adbms-crud-schedule",
    serviceDate: "2026-12-14", status: "Absent", markedBy: student.id,
  });

  payment.data.status = "Approved";
  payment.markModified("data");
  await payment.save();
  reservation.status = "Approved";
  reservation.reviewedBy = student.id;
  await reservation.save();
  attendance.status = "Present";
  await attendance.save();

  const readback = {
    account: await Account.findById(accountId).lean(),
    payment: await TransportRecord.findOne({ recordId: paymentId }).lean(),
    reservation: await Reservation.findOne({ slotId }).lean(),
    attendance: await Attendance.findOne({ studentId }).lean(),
  };

  await Attendance.deleteOne({ _id: attendance.id });
  await Reservation.deleteOne({ _id: reservation.id });
  await TransportRecord.deleteOne({ _id: payment.id });
  await Account.deleteOne({ _id: student.id });

  console.log(JSON.stringify({
    operations: ["CREATE", "READ", "UPDATE payment status", "UPDATE attendance", "UPDATE reservation", "DELETE test records"],
    readback: {
      accountCreated: Boolean(readback.account),
      paymentStatus: readback.payment?.data?.status,
      reservationStatus: readback.reservation?.status,
      attendanceStatus: readback.attendance?.status,
    },
    testCleanup: "completed",
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
