const mongoose = require("mongoose");

const languageChangeSchema = new mongoose.Schema(
  {
    language: {
      type: String,
      enum: ["en", "es", "hi", "pt", "zh", "fr"],
      required: true,
    },
    changedAt: { type: Date, required: true },
    ipAddress: { type: String, default: "unknown" },
    browser: { type: String, default: "unknown" },
    device: { type: String, default: "unknown" },
  },
  { _id: false },
);

const userPreferenceSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true },
    language: {
      type: String,
      enum: ["en", "es", "hi", "pt", "zh", "fr"],
      default: "en",
    },
    history: { type: [languageChangeSchema], default: [] },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    otpRequestedAt: { type: Date, select: false },
    otpAttempts: { type: Number, select: false, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("UserPreference", userPreferenceSchema);
