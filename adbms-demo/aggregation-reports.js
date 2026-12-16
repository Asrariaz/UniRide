const path = require("node:path");
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env"), quiet: true });
require("dotenv").config({ path: path.join(process.cwd(), "backend", ".env.local"), override: true, quiet: true });
const mongoose = require("mongoose");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const transport = db.collection("transportrecords");
  const reservations = db.collection("reservations");
  const attendance = db.collection("attendances");

  const [
    totalStudents,
    totalReservations,
    routePassengerCount,
    occupancy,
    paidVsUnpaid,
    monthlyPayments,
    attendancePercent,
    frequentRoutes,
  ] = await Promise.all([
    transport.countDocuments({ type: "students" }),
    reservations.countDocuments({}),
    transport.aggregate([
      { $match: { type: "students" } },
      { $group: { _id: { $ifNull: ["$data.routeId", "Unassigned"] }, passengerCount: { $sum: 1 } } },
      { $sort: { passengerCount: -1, _id: 1 } },
      { $project: { _id: 0, routeId: "$_id", passengerCount: 1 } },
    ]).toArray(),
    transport.aggregate([
      { $match: { type: "buses" } },
      { $project: { busId: "$recordId", code: "$data.code", capacity: "$data.capacity", plans: { $objectToArray: { $ifNull: ["$data.seatPlans", {}] } } } },
      { $unwind: "$plans" },
      { $project: { busId: 1, code: 1, capacity: 1, usedSeats: { $add: [
        { $size: { $objectToArray: { $ifNull: ["$plans.v.occupied", {}] } } },
        { $size: { $objectToArray: { $ifNull: ["$plans.v.reserved", {}] } } },
      ] } } },
      { $project: { busId: 1, code: 1, capacity: 1, usedSeats: 1, occupancyPercent: { $cond: [{ $gt: ["$capacity", 0] }, { $round: [{ $multiply: [{ $divide: ["$usedSeats", "$capacity"] }, 100] }, 2] }, 0] } } },
      { $sort: { code: 1 } },
    ]).toArray(),
    transport.aggregate([
      { $match: { type: "payments" } },
      { $group: { _id: "$data.status", paymentCount: { $sum: 1 }, studentCount: { $addToSet: "$data.studentId" } } },
      { $project: { status: "$_id", paymentCount: 1, uniqueStudents: { $size: "$studentCount" }, _id: 0 } },
      { $sort: { status: 1 } },
    ]).toArray(),
    transport.aggregate([
      { $match: { type: "payments", "data.paymentDate": { $type: "string" } } },
      { $project: { month: { $substrBytes: ["$data.paymentDate", 0, 7] }, status: "$data.status", amount: { $ifNull: ["$data.amount", 0] } } },
      { $group: { _id: "$month", approved: { $sum: { $cond: [{ $eq: ["$status", "Approved"] }, "$amount", 0] } }, unpaid: { $sum: { $cond: [{ $ne: ["$status", "Approved"] }, "$amount", 0] } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    attendance.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $group: { _id: null, total: { $sum: "$count" }, statuses: { $push: { status: "$_id", count: "$count" } } } },
      { $unwind: "$statuses" },
      { $project: { _id: 0, status: "$statuses.status", count: "$statuses.count", percentage: { $round: [{ $multiply: [{ $divide: ["$statuses.count", "$total"] }, 100] }, 2] } } },
    ]).toArray(),
    transport.aggregate([
      { $match: { type: "journeys" } },
      { $group: { _id: { $ifNull: ["$data.route", "$data.routeId"] }, useCount: { $sum: 1 } } },
      { $sort: { useCount: -1, _id: 1 } },
      { $limit: 10 },
    ]).toArray(),
  ]);

  console.log(JSON.stringify({
    totalStudents,
    totalReservations,
    routePassengerCount,
    busOccupancy: occupancy,
    paidVsUnpaid,
    monthlyTransportPayments: monthlyPayments,
    attendancePercentage: attendancePercent,
    mostFrequentlyUsedRoutes: frequentRoutes,
  }, null, 2));
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
