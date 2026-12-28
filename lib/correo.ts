import nodemailer from "nodemailer";
import { COMPANY } from "./empresa";

/** Copia de la hoja al consumidor y a la empresa. Sin SMTP_PASS no envía y devuelve false. */
export async function sendCopy(to: string, subject: string, text: string) {
  const pass = process.env.SMTP_PASS;
  if (!pass) return false;
  const user = process.env.SMTP_USER || COMPANY.email;
  try {
    const mail = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
    await mail.sendMail({ from: `PequeRutina <${user}>`, to, bcc: COMPANY.email, replyTo: COMPANY.email, subject, text });
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}
