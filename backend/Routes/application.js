const express = require("express");
const Application = require("../Model/Application");
const Resume = require("../Model/Resume");
const { requireFirebaseUser } = require("../middleware/firebaseAuth");
const router = express.Router();

router.get("/", async (req, res) => {
  if (Application.db.readyState !== 1) {
    return res.status(503).json({ error: "Database is unavailable" });
  }

  try {
    const applications = await Application.find().sort({ createdAt: -1 });
    return res.status(200).json(applications);
  } catch (error) {
    console.error("Failed to fetch applications:", error);
    return res.status(500).json({ error: "Failed to fetch applications" });
  }
});

router.get("/:id", async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ error: "Invalid application ID" });
  }

  if (Application.db.readyState !== 1) {
    return res.status(503).json({ error: "Database is unavailable" });
  }

  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.status(200).json(application);
  } catch (error) {
    console.error("Failed to fetch application:", error);
    return res.status(500).json({ error: "Failed to fetch application" });
  }
});

router.post("/", requireFirebaseUser, async (req, res) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Request body must be a JSON object" });
  }

  if (Application.db.readyState !== 1) {
    return res.status(503).json({ error: "Database is unavailable" });
  }

  try {
    const defaultResume = await Resume.findOne({
      firebaseUid: req.firebaseUser.uid,
      isDefault: true,
    }).select("_id");
    const application = await Application.create({
      ...req.body,
      user: {
        name: req.firebaseUser.name || req.body.user?.name || "",
        email: req.firebaseUser.email || "",
      },
      resumeId: defaultResume?._id,
    });
    return res.status(201).json(application);
  } catch (error) {
    console.error("Failed to create application:", error);
    return res.status(500).json({ error: "Failed to create application" });
  }
});

router.put("/:id", async (req, res) => {
  if (!["accepted", "rejected"].includes(req.body?.action)) {
    return res.status(400).json({ error: "Action must be accepted or rejected" });
  }

  if (Application.db.readyState !== 1) {
    return res.status(503).json({ error: "Database is unavailable" });
  }

  try {
    const application = await Application.findByIdAndUpdate(
      req.params.id,
      { status: req.body.action },
      { returnDocument: "after", runValidators: true },
    );

    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    return res.status(200).json({ data: application });
  } catch (error) {
    console.error("Failed to update application:", error);
    return res.status(500).json({ error: "Failed to update application" });
  }
});

module.exports = router;