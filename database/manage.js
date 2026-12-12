import { ensureDatabase } from "../Backend/src/config/startDatabase.js";
import { pool, transaction } from "../Backend/src/config/db.js";
import { readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(
  new URL("../Backend/package.json", import.meta.url),
);
try {
  await ensureDatabase();
  if (process.argv[2] === "migrate") {
    await transaction(async (db) => {
      await db.query("SELECT pg_advisory_xact_lock(783156)");
      await db.query(
        "CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, applied_at timestamptz DEFAULT now())",
      );
      for (const file of (
        await readdir(new URL("./migrations/", import.meta.url))
      )
        .filter((f) => f.endsWith(".sql"))
        .sort()) {
        if (
          (
            await db.query("SELECT 1 FROM schema_migrations WHERE name=$1", [
              file,
            ])
          ).rowCount
        )
          continue;
        const sql = await readFile(
          new URL("./migrations/" + file, import.meta.url),
          "utf8",
        );
        await db.query(sql);
        await db.query("INSERT INTO schema_migrations(name) VALUES($1)", [
          file,
        ]);
      }
    });
  } else if (process.argv[2] === "seed") {
    const {
      OPERATOR_NAME: name,
      OPERATOR_EMAIL: email,
      OPERATOR_PASSWORD: password,
    } = process.env;
    if (
      !email?.includes("@") ||
      !password ||
      password.length < 12 ||
      Buffer.byteLength(password) > 72
    )
      throw Error("Set operator email and a 12–72 byte password.");
    const hash = await require("bcrypt").hash(password, 12);
    await transaction(async (db) => {
      await db.query(
        "INSERT INTO users(full_name,email,password_hash,role) VALUES($1,$2,$3,'operator') ON CONFLICT(email) DO NOTHING",
        [name || "Print Operator", email.trim().toLowerCase(), hash],
      );
      if (
        !(
          await db.query(
            "SELECT id FROM users WHERE email=$1 AND role='operator'",
            [email.trim().toLowerCase()],
          )
        ).rowCount
      )
        throw Error("Operator email already belongs to a student");
      await db.query(
        "INSERT INTO pricing(printing_mode,paper_size,price_per_page) VALUES ('Black & white','A4',5),('Colour','A4',15),('Black & white','A3',10),('Colour','A3',30) ON CONFLICT DO NOTHING",
      );
      await db.query(
        "INSERT INTO binding_prices VALUES ('None',0),('Staple',5),('Spiral',50) ON CONFLICT DO NOTHING",
      );
    });
  } else throw Error("Use migrate or seed");
  console.log("Database operation completed.");
} finally {
  await pool.end();
}
