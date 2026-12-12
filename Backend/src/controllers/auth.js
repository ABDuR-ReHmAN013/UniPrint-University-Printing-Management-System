import * as accounts from "../services/accounts.js";
import { rows } from "../models/records.js";
import { cookieOptions } from "../config/settings.js";
export const register = async (req, res) =>
  res.status(201).json(await accounts.register(req.body));
export async function login(req, res) {
  const { user, token, seconds } = await accounts.login(req.body);
  res
    .cookie("session", token, {
      ...cookieOptions,
      ...(req.body.remember === true ? { maxAge: seconds * 1000 } : {}),
    })
    .json(user);
}
export async function logout(req, res) {
  await rows("DELETE FROM sessions WHERE id=$1", [req.sessionId]);
  res.clearCookie("session", cookieOptions).json({ message: "Signed out." });
}
