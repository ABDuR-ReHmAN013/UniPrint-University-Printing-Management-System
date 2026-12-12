import "dotenv/config";
export const origin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
export const production = process.env.NODE_ENV === "production";
export const secret = process.env.JWT_SECRET;
export const cookieOptions = {
  httpOnly: true,
  secure: production,
  sameSite: "strict",
  path: "/api",
};
export const locations = (process.env.PICKUP_LOCATIONS || "Campus Print Centre")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
export const timezone = process.env.REPORT_TIMEZONE || "Asia/Karachi";
