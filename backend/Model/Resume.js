const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, index: true },
    email: { type: String, required: true },
    title: { type: String, required: true, maxlength: 100 },
    version: { type: Number, required: true },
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
    pdf: { type: Buffer, required: true, select: false },
    isDefault: { type: Boolean, default: false, index: true },
    checkoutSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
    },
    invoice: {
      invoiceNumber: { type: String, required: true },
      issuedAt: { type: Date, required: true },
      amountPaise: { type: Number, required: true },
      currency: { type: String, required: true, default: "INR" },
      orderId: { type: String, required: true },
      paymentId: { type: String, required: true },
    },
    downloads: {
      type: [
        new mongoose.Schema(
          { downloadedAt: { type: Date, required: true } },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true },
);

resumeSchema.index({ firebaseUid: 1, version: 1 }, { unique: true });
resumeSchema.index(
  { firebaseUid: 1, isDefault: 1 },
  { unique: true, partialFilterExpression: { isDefault: true } },
);

module.exports = mongoose.model("Resume", resumeSchema);
