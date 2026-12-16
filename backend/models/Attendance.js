const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  studentId: { type: String, required: true, trim: true },
  studentName: { type: String, required: true, trim: true },
  busId: { type: String, required: true, trim: true },
  scheduleId: { type: String, required: true, trim: true },
  serviceDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  status: { type: String, enum: ["Present", "Absent", "Excused"], required: true },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
}, { timestamps: true });

attendanceSchema.index({ studentId: 1, scheduleId: 1, serviceDate: 1 }, { unique: true });
attendanceSchema.index({ busId: 1, scheduleId: 1, serviceDate: 1, status: 1 });
attendanceSchema.index({ serviceDate: -1, scheduleId: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
