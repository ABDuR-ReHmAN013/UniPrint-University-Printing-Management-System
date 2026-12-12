import { ensureDatabase } from "./src/config/startDatabase.js";
import { app } from "./src/app.js";
import { pool } from "./src/config/db.js";
import { secret, origin, production } from "./src/config/settings.js";
import { cleanup } from "./src/services/files.js";
if (!secret || Buffer.byteLength(secret) < 32 || !process.env.DATABASE_URL)
  throw Error("Configure DATABASE_URL and a JWT_SECRET of at least 32 bytes.");
if (production && !origin.startsWith("https://"))
  throw Error("Production requires an HTTPS frontend origin.");
await ensureDatabase();
const server = app.listen(Number(process.env.PORT) || 4000, () =>
  console.log("UniPrint API listening on port", server.address().port),
);
const sweep = () =>
  cleanup().catch((e) =>
    console.error("Upload cleanup unavailable", e.code || e.name),
  );
sweep();
const timer = setInterval(sweep, 3600000);
timer.unref();
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () => {
    clearInterval(timer);
    server.close(() => pool.end());
  });
