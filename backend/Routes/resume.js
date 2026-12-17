const crypto = require("crypto");
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const Resume = require("../Model/Resume");
const ResumeCheckout = require("../Model/ResumeCheckout");
const { requireFirebaseUser } = require("../middleware/firebaseAuth");
const { createResumePdf, validateResume } = require("../Services/resumePdf");
const {
  getEmailDelivery,
  sendVerificationEmail,
} = require("../Services/emailDelivery");

const router = express.Router();
const otpLifetimeMs = 5 * 60 * 1000;
const otpCooldownMs = 5 * 60 * 1000;
const checkoutLifetimeMs = 10 * 60 * 1000;
const maxOtpAttempts = 5;
const amountPaise = 5000;
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many verification requests; try again later" },
});

const requirePremiumStudent = (req, res, next) => {
  if (req.firebaseUser?.premium !== true) {
    return res.status(403).json({ error: "A Premium student account is required" });
  }
  return next();
};

const otpDigest = (uid, sessionId, code) =>
  crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${uid}:${sessionId}:${code}`)
    .digest("hex");

const getRazorpayConfig = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  return RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET
    ? { keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET }
    : null;
};

const razorpayRequest = async (path, method, body, config) => {
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(
        `${config.keyId}:${config.keySecret}`,
      ).toString("base64")}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) {
    const message = result?.error?.description || "Payment service request failed";
    throw new Error(message);
  }
  return result;
};

const validObjectId = (value) => /^[a-f\d]{24}$/i.test(value || "");
const publicResume = (resume) => {
  const value = resume.toObject ? resume.toObject() : resume;
  delete value.pdf;
  return value;
};

const savePaidResume = async (session, orderId, paymentId) => {
  let resume = await Resume.findOne({
    firebaseUid: session.firebaseUid,
    checkoutSessionId: session._id,
  }).select("-pdf");
  if (!resume) {
    const pdf = await createResumePdf(session);
    if (pdf.length > 10 * 1024 * 1024) {
      throw new Error("Generated resume exceeds the storage limit");
    }
    for (let attempt = 0; attempt < 3 && !resume; attempt += 1) {
      const version =
        (await Resume.countDocuments({ firebaseUid: session.firebaseUid })) + 1;
      try {
        resume = await Resume.create({
          firebaseUid: session.firebaseUid,
          email: session.email,
          title: session.title,
          version,
          template: session.template,
          themeColor: session.themeColor,
          font: session.font,
          details: session.details,
          pdf,
          checkoutSessionId: session._id,
          invoice: {
            invoiceNumber: session.invoiceNumber,
            issuedAt: new Date(),
            amountPaise,
            currency: "INR",
            orderId,
            paymentId,
          },
        });
      } catch (error) {
        if (error?.code !== 11000) throw error;
        resume = await Resume.findOne({
          firebaseUid: session.firebaseUid,
          checkoutSessionId: session._id,
        }).select("-pdf");
      }
    }
    if (!resume) {
      throw new Error("Payment was verified; resume generation is retrying");
    }
  }

  await ResumeCheckout.updateOne(
    { _id: session._id, firebaseUid: session.firebaseUid },
    {
      $set: {
        status: "paid",
        resumeId: resume._id,
        "paymentAttempts.$[attempt].status": "paid",
        "paymentAttempts.$[attempt].paymentId": paymentId,
        "paymentAttempts.$[attempt].updatedAt": new Date(),
      },
    },
    { arrayFilters: [{ "attempt.orderId": orderId }] },
  );
  const existingDefault = await Resume.findOne({
    firebaseUid: session.firebaseUid,
    isDefault: true,
  }).select("_id");
  if (!existingDefault) {
    try {
      await Resume.updateOne(
        { _id: resume._id, firebaseUid: session.firebaseUid },
        { $set: { isDefault: true } },
      );
      resume.isDefault = true;
    } catch (error) {
      if (error?.code !== 11000) throw error;
    }
  }
  return resume;
};

const findCapturedPayment = async (session, config) => {
  for (const attempt of session.paymentAttempts) {
    const orderPayments = await razorpayRequest(
      `/orders/${encodeURIComponent(attempt.orderId)}/payments`,
      "GET",
      null,
      config,
    );
    const candidate = orderPayments.items?.find(
      (payment) =>
        ["captured", "authorized"].includes(payment.status) &&
        payment.order_id === attempt.orderId &&
        payment.amount === amountPaise &&
        payment.currency === "INR",
    );
    if (!candidate) continue;

    if (candidate.status === "authorized") {
      await razorpayRequest(
        `/payments/${encodeURIComponent(candidate.id)}/capture`,
        "POST",
        { amount: amountPaise, currency: "INR" },
        config,
      );
    }
    const payment = await razorpayRequest(
      `/payments/${encodeURIComponent(candidate.id)}`,
      "GET",
      null,
      config,
    );
    if (payment.status === "captured") {
      return { orderId: attempt.orderId, payment };
    }
  }
  return null;
};

router.use(requireFirebaseUser, requirePremiumStudent);

router.get("/", async (req, res) => {
  try {
    const [resumes, checkouts] = await Promise.all([
      Resume.find({ firebaseUid: req.firebaseUser.uid })
        .select("-pdf")
        .sort({ createdAt: -1 })
        .lean(),
      ResumeCheckout.find({ firebaseUid: req.firebaseUser.uid })
        .select("title invoiceNumber status paymentAttempts createdAt updatedAt")
        .sort({ createdAt: -1 })
        .lean(),
    ]);
    return res.status(200).json({
      resumes,
      paymentHistory: checkouts.map((checkout) => ({
        checkoutId: checkout._id,
        title: checkout.title,
        invoiceNumber: checkout.invoiceNumber,
        status: checkout.status,
        attempts: checkout.paymentAttempts,
        createdAt: checkout.createdAt,
        updatedAt: checkout.updatedAt,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch resume history:", error);
    return res.status(500).json({ error: "Failed to fetch resume history" });
  }
});

router.post("/checkout/otp", otpLimiter, async (req, res) => {
  const user = req.firebaseUser;
  if (!user.email || user.email_verified !== true) {
    return res.status(403).json({ error: "A verified account email is required" });
  }
  if (!process.env.OTP_SECRET || process.env.OTP_SECRET.length < 32) {
    return res.status(503).json({ error: "Email verification is not configured" });
  }
  const delivery = getEmailDelivery();
  if (!delivery) {
    return res.status(503).json({ error: "Email delivery is not configured" });
  }

  let resume;
  try {
    resume = validateResume(req.body?.resume, user.email);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  try {
    const recent = await ResumeCheckout.findOne({
      firebaseUid: user.uid,
      createdAt: { $gt: new Date(Date.now() - otpCooldownMs) },
    }).select("_id");
    if (recent) {
      return res.status(429).json({
        error: "Please wait before requesting another verification code",
        retryAfterSeconds: Math.ceil(otpCooldownMs / 1000),
      });
    }

    const session = await ResumeCheckout.create({
      firebaseUid: user.uid,
      email: user.email,
      ...resume,
      invoiceNumber: `INV-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      otpHash: "pending",
      otpExpiresAt: new Date(Date.now() + otpLifetimeMs),
      otpRequestedAt: new Date(),
      otpAttempts: 0,
    });
    const code = String(crypto.randomInt(100000, 1000000));
    const digest = otpDigest(user.uid, String(session._id), code);
    await ResumeCheckout.updateOne(
      { _id: session._id, firebaseUid: user.uid },
      { $set: { otpHash: digest } },
    );

    try {
      await sendVerificationEmail(delivery, {
        to: user.email,
        subject: "Your InternArea Resume Builder verification code",
        text: `Your verification code is ${code}. It expires in five minutes. If you did not request this code, you can ignore this email.`,
      });
    } catch (error) {
      await ResumeCheckout.deleteOne({ _id: session._id, firebaseUid: user.uid });
      throw error;
    }

    return res.status(202).json({
      sessionId: String(session._id),
      email: user.email,
      expiresInSeconds: otpLifetimeMs / 1000,
      message: "Verification code sent",
    });
  } catch (error) {
    console.error("Failed to start resume checkout:", error);
    return res.status(503).json({ error: "Unable to send verification code" });
  }
});

router.post("/checkout/verify", async (req, res) => {
  const sessionId = req.body?.sessionId;
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!validObjectId(sessionId)) {
    return res.status(400).json({ error: "Invalid checkout session" });
  }
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: "Enter the 6-digit verification code" });
  }
  if (!process.env.OTP_SECRET || process.env.OTP_SECRET.length < 32) {
    return res.status(503).json({ error: "Email verification is not configured" });
  }

  try {
    const session = await ResumeCheckout.findOne({
      _id: sessionId,
      firebaseUid: req.firebaseUser.uid,
      status: "otp_pending",
    }).select("+otpHash +otpExpiresAt +otpAttempts");
    if (!session?.otpHash || !session.otpExpiresAt) {
      return res.status(410).json({ error: "Request a new verification code" });
    }
    const now = new Date();
    if (session.otpExpiresAt <= now) {
      await ResumeCheckout.updateOne(
        { _id: session._id, firebaseUid: req.firebaseUser.uid },
        { $set: { status: "expired" }, $unset: { otpHash: 1 } },
      );
      return res.status(410).json({ error: "Verification code expired" });
    }
    if (session.otpAttempts >= maxOtpAttempts) {
      return res.status(429).json({ error: "Too many attempts; request a new code" });
    }

    const expected = Buffer.from(session.otpHash, "hex");
    const supplied = Buffer.from(
      otpDigest(req.firebaseUser.uid, String(session._id), code),
      "hex",
    );
    if (
      expected.length !== supplied.length ||
      !crypto.timingSafeEqual(expected, supplied)
    ) {
      const attempts = session.otpAttempts + 1;
      const update = { $inc: { otpAttempts: 1 } };
      if (attempts >= maxOtpAttempts) {
        update.$set = { status: "expired" };
        update.$unset = { otpHash: 1 };
      }
      await ResumeCheckout.updateOne(
        {
          _id: session._id,
          firebaseUid: req.firebaseUser.uid,
          otpAttempts: { $lt: maxOtpAttempts },
        },
        update,
      );
      return res.status(attempts >= maxOtpAttempts ? 429 : 400).json({
        error:
          attempts >= maxOtpAttempts
            ? "Too many attempts; request a new code"
            : "Invalid verification code",
      });
    }

    const verified = await ResumeCheckout.findOneAndUpdate(
      {
        _id: session._id,
        firebaseUid: req.firebaseUser.uid,
        status: "otp_pending",
        otpHash: session.otpHash,
        otpExpiresAt: { $gt: now },
        otpAttempts: { $lt: maxOtpAttempts },
      },
      {
        $set: { status: "otp_verified", otpVerifiedAt: now },
        $unset: { otpHash: 1 },
      },
      { returnDocument: "after" },
    ).select("_id");
    if (!verified) {
      return res.status(410).json({ error: "Verification code expired or used" });
    }
    return res.status(200).json({ verified: true, message: "Email verified" });
  } catch (error) {
    console.error("Failed to verify resume email code:", error);
    return res.status(500).json({ error: "Failed to verify verification code" });
  }
});

router.post("/checkout/order", async (req, res) => {
  const sessionId = req.body?.sessionId;
  if (!validObjectId(sessionId)) {
    return res.status(400).json({ error: "Invalid checkout session" });
  }
  const config = getRazorpayConfig();
  if (!config) {
    return res.status(503).json({ error: "Razorpay is not configured" });
  }

  let session;
  try {
    session = await ResumeCheckout.findOne({
      _id: sessionId,
      firebaseUid: req.firebaseUser.uid,
      status: { $in: ["otp_verified", "payment_pending"] },
    }).select("+orderLockAt");
    if (!session) {
      return res.status(410).json({ error: "Verify your email before payment" });
    }
    if (session.status === "payment_pending") {
      const existing = session.paymentAttempts
        .slice()
        .reverse()
        .find((attempt) => attempt.status === "created");
      if (existing) {
        return res.status(200).json({
          orderId: existing.orderId,
          amount: amountPaise,
          currency: "INR",
          keyId: config.keyId,
          invoiceNumber: session.invoiceNumber,
        });
      }
      if (
        session.orderLockAt &&
        Date.now() - session.orderLockAt.getTime() < 30_000
      ) {
        return res.status(409).json({ error: "Payment order is being prepared" });
      }
    }
    if (session.paymentAttempts.length > 0) {
      const completedPayment = await findCapturedPayment(session, config);
      if (completedPayment) {
        const resume = await savePaidResume(
          session,
          completedPayment.orderId,
          completedPayment.payment.id,
        );
        return res.status(200).json({
          completed: true,
          resume: publicResume(resume),
        });
      }
    }
    if (
      !session.otpVerifiedAt ||
      session.otpVerifiedAt.getTime() < Date.now() - checkoutLifetimeMs
    ) {
      return res.status(410).json({ error: "Email verification expired; request a new code" });
    }

    const claimed = await ResumeCheckout.findOneAndUpdate(
      {
        _id: session._id,
        firebaseUid: req.firebaseUser.uid,
        status: session.status,
        $or: [
          { orderLockAt: { $exists: false } },
          { orderLockAt: { $lt: new Date(Date.now() - 30_000) } },
        ],
      },
      {
        $set: {
          status: "payment_pending",
          orderLockAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
    if (!claimed) {
      return res.status(409).json({ error: "Payment order is already being prepared" });
    }

    let order;
    try {
      order = await razorpayRequest(
        "/orders",
        "POST",
        {
          amount: amountPaise,
          currency: "INR",
          receipt: String(claimed._id),
          notes: { firebaseUid: claimed.firebaseUid, invoiceNumber: claimed.invoiceNumber },
        },
        config,
      );
      if (
        typeof order.id !== "string" ||
        order.amount !== amountPaise ||
        order.currency !== "INR"
      ) {
        throw new Error("Razorpay returned an invalid payment order");
      }
    } catch (error) {
      await ResumeCheckout.updateOne(
        { _id: claimed._id, firebaseUid: req.firebaseUser.uid },
        {
          $set: { status: "otp_verified" },
          $unset: { orderLockAt: 1 },
        },
      );
      console.error("Razorpay order creation failed:", error);
      return res.status(502).json({ error: "Could not create the payment order" });
    }

    const now = new Date();
    await ResumeCheckout.updateOne(
      { _id: claimed._id, firebaseUid: req.firebaseUser.uid },
      {
        $push: {
          paymentAttempts: {
            orderId: order.id,
            status: "created",
            createdAt: now,
            updatedAt: now,
          },
        },
        $unset: { orderLockAt: 1 },
      },
    );
    return res.status(201).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: config.keyId,
      invoiceNumber: claimed.invoiceNumber,
    });
  } catch (error) {
    console.error("Failed to create resume payment order:", error);
    return res.status(500).json({ error: "Failed to create payment order" });
  }
});

router.post("/checkout/payment-failed", async (req, res) => {
  const { sessionId, orderId, reason, cancelled } = req.body || {};
  if (!validObjectId(sessionId) || typeof orderId !== "string") {
    return res.status(400).json({ error: "Invalid payment attempt" });
  }
  const now = new Date();
  const status = cancelled === true ? "cancelled" : "failed";
  try {
    await ResumeCheckout.updateOne(
      {
        _id: sessionId,
        firebaseUid: req.firebaseUser.uid,
        "paymentAttempts.orderId": orderId,
        status: { $ne: "paid" },
      },
      {
        $set: {
          status: "otp_verified",
          "paymentAttempts.$.status": status,
          "paymentAttempts.$.failureReason":
            typeof reason === "string" ? reason.slice(0, 300) : status,
          "paymentAttempts.$.updatedAt": now,
        },
      },
    );
    return res.status(200).json({ recorded: true });
  } catch (error) {
    console.error("Failed to record resume payment attempt:", error);
    return res.status(500).json({ error: "Failed to record payment attempt" });
  }
});

router.post("/checkout/complete", async (req, res) => {
  const { sessionId, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } =
    req.body || {};
  if (
    !validObjectId(sessionId) ||
    typeof orderId !== "string" ||
    typeof paymentId !== "string" ||
    typeof signature !== "string"
  ) {
    return res.status(400).json({ error: "Invalid payment confirmation" });
  }
  const config = getRazorpayConfig();
  if (!config) {
    return res.status(503).json({ error: "Razorpay is not configured" });
  }

  try {
    const session = await ResumeCheckout.findOne({
      _id: sessionId,
      firebaseUid: req.firebaseUser.uid,
      paymentAttempts: {
        $elemMatch: { orderId, status: { $in: ["created", "failed", "cancelled"] } },
      },
      status: { $in: ["payment_pending", "otp_verified"] },
    });
    if (!session) {
      const existing = await Resume.findOne({
        firebaseUid: req.firebaseUser.uid,
        checkoutSessionId: sessionId,
      }).select("-pdf");
      if (existing) return res.status(200).json({ resume: publicResume(existing) });
      return res.status(409).json({ error: "No active payment attempt was found" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", config.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    const expected = Buffer.from(expectedSignature, "hex");
    const supplied = Buffer.from(signature, "hex");
    if (
      expected.length !== supplied.length ||
      !crypto.timingSafeEqual(expected, supplied)
    ) {
      return res.status(400).json({ error: "Payment signature is invalid" });
    }

    const payment = await razorpayRequest(
      `/payments/${encodeURIComponent(paymentId)}`,
      "GET",
      null,
      config,
    );
    if (
      payment.status === "authorized" &&
      payment.order_id === orderId &&
      payment.amount === amountPaise &&
      payment.currency === "INR"
    ) {
      await razorpayRequest(
        `/payments/${encodeURIComponent(paymentId)}/capture`,
        "POST",
        { amount: amountPaise, currency: "INR" },
        config,
      );
    }
    const confirmedPayment = await razorpayRequest(
      `/payments/${encodeURIComponent(paymentId)}`,
      "GET",
      null,
      config,
    );
    if (
      confirmedPayment.status !== "captured" ||
      confirmedPayment.order_id !== orderId ||
      confirmedPayment.amount !== amountPaise ||
      confirmedPayment.currency !== "INR"
    ) {
      return res.status(402).json({ error: "Payment has not been successfully captured" });
    }

    const resume = await savePaidResume(session, orderId, paymentId);
    return res.status(201).json({ resume: publicResume(resume) });
  } catch (error) {
    console.error("Failed to complete resume payment:", error);
    return res.status(500).json({ error: "Payment could not be verified or resume generated" });
  }
});

router.post("/checkout/recover", async (req, res) => {
  const sessionId = req.body?.sessionId;
  if (!validObjectId(sessionId)) {
    return res.status(400).json({ error: "Invalid checkout session" });
  }
  const config = getRazorpayConfig();
  if (!config) {
    return res.status(503).json({ error: "Razorpay is not configured" });
  }

  try {
    const session = await ResumeCheckout.findOne({
      _id: sessionId,
      firebaseUid: req.firebaseUser.uid,
      status: { $in: ["otp_verified", "payment_pending"] },
    });
    if (!session) {
      const existing = await Resume.findOne({
        firebaseUid: req.firebaseUser.uid,
        checkoutSessionId: sessionId,
      }).select("-pdf");
      if (existing) return res.status(200).json({ resume: publicResume(existing) });
      return res.status(404).json({ error: "No recoverable payment was found" });
    }

    const completedPayment = await findCapturedPayment(session, config);
    if (completedPayment) {
      const resume = await savePaidResume(
        session,
        completedPayment.orderId,
        completedPayment.payment.id,
      );
      return res.status(200).json({ resume: publicResume(resume) });
    }
    return res.status(409).json({
      error: "No captured payment was found. You can retry the payment safely.",
    });
  } catch (error) {
    console.error("Failed to recover resume payment:", error);
    return res.status(500).json({ error: "Could not check payment status" });
  }
});

router.post("/:id/default", async (req, res) => {
  if (!validObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid resume ID" });
  }
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      firebaseUid: req.firebaseUser.uid,
    }).select("_id");
    if (!resume) return res.status(404).json({ error: "Resume not found" });
    await Resume.updateMany(
      { firebaseUid: req.firebaseUser.uid },
      { $set: { isDefault: false } },
    );
    await Resume.updateOne(
      { _id: resume._id, firebaseUid: req.firebaseUser.uid },
      { $set: { isDefault: true } },
    );
    return res.status(200).json({ defaultResumeId: String(resume._id) });
  } catch (error) {
    console.error("Failed to update default resume:", error);
    return res.status(500).json({ error: "Failed to update default resume" });
  }
});

router.get("/:id/download", async (req, res) => {
  if (!validObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid resume ID" });
  }
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      firebaseUid: req.firebaseUser.uid,
    }).select("+pdf");
    if (!resume) return res.status(404).json({ error: "Resume not found" });

    resume.downloads.push({ downloadedAt: new Date() });
    await resume.save();
    const fileName = `${resume.details.fullName.replace(/[^\w-]+/g, "_")}_resume.pdf`;
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Length": resume.pdf.length,
      "Cache-Control": "private, no-store",
    });
    return res.status(200).send(resume.pdf);
  } catch (error) {
    console.error("Failed to download resume:", error);
    return res.status(500).json({ error: "Failed to download resume" });
  }
});

module.exports = router;
