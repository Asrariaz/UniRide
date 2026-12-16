const mongoose = require("mongoose");

const studentApplicationSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  profile: { type: mongoose.Schema.Types.Mixed, required: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });

studentApplicationSchema.index({ email: 1, status: 1 });
studentApplicationSchema.index({ email: 1 }, {
  unique: true,
  partialFilterExpression: { status: "pending" },
});
studentApplicationSchema.index({ "profile.id": 1 }, {
  unique: true,
  partialFilterExpression: { status: "pending", "profile.id": { $type: "string" } },
});

module.exports = mongoose.model("StudentApplication", studentApplicationSchema);
