import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { transaction } from "../config/db.js";
import * as model from "../models/accounts.js";
import { check } from "../utils/errors.js";
import { origin, secret, production } from "../config/settings.js";
export function validPassword(value) {
  check(
    typeof value === "string" &&
      value.length >= 8 &&
      Buffer.byteLength(value) <= 72,
    "Use a password of at least 8 characters and at most 72 bytes.",
  );
}
function fullName(value) {
  check(
    typeof value === "string" &&
      value.trim().length >= 2 &&
      value.trim().length <= 100,
    "Enter your full name (2–100 characters).",
  );
  return value.trim();
}
export async function register({
  full_name,
  enrollment_number,
  role = "student",
  invitation,
  email,
  password,
}) {
  const name = fullName(full_name);
  validPassword(password);
  if (role === "operator") {
    const code = process.env.OPERATOR_INVITE_CODE;
    check(code && typeof invitation === "string" && invitation === code,
      "Enter a valid staff invitation code from your print centre.", 403);
    return model.insertAccount(name, null, email, await bcrypt.hash(password, 12), role);
  }
  check(role === "student", "Choose a valid portal.");
  check(
    typeof enrollment_number === "string" &&
      /^[a-z0-9/-]{2,40}$/i.test(enrollment_number),
    "Enter a valid enrollment number.",
  );
  const domain = process.env.UNIVERSITY_EMAIL_DOMAIN?.toLowerCase();
  check(
    !domain || email.endsWith("@" + domain),
    "Enter your university email address.",
  );
  return model.insertAccount(
    name,
    enrollment_number.toUpperCase(),
    email,
    await bcrypt.hash(password, 12),
    role,
  );
}
export async function login({ email, password, role, remember }) {
  check(["student", "operator"].includes(role), "Choose a valid portal.");
  const user = await model.findAccount(email);
  const valid = await bcrypt.compare(
    password,
    user?.password_hash ||
      "$2b$12$S6RXMa0ENQyMEiEvO55xgubUCh1/I6zM4SG0NnMX.6wQ3vnQWcI6G",
  );
  check(
    user && valid && user.role === role,
    "Email or password is incorrect for this portal.",
    401,
  );
  const seconds = remember === true ? 30 * 86400 : 8 * 3600;
  const session = await model.openSession(user, seconds);
  check(session, "Please sign in again.", 401);
  const token = jwt.sign({ sid: session.id, version: user.version }, secret, {
    subject: user.id,
    issuer: "uniprint",
    expiresIn: seconds,
  });
  delete user.password_hash;
  delete user.version;
  return { user, token, seconds };
}
const digest = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");
export async function recover(email, role) {
  const smtp = process.env.SMTP_URL && process.env.MAIL_FROM;
  const local = !production && process.env.DEV_RECOVERY === "true";
  check(
    smtp || local,
    "Password recovery is unavailable. Contact your print centre.",
    503,
  );
  const user = await model.resetAccount(email, role);
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    await model.saveToken(digest(token), user.id);
    const url = origin + "/" + role + "/reset#" + token;
    if (smtp)
      await nodemailer.createTransport(process.env.SMTP_URL).sendMail({
        from: process.env.MAIL_FROM,
        to: email,
        subject: "Reset your UniPrint password",
        text: "This link expires in 20 minutes.\n" + url,
      });
    else console.info("Development password reset link:", url);
  }
  return {
    message: smtp
      ? "If the account matches, check your inbox for a reset link."
      : "Development recovery is enabled. The server console contains a link for matching accounts.",
  };
}
async function replacePassword(db, id, password) {
  await model.replaceHash(db, id, await bcrypt.hash(password, 12));
}
export async function reset({ token, password }) {
  validPassword(password);
  check(
    typeof token === "string" && /^[a-f0-9]{64}$/.test(token),
    "Invalid reset link.",
  );
  await transaction(async (db) => {
    const user = await model.lockResetAccount(digest(token), db);
    check(
      user && (await model.activeToken(digest(token), db)),
      "This link has expired or was already used.",
    );
    await replacePassword(db, user.id, password);
  });
  return { message: "Password updated. Sign in with your new password." };
}
export async function change(user, { current, password }) {
  validPassword(password);
  check(typeof current === "string", "Enter your current password.");
  await transaction(async (db) => {
    const row = await model.lockPassword(user.id, db);
    check(
      await bcrypt.compare(current, row.password_hash),
      "Current password is incorrect.",
      403,
    );
    await replacePassword(db, user.id, password);
  });
  return { message: "Password updated. Please sign in again." };
}
export const profile = (user, body) =>
  model.editProfile(user.id, fullName(body.full_name));
