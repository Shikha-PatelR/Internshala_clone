const nodemailer = require("nodemailer");

const getEmailDelivery = () => {
  const { EMAIL_FROM, BREVO_API_KEY, RESEND_API_KEY } = process.env;
  if (BREVO_API_KEY) {
    return EMAIL_FROM
      ? { provider: "brevo", from: EMAIL_FROM, apiKey: BREVO_API_KEY }
      : null;
  }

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
  if (delivery.provider === "brevo") {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": delivery.apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: delivery.from },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Brevo request failed (${response.status}): ${details}`);
    }
    return;
  }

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

module.exports = { getEmailDelivery, sendVerificationEmail };
