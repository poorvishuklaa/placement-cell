import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter;

function getTransporter() {
  if (!env.smtp.host) return null;
  transporter ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
  return transporter;
}

/**
 * Sends an email. Without SMTP settings (local dev, demo deploys) the mail is
 * printed to the console instead, so every feature still works end to end.
 */
export async function sendMail({ to, subject, text }) {
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (recipients.length === 0) return { sent: 0, delivered: false };
  const tx = getTransporter();
  if (!tx) {
    if (!env.isTest) console.log(`[mail] to=${recipients.join(', ')} | ${subject}\n${text}\n`);
    return { sent: recipients.length, delivered: false };
  }
  // BCC keeps student addresses private from each other
  await tx.sendMail({ from: env.smtp.from, to: env.smtp.from, bcc: recipients, subject, text });
  return { sent: recipients.length, delivered: true };
}
