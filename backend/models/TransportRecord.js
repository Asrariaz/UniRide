const mongoose = require("mongoose");

const transportRecordSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["students", "drivers", "buses", "routes", "schedules", "payments", "attendance", "journeys", "notifications", "unauthorizedAttempts"],
    required: true,
  },
  recordId: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true });

transportRecordSchema.index({ type: 1, recordId: 1 }, { unique: true });
transportRecordSchema.index({ type: 1, "data.area": 1 });
transportRecordSchema.index({ type: 1, "data.status": 1 });
transportRecordSchema.index({ type: 1, "data.studentId": 1 });
transportRecordSchema.index({ type: 1, "data.busId": 1, "data.scheduleId": 1 });
transportRecordSchema.index({ type: 1, "data.reference": 1 }, {
  unique: true,
  partialFilterExpression: { type: "payments", "data.reference": { $type: "string" } },
});

module.exports = mongoose.model("TransportRecord", transportRecordSchema);
