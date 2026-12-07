"use strict";

/**
 * Pull plain text out of an uploaded file buffer.
 * Uses pdf-parse v2 (PDFParse class), same as the original MVP.
 */
async function extractText(buffer, filename = "") {
  if (/\.txt$/i.test(filename)) return buffer.toString("utf8");
  const { PDFParse } = require("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text || "";
  } finally {
    if (typeof parser.destroy === "function") await Promise.resolve(parser.destroy()).catch(() => {});
  }
}

module.exports = { extractText };
