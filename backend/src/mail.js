"use strict";
/**
 * Sends email through SMTP (for Gmail: an App Password) when SMTP_HOST is set.
 * Without SMTP settings the message is printed in the backend terminal instead,
 * so verification and password-reset links still work during development.
 */
let transporter = null;

async function sendMail({ to, subject, text }) {
  if (!process.env.SMTP_HOST) {
    console.log(`\n----- email (SMTP not configured, printed instead) -----\nTo: ${to}\nSubject: ${subject}\n\n${text}\n-------------------------------------------------------\n`);
    return { printed: true };
  }
  if (!transporter) {
    const nodemailer = require("nodemailer");
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
  return { sent: true };
}

const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

module.exports = { sendMail, appUrl };
