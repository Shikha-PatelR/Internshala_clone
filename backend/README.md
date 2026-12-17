# Internshala_clone

## Language preferences and French verification

The backend stores the signed-in user's selected language and preference-change
history in MongoDB. Language preference routes are protected by Firebase ID
token verification. Changing to French requires a verified Firebase account
email and a one-time email code; the code expires after five minutes, permits
five verification attempts, and can be requested once per account every five
minutes. Requests are also rate-limited by IP. Other supported language codes
are `en`, `es`, `hi`, `pt`, `zh`, and `fr`.

Run the backend on Node.js 22 or later.

Configure these backend environment variables in addition to `DATABASE_URL`:
- Firebase Admin credentials, using `FIREBASE_SERVICE_ACCOUNT` with service-
  account JSON, `GOOGLE_APPLICATION_CREDENTIALS` with a service-account file
  path, or Application Default Credentials provided by the local environment
  or deployment platform.
- For OTP email delivery, set `BREVO_API_KEY` and `EMAIL_FROM` to a sender
  address verified with Brevo. The backend sends email through Brevo's HTTPS
  API; this works on hosts that block outbound SMTP. Brevo takes precedence
  over the optional Resend and SMTP providers when configured.
- Alternatively, set `RESEND_API_KEY` and `EMAIL_FROM` to a sender verified
  with Resend, or configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
  `SMTP_PASSWORD`, and `EMAIL_FROM` for SMTP. Resend takes precedence over SMTP
  when Brevo is not configured.
- `SMTP_SECURE=true` when the SMTP provider requires implicit TLS (commonly
  port 465); otherwise use `false` (commonly port 587).
- For Gmail, use `SMTP_HOST=smtp.gmail.com`, your full Gmail address as
  `SMTP_USER`, and a Google App Password as `SMTP_PASSWORD` (not your regular
  account password). App Passwords require 2-Step Verification. Use port 587
  with `SMTP_SECURE=false`, or port 465 with `SMTP_SECURE=true`; set
  `EMAIL_FROM` to the authenticated Gmail address. If Gmail returns SMTP
  `535-5.7.8 BadCredentials`, verify these settings and generate a new App
  Password if needed. Render Free blocks outbound SMTP on ports 465 and 587,
  so use the Resend API there instead.
- `OTP_SECRET`: a private random secret of at least 32 characters used to
  protect stored OTP digests. Generate one with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `TRUST_PROXY=true` only when the backend is deployed behind a trusted
  reverse proxy, so audited client IPs use the forwarded address.

Never commit service-account credentials, email-provider credentials, or
`OTP_SECRET`.
If email delivery or Firebase Admin configuration is missing, the French
language change fails explicitly and the current language remains unchanged.
Preference history contains the chosen language, timestamp, IP address,
detected browser, and device category; it is available only to the
authenticated account owner. User-authored listing and free-text content is
kept as submitted and falls back unchanged when no UI translation exists.

## Premium Resume Builder

The Resume Builder routes use Firebase ID tokens and require the Firebase
custom claim `premium: true`. Grant or revoke that claim only from a trusted
membership-management process using the Firebase Admin SDK; do not accept
Premium status from client request data. The account email must also be
verified before a resume OTP can be sent.

Configure these backend environment variables to enable resume checkout:
- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` for Razorpay Orders and server-side
  payment verification. Use test keys for development and keep the secret only
  in the backend environment.
- `OTP_SECRET` (at least 32 characters) and the email-delivery settings above.

The student must verify the five-minute email OTP before the backend creates a
₹50 Razorpay order. The backend verifies the Razorpay signature and confirms a
captured INR 5000-paise payment before it generates and stores the PDF. Each
successful generation is saved as a new version with its invoice and payment
IDs; PDF downloads are free and recorded. A user's chosen default resume ID is
attached to each new authenticated internship application. Resume PDFs and
history are accessible only to their owning Firebase account.
