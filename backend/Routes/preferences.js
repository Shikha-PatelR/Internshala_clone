const crypto = require("crypto");
const express = require("express");
const nodemailer = require("nodemailer");
const { rateLimit } = require("express-rate-limit");
const UserPreference = require("../Model/UserPreference");
const { requireFirebaseUser } = require("../middleware/firebaseAuth");

const router = express.Router();
const supportedLanguages = ["en", "es", "hi", "pt", "zh", "fr"];
const otpLifetimeMs = 5 * 60 * 1000;
const otpCooldownMs = 5 * 60 * 1000;
const maxOtpAttempts = 5;
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many verification requests; try again later" },
});

const browserAndDevice = (userAgent = "") => {
  let browser = "Other";
  if (/Edg(?:A|iOS)?\//i.test(userAgent)) browser = "Edge";
  else if (/OPR\//i.test(userAgent)) browser = "Opera";
  else if (/Chrome\/|CriOS\//i.test(userAgent)) browser = "Chrome";
  else if (/Firefox\/|FxiOS\//i.test(userAgent)) browser = "Firefox";
  else if (/Safari\//i.test(userAgent)) browser = "Safari";

  let device = "Desktop";
  if (/iPad|Tablet/i.test(userAgent) || (/Android/i.test(userAgent) && !/Mobi/i.test(userAgent))) {
    device = "Tablet";
  } else if (/Mobi|iPhone|Android/i.test(userAgent)) {
    device = "Mobile";
  }

  return { browser, device };
};

const auditEntry = (req, language) => {
  const { browser, device } = browserAndDevice(req.get("user-agent") || "");
  return {
    language,
    changedAt: new Date(),
    ipAddress: req.ip || req.socket.remoteAddress || "unknown",
    browser,
    device,
  };
};

const getEmailDelivery = () => {
  const { EMAIL_FROM, RESEND_API_KEY } = process.env;
  if (RESEND_API_KEY) {
    return EMAIL_FROM
      ? { provider: "resend", from: EMAIL_FROM, apiKey: RESEND_API_KEY }
      : null;
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !EMAIL_FROM) {
    return null;
  }

  return {
    provider: "smtp",
    from: EMAIL_FROM,
    transporter: nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    }),
  };
};

const sendVerificationEmail = async (delivery, { to, subject, text }) => {
  if (delivery.provider === "resend") {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${delivery.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: delivery.from, to: [to], subject, text }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Resend request failed (${response.status}): ${details}`);
    }
    return;
  }

  await delivery.transporter.sendMail({ from: delivery.from, to, subject, text });
};

const otpDigest = (uid, code) =>
  crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${uid}:${code}`)
    .digest("hex");

router.use(requireFirebaseUser);

router.get("/", async (req, res) => {
  try {
    const preference = await UserPreference.findOne({
      firebaseUid: req.firebaseUser.uid,
    }).select("language history");
    return res.status(200).json({
      language: preference?.language || "en",
      history: preference?.history || [],
      configured: Boolean(preference),
    });
  } catch (error) {
    console.error("Failed to fetch language preference:", error);
    return res.status(500).json({ error: "Failed to fetch language preference" });
  }
});

router.put("/", async (req, res) => {
  const { language } = req.body || {};
  if (!supportedLanguages.includes(language)) {
    return res.status(400).json({ error: "Unsupported language" });
  }
  if (language === "fr") {
    return res.status(403).json({ error: "French requires email verification" });
  }

  try {
    const current = await UserPreference.findOne({
      firebaseUid: req.firebaseUser.uid,
    }).select("language");
    const update = {
      $set: { email: req.firebaseUser.email, language },
    };
    if (current?.language !== language) {
      update.$push = { history: auditEntry(req, language) };
    }

    const preference = await UserPreference.findOneAndUpdate(
      { firebaseUid: req.firebaseUser.uid },
      update,
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).select("language history");
    return res.status(200).json({
      language: preference.language,
      history: preference.history,
    });
  } catch (error) {
    console.error("Failed to save language preference:", error);
    return res.status(500).json({ error: "Failed to save language preference" });
  }
});

router.post("/otp", otpRequestLimiter, async (req, res) => {
  const user = req.firebaseUser;
  if (!user.email || user.email_verified !== true) {
    return res.status(403).json({ error: "A verified account email is required" });
  }
  if (!process.env.OTP_SECRET || process.env.OTP_SECRET.length < 32) {
    return res.status(503).json({ error: "Email verification is not configured" });
  }
  const emailDelivery = getEmailDelivery();
  if (!emailDelivery) {
    return res.status(503).json({ error: "Email delivery is not configured" });
  }

  const now = new Date();
  const code = String(crypto.randomInt(100000, 1000000));
  const digest = otpDigest(user.uid, code);

  try {
    await UserPreference.findOneAndUpdate(
      { firebaseUid: user.uid },
      { $setOnInsert: { email: user.email, language: "en" } },
      { upsert: true, setDefaultsOnInsert: true },
    );
    const preference = await UserPreference.findOneAndUpdate(
      {
        firebaseUid: user.uid,
        $or: [
          { otpRequestedAt: { $exists: false } },
          { otpRequestedAt: { $lte: new Date(now.getTime() - otpCooldownMs) } },
        ],
      },
      {
        $set: {
          email: user.email,
          otpHash: digest,
          otpExpiresAt: new Date(now.getTime() + otpLifetimeMs),
          otpRequestedAt: now,
          otpAttempts: 0,
        },
      },
      { returnDocument: "after" },
    );

    if (!preference) {
      return res.status(429).json({
        error: "Please wait before requesting another verification code",
        retryAfterSeconds: Math.ceil(otpCooldownMs / 1000),
      });
    }

    try {
      await sendVerificationEmail(emailDelivery, {
        to: user.email,
        subject: "Code de vérification de votre langue",
        text: `Votre code de vérification pour passer le site en français est : ${code}. Il expire dans 5 minutes. Si vous n'avez pas demandé ce code, ignorez cet e-mail.`,
      });
    } catch (error) {
      await UserPreference.updateOne(
        { firebaseUid: user.uid, otpHash: digest },
        { $unset: { otpHash: 1, otpExpiresAt: 1, otpRequestedAt: 1 }, $set: { otpAttempts: 0 } },
      );
      throw error;
    }

    return res.status(202).json({ message: "Verification code sent" });
  } catch (error) {
    console.error("Failed to send language verification code:", error);
    return res.status(503).json({ error: "Unable to send verification code" });
  }
});

router.post("/verify", async (req, res) => {
  const code =
    typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: "Enter the 6-digit verification code" });
  }
  if (!process.env.OTP_SECRET || process.env.OTP_SECRET.length < 32) {
    return res.status(503).json({ error: "Email verification is not configured" });
  }

  try {
    const preference = await UserPreference.findOne({
      firebaseUid: req.firebaseUser.uid,
    }).select("+otpHash +otpExpiresAt +otpAttempts");
    const now = new Date();
    if (!preference?.otpHash || !preference.otpExpiresAt) {
      return res.status(410).json({ error: "Request a new verification code" });
    }
    if (preference.otpExpiresAt <= now) {
      await UserPreference.updateOne(
        { firebaseUid: req.firebaseUser.uid },
        { $unset: { otpHash: 1, otpExpiresAt: 1, otpRequestedAt: 1 } },
      );
      return res.status(410).json({ error: "Verification code expired" });
    }
    if (preference.otpAttempts >= maxOtpAttempts) {
      return res.status(429).json({ error: "Too many attempts; request a new code" });
    }

    const expected = Buffer.from(preference.otpHash, "hex");
    const supplied = Buffer.from(otpDigest(req.firebaseUser.uid, code), "hex");
    if (
      expected.length !== supplied.length ||
      !crypto.timingSafeEqual(expected, supplied)
    ) {
      const attempts = preference.otpAttempts + 1;
      const update = { $inc: { otpAttempts: 1 } };
      if (attempts >= maxOtpAttempts) {
        update.$unset = { otpHash: 1, otpExpiresAt: 1, otpRequestedAt: 1 };
      }
      await UserPreference.updateOne(
        {
          firebaseUid: req.firebaseUser.uid,
          otpHash: preference.otpHash,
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

    const verified = await UserPreference.findOneAndUpdate(
      {
        firebaseUid: req.firebaseUser.uid,
        otpHash: preference.otpHash,
        otpExpiresAt: { $gt: now },
        otpAttempts: { $lt: maxOtpAttempts },
      },
      {
        $set: { language: "fr", email: req.firebaseUser.email },
        $push: { history: auditEntry(req, "fr") },
        $unset: { otpHash: 1, otpExpiresAt: 1, otpRequestedAt: 1 },
      },
      { returnDocument: "after", runValidators: true },
    ).select("language history");

    if (!verified) {
      return res.status(410).json({ error: "Verification code expired or used" });
    }
    return res.status(200).json({
      language: verified.language,
      history: verified.history,
    });
  } catch (error) {
    console.error("Failed to verify language code:", error);
    return res.status(500).json({ error: "Failed to verify language code" });
  }
});

module.exports = router;
