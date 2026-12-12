import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { pool } from "./db.js";

const run = promisify(execFile);

export async function ensureDatabase() {
  try {
    await pool.query("SELECT 1");
    return;
  } catch (error) {
    const target = new URL(process.env.DATABASE_URL);
    const local = ["127.0.0.1", "localhost", "[::1]"].includes(target.hostname);
    if (process.env.NODE_ENV === "production" || !local ||
        !process.env.LOCAL_PGDATA || error.code !== "ECONNREFUSED") throw error;
  }

  const directory = path.resolve(process.env.LOCAL_PGDATA);
  const executable = process.env.PG_CTL || "pg_ctl";
  console.log("Starting the local UniPrint PostgreSQL database...");
  try {
    await run(executable, ["start", "-D", directory, "-l", "server.log", "-w", "-t", "30"], {
      cwd: directory, windowsHide: true, timeout: 35000,
    });
  } catch (error) {
    // Another backend may have started the same cluster concurrently.
    try {
      await pool.query("SELECT 1");
      return;
    } catch {
      throw new Error("PostgreSQL startup failed. Check LOCAL_PGDATA, PG_CTL and the cluster's server.log. " +
        (error.stderr?.trim() || error.code), { cause: error });
    }
  }

  for (let attempt = 0; ; attempt++) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (error) {
      if (attempt >= 4 || error.code !== "ECONNREFUSED") throw error;
      await delay(250);
    }
  }
}
