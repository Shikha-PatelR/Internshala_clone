const express = require("express");
const router = express.Router();
const admin = require("./admin");
const intern = require("./internship");
const job = require("./job");
const application=require("./application")
const preferences = require("./preferences");
const resume = require("./resume");

router.use("/admin", admin);
router.use("/internship", intern);
router.use("/job", job);
router.use("/application", application);
router.use("/preferences", preferences);
router.use("/resume", resume);


module.exports = router;