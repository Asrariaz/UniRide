
const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["student", "driver", "admin"],
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    active: {
      type: Boolean,
      default: true,
    },

    // Student approval status
    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },

    studentId: {
      type: String,
      default: "",
      trim: true,
    },

    driverId: {
      type: String,
      default: "",
      trim: true,
    },

    area: {
      type: String,
      default: "",
      trim: true,
    },

    profile: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Role and account status lookup
accountSchema.index({ role: 1, active: 1 });

// Unique student IDs
accountSchema.index(
  { role: 1, studentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      role: "student",
      studentId: { $type: "string", $gt: "" },
    },
  }
);

// Unique driver IDs
accountSchema.index(
  { role: 1, driverId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      role: "driver",
      driverId: { $type: "string", $gt: "" },
    },
  }
);

module.exports = mongoose.model("Account", accountSchema);
