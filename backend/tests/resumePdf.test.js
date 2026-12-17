const test = require("node:test");
const assert = require("node:assert/strict");
const { createResumePdf, validateResume } = require("../Services/resumePdf");

const validInput = {
  title: "Frontend Developer",
  template: "modern",
  themeColor: "#123abc",
  font: "Helvetica",
  details: {
    fullName: "A Student",
    email: "student@example.com",
    phone: "+91 9876543210",
    location: "Mumbai",
    careerObjective: "Seeking a frontend engineering internship.",
    education: ["BSc Computer Science, 2024–2027"],
    skills: ["JavaScript", "React"],
    projects: ["Portfolio website"],
  },
};

test("validates the required resume fields and preserves selected styling", () => {
  const resume = validateResume(validInput, "verified@example.com");

  assert.equal(resume.template, "modern");
  assert.equal(resume.themeColor, "#123abc");
  assert.equal(resume.details.email, "student@example.com");
  assert.deepEqual(resume.details.skills, ["JavaScript", "React"]);
});

test("rejects incomplete or malformed resume content before checkout", () => {
  assert.throws(
    () => validateResume({ ...validInput, details: { ...validInput.details, skills: [] } }, "verified@example.com"),
    /at least one skill and one education entry/,
  );
  assert.throws(
    () => validateResume({ ...validInput, details: { ...validInput.details, photo: "data:image/svg+xml;base64,abc" } }, "verified@example.com"),
    /JPEG or PNG/,
  );
});

test("generates a readable PDF document for an accepted resume", async () => {
  const resume = validateResume(validInput, "verified@example.com");
  const pdf = await createResumePdf(resume);

  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  assert.ok(pdf.length > 1000);
});

test("generates PDFs with each supported built-in font", async () => {
  for (const [template, font] of [
    ["classic", "Times-Roman"],
    ["minimal", "Courier"],
  ]) {
    const resume = validateResume({ ...validInput, template, font }, "verified@example.com");
    const pdf = await createResumePdf(resume);
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  }
});
