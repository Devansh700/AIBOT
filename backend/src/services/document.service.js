const fs = require("fs");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

/**
 * Extract text from uploaded document
 * Supports: PDF, DOCX, TXT
 */
async function extractText(file) {
  if (!file || !file.path) {
    throw new Error("Invalid file");
  }

  try {
    // 📕 PDF
    if (file.mimetype === "application/pdf") {
      const buffer = fs.readFileSync(file.path);
      const data = await pdfParse(buffer);
      return cleanText(data.text);
    }

    // 📘 DOCX
    if (
      file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({
        path: file.path,
      });
      return cleanText(result.value);
    }

    // 📄 TXT
    if (file.mimetype === "text/plain") {
      const text = fs.readFileSync(file.path, "utf-8");
      return cleanText(text);
    }

    throw new Error("Unsupported file type");
  } catch (err) {
    console.error("❌ Text extraction error:", err.message);
    throw err;
  }
}

/**
 * Clean extracted text for AI
 */
function cleanText(text) {
  if (!text) return "";
  return text
    .replace(/\s+/g, " ")
    .replace(/\u0000/g, "")
    .trim();
}

module.exports = extractText;