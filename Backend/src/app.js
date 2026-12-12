import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import auth from "./routes/auth.js";
import support from "./routes/support.js";
import portal from "./routes/portal.js";
import { origin } from "./config/settings.js";
import { csrf } from "./middleware/auth.js";
import { one } from "./models/records.js";
import { errorHandler } from "./utils/errors.js";
export const app = express();
app.disable("x-powered-by");
app.use(
  helmet(),
  cors({ origin, credentials: true }),
  csrf,
  express.json({ limit: "32kb" }),
  cookieParser(),
);
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/api/health", async (req, res) => {
  await one("SELECT 1");
  res.json({ status: "ok" });
});
app.use("/api/auth", auth);
app.use("/api/support", support);
app.use("/api", portal);
app.use((req, res) => res.status(404).json({ error: "Endpoint unavailable." }));
app.use(errorHandler);
