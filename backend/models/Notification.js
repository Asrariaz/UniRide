const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
  notificationId: { type: String, required: true, unique: true, trim: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  body: { type: String, required: true, trim: true, maxlength: 1000 },
  category: { type: String, required: true, trim: true, maxlength: 40 },
  roles: {
    type: [{ type: String, enum: ["student", "driver", "admin"] }],
    required: true,
    validate: (roles) => roles.length > 0,
  },
  studentId: { type: String, default: "" },
  driverId: { type: String, default: "" },
  busId: { type: String, default: "" },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "Account" }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
}, { timestamps: true });

notificationSchema.index({ roles: 1, createdAt: -1 });
notificationSchema.index({ studentId: 1, createdAt: -1 });
notificationSchema.index({ busId: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
