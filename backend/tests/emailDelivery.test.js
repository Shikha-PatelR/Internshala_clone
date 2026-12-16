const test = require("node:test");
const assert = require("node:assert/strict");
const { getEmailDelivery, sendVerificationEmail } = require("../Services/emailDelivery");

const withEnvironment = async (values, callback) => {
  const previous = Object.fromEntries(
    Object.keys(values).map((key) => [key, process.env[key]]),
  );
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  try {
    await callback();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
};

test("sends OTP email through Brevo and gives it provider precedence", async () => {
  await withEnvironment(
    {
      BREVO_API_KEY: "brevo-test-key",
      RESEND_API_KEY: "resend-test-key",
      EMAIL_FROM: "verified@example.com",
      SMTP_HOST: undefined,
      SMTP_PORT: undefined,
      SMTP_USER: undefined,
      SMTP_PASSWORD: undefined,
    },
    async () => {
      const originalFetch = global.fetch;
      let request;
      global.fetch = async (...args) => {
        request = args;
        return { ok: true };
      };

      try {
        const delivery = getEmailDelivery();
        assert.equal(delivery.provider, "brevo");
        await sendVerificationEmail(delivery, {
          to: "student@example.com",
          subject: "Your verification code",
          text: "123456",
        });
        assert.equal(request[0], "https://api.brevo.com/v3/smtp/email");
        assert.equal(request[1].headers["api-key"], "brevo-test-key");
        assert.deepEqual(JSON.parse(request[1].body), {
          sender: { email: "verified@example.com" },
          to: [{ email: "student@example.com" }],
          subject: "Your verification code",
          textContent: "123456",
        });
      } finally {
        global.fetch = originalFetch;
      }
    },
  );
});

test("reports Brevo API failures to the existing OTP error handling", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: false,
    status: 401,
    text: async () => "Invalid API key",
  });

  try {
    await assert.rejects(
      sendVerificationEmail(
        { provider: "brevo", apiKey: "invalid", from: "verified@example.com" },
        { to: "student@example.com", subject: "Code", text: "123456" },
      ),
      /Brevo request failed \(401\): Invalid API key/,
    );
  } finally {
    global.fetch = originalFetch;
  }
});
