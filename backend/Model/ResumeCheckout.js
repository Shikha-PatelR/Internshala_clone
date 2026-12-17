const mongoose = require("mongoose");

const paymentAttemptSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true },
    status: {
      type: String,
      enum: ["created", "failed", "cancelled", "paid"],
      required: true,
    },
    paymentId: String,
    failureReason: String,
    createdAt: { type: Date, required: true },
    updatedAt: { type: Date, required: true },
  },
  { _id: false },
);

const resumeCheckoutSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, index: true },
    email: { type: String, required: true },
    title: { type: String, required: true },
    template: {
      type: String,
      enum: ["classic", "modern", "minimal"],
      required: true,
    },
    themeColor: { type: String, required: true },
    font: {
      type: String,
      enum: ["Helvetica", "Times-Roman", "Courier"],
      required: true,
    },
    details: { type: mongoose.Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ["otp_pending", "otp_verified", "payment_pending", "paid", "expired"],
      default: "otp_pending",
      index: true,
    },
    invoiceNumber: { type: String, required: true, unique: true },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    otpRequestedAt: { type: Date, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    otpVerifiedAt: Date,
    orderLockAt: { type: Date, select: false },
    paymentAttempts: { type: [paymentAttemptSchema], default: [] },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("ResumeCheckout", resumeCheckoutSchema);
