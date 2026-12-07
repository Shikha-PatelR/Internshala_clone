const express = require("express");
const envResult = require("dotenv").config({ override: true });
const router = express.Router();

router.post("/adminlogin", (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Request body must be a JSON object" });
  }

  const { username, password } = req.body;
  const adminUsername =
    process.env.ADMIN_USERNAME ||
    envResult.parsed?.ADMIN_USERNAME;
  const adminPassword =
    process.env.ADMIN_PASSWORD ||
    envResult.parsed?.ADMIN_PASSWORD;

  if (!adminUsername || !adminPassword) {
    return res.status(503).json({ error: "Admin login is not configured" });
  }

  if (username !== adminUsername || password !== adminPassword) {
    return res.status(401).json({ error: "Invalid username or password" });
  }

  return res.status(200).json({ message: "Login successful" });
});

module.exports = router;