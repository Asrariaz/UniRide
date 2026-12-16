const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema({
  slotId: { type: String, required: true, unique: true, trim: true },
  busId: { type: String, required: true, trim: true },
  scheduleId: { type: String, required: true, trim: true },
  seatNumber: { type: Number, required: true, min: 1 },
  studentId: { type: String, required: true, trim: true },
  studentName: { type: String, required: true, trim: true },
  status: { type: String, enum: ["Pending", "Approved", "Occupied", "Rejected", "Cancelled"], required: true },
  activeStudentScheduleKey: { type: String, default: undefined },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
  reviewedAt: { type: Date, default: null },
  occupiedAt: { type: Date, default: null },
}, { timestamps: true });

reservationSchema.index({ activeStudentScheduleKey: 1 }, { unique: true, sparse: true });
reservationSchema.index({ busId: 1, scheduleId: 1, status: 1 });
reservationSchema.index({ studentId: 1, scheduleId: 1, status: 1 });

module.exports = mongoose.model("Reservation", reservationSchema);
