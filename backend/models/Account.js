const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema({
  role: { type: String, enum: ["student", "driver", "admin"], required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  name: { type: String, required: true, trim: true },
  active: { type: Boolean, default: true },
  studentId: { type: String, default: "" },
  driverId: { type: String, default: "" },
  area: { type: String, default: "" },
  profile: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

accountSchema.index({ role: 1, active: 1 });
accountSchema.index({ role: 1, studentId: 1 }, {
  unique: true,
  partialFilterExpression: { role: "student" },
});
accountSchema.index({ role: 1, driverId: 1 }, {
  unique: true,
  partialFilterExpression: { role: "driver" },
});

module.exports = mongoose.model("Account", accountSchema);
