import jwt from "jsonwebtoken";
import { one, publicFields } from "../models/records.js";
import { check } from "../utils/errors.js";
import { secret, origin } from "../config/settings.js";
export function csrf(req, res, next) {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method))
    check(
      req.get("Origin") === origin && req.get("X-UniPrint-Request") === "1",
      "Request origin could not be verified.",
      403,
    );
  next();
}
export async function authenticated(req, res, next) {
  let token;
  try {
    token = jwt.verify(req.cookies.session, secret, {
      algorithms: ["HS256"],
      issuer: "uniprint",
    });
  } catch {
    check(false, "Please sign in.", 401);
  }
  req.user = await one(
    "SELECT " +
      publicFields +
      " FROM users WHERE id=$1 AND version=$3 AND EXISTS(SELECT 1 FROM sessions WHERE id=$2 AND user_id=users.id AND expires_at>now())",
    [token.sub, token.sid, token.version],
  );
  check(req.user, "Session expired. Please sign in.", 401);
  req.sessionId = token.sid;
  next();
}
export const role = (expected) => (req, res, next) => {
  check(
    req.user?.role === expected,
    "This portal requires a different role.",
    403,
  );
  next();
};
