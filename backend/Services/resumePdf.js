const PDFDocument = require("pdfkit");

const templates = ["classic", "modern", "minimal"];
const fonts = ["Helvetica", "Times-Roman", "Courier"];
const maxTextLength = 2000;

const cleanText = (value, limit = maxTextLength) =>
  typeof value === "string" ? value.trim().slice(0, limit) : "";

const cleanLines = (value, limit = 20) =>
  Array.isArray(value)
    ? value
        .slice(0, limit)
        .map((item) => cleanText(item, 300))
        .filter(Boolean)
    : [];

const validateResume = (input, email) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Resume details are required");
  }

  const detailsInput = input.details;
  if (
    !detailsInput ||
    typeof detailsInput !== "object" ||
    Array.isArray(detailsInput)
  ) {
    throw new Error("Resume details are required");
  }

  const title = cleanText(input.title, 100) || "My Resume";
  const template = templates.includes(input.template) ? input.template : "classic";
  const font = fonts.includes(input.font) ? input.font : "Helvetica";
  const themeColor =
    typeof input.themeColor === "string" && /^#[\da-f]{6}$/i.test(input.themeColor)
      ? input.themeColor
      : "#1d4ed8";
  const details = {
    fullName: cleanText(detailsInput.fullName, 100),
    email: cleanText(detailsInput.email, 254) || email,
    phone: cleanText(detailsInput.phone, 40),
    location: cleanText(detailsInput.location, 120),
    careerObjective: cleanText(detailsInput.careerObjective, 1000),
    skills: cleanLines(detailsInput.skills),
    education: cleanLines(detailsInput.education),
    workExperience: cleanLines(detailsInput.workExperience),
    internships: cleanLines(detailsInput.internships),
    projects: cleanLines(detailsInput.projects),
    certifications: cleanLines(detailsInput.certifications),
    achievements: cleanLines(detailsInput.achievements),
    languages: cleanLines(detailsInput.languages),
    socialLinks: Array.isArray(detailsInput.socialLinks)
      ? detailsInput.socialLinks
          .slice(0, 10)
          .map((link) => ({
            label: cleanText(link?.label, 50),
            url: cleanText(link?.url, 300),
          }))
          .filter((link) => link.label && /^https?:\/\//i.test(link.url))
      : [],
    references: cleanLines(detailsInput.references),
    photo: cleanText(detailsInput.photo, 3 * 1024 * 1024),
  };

  if (!details.fullName || !details.phone || !details.careerObjective) {
    throw new Error("Full name, phone number, and career objective are required");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) {
    throw new Error("Enter a valid contact email address");
  }
  if (details.skills.length === 0 || details.education.length === 0) {
    throw new Error("Add at least one skill and one education entry");
  }
  if (
    details.photo &&
    !/^data:image\/(?:jpeg|png);base64,[a-z\d+/]+=*$/i.test(details.photo)
  ) {
    throw new Error("Profile photo must be a JPEG or PNG image");
  }
  if (details.photo) {
    const [header, encoded] = details.photo.split(",");
    const image = Buffer.from(encoded, "base64");
    const isPng =
      header.toLowerCase().startsWith("data:image/png;") &&
      image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isJpeg =
      header.toLowerCase().startsWith("data:image/jpeg;") &&
      image[0] === 0xff &&
      image[1] === 0xd8 &&
      image[2] === 0xff;
    if (!isPng && !isJpeg) {
      throw new Error("Profile photo is not a valid JPEG or PNG image");
    }
    if (isPng) {
      if (image.length < 24) {
        throw new Error("Profile photo is not a valid JPEG or PNG image");
      }
      const width = image.readUInt32BE(16);
      const height = image.readUInt32BE(20);
      if (!width || !height || width * height > 16_000_000) {
        throw new Error("Profile photo dimensions are too large");
      }
    }
  }

  return { title, template, themeColor, font, details };
};

const createResumePdf = (resume) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: resume.title } });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));

    const { details } = resume;
    const headingFont = {
      Helvetica: "Helvetica-Bold",
      "Times-Roman": "Times-Bold",
      Courier: "Courier-Bold",
    }[resume.font];
    const color = resume.themeColor;
    doc.font(resume.font).fillColor("#1f2937");

    if (details.photo) {
      const photoData = details.photo.split(",")[1];
      doc.image(Buffer.from(photoData, "base64"), 470, 48, {
        fit: [75, 75],
        align: "center",
        valign: "center",
      });
    }

    const headerWidth = details.photo ? 410 : 499;
    const nameSize =
      resume.template === "modern" ? 25 : resume.template === "minimal" ? 20 : 23;
    doc
      .font(headingFont)
      .fontSize(nameSize)
      .fillColor(resume.template === "minimal" ? "#111827" : color)
      .text(details.fullName, { width: headerWidth, align: resume.template === "classic" ? "center" : "left" });
    doc.moveDown(0.25);
    doc.font(resume.font).fontSize(9).fillColor("#4b5563");
    doc.text(
      [details.email, details.phone, details.location].filter(Boolean).join("  |  "),
      {
        width: headerWidth,
        align: resume.template === "classic" ? "center" : "left",
      },
    );
    doc.moveDown(0.5);

    const sections = [
      ["CAREER OBJECTIVE", [details.careerObjective]],
      ["EDUCATION", details.education],
      ["SKILLS", details.skills],
      ["WORK EXPERIENCE", details.workExperience],
      ["INTERNSHIPS", details.internships],
      ["PROJECTS", details.projects],
      ["CERTIFICATIONS", details.certifications],
      ["ACHIEVEMENTS", details.achievements],
      ["LANGUAGES", details.languages],
      [
        "SOCIAL LINKS",
        details.socialLinks.map((link) => `${link.label}: ${link.url}`),
      ],
      ["REFERENCES", details.references],
    ];

    for (const [heading, entries] of sections) {
      if (entries.length === 0) continue;
      doc.moveDown(0.45);
      const sectionSize = resume.template === "modern" ? 12 : 11;
      doc
        .font(headingFont)
        .fontSize(sectionSize)
        .fillColor(resume.template === "minimal" ? "#111827" : color)
        .text(heading);
      doc
        .moveTo(48, doc.y + 3)
        .lineTo(547, doc.y + 3)
        .lineWidth(
          resume.template === "modern"
            ? 1.5
            : resume.template === "minimal"
              ? 0.4
              : 0.8,
        )
        .stroke(resume.template === "minimal" ? "#9ca3af" : color);
      doc.moveDown(0.35).font(resume.font).fontSize(9).fillColor("#1f2937");
      for (const entry of entries) {
        doc.text(entry, { width: 499, lineGap: 2 });
        doc.moveDown(0.15);
      }
    }

    doc.end();
  });

module.exports = { createResumePdf, validateResume };
