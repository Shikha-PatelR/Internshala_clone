const {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const getFirebaseAuth = () => {
  if (getApps().length === 0) {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (serviceAccount) {
      let credentials;
      try {
        credentials = JSON.parse(serviceAccount);
      } catch {
        throw new Error("FIREBASE_SERVICE_ACCOUNT must contain valid JSON");
      }
      initializeApp({ credential: cert(credentials) });
    } else {
      initializeApp({ credential: applicationDefault() });
    }
  }
  return getAuth();
};

const requireFirebaseUser = async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: "Sign in to update language preferences" });
  }

  try {
    req.firebaseUser = await getFirebaseAuth().verifyIdToken(match[1], true);
    return next();
  } catch (error) {
    const code = typeof error?.code === "string" ? error.code : "";
    if (code.startsWith("auth/")) {
      return res.status(401).json({ error: "Your session is invalid or expired" });
    }
    const message =
      error instanceof Error ? error.message : "Unknown Firebase credential error";
    console.warn(
      `Firebase token verification is unavailable: ${message.split("\n")[0]}`,
    );
    return res.status(503).json({ error: "Authentication service is unavailable" });
  }
};

module.exports = { requireFirebaseUser };
