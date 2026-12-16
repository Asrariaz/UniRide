const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema({
  area: { type: String, required: true, trim: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
  senderName: { type: String, required: true, trim: true },
  text: { type: String, required: true, maxlength: 500, trim: true },
}, { timestamps: true });

chatMessageSchema.index({ area: 1, createdAt: -1 });
chatMessageSchema.index({ senderId: 1, createdAt: -1 });

module.exports = mongoose.model("ChatMessage", chatMessageSchema);
