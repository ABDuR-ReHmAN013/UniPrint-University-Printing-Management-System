import { transaction } from "../config/db.js";
import { Router } from "express";
import { body, validationResult } from "express-validator";
import { rateLimit } from "express-rate-limit";
import { authenticated, role } from "../middleware/auth.js";
import { one, rows } from "../models/records.js";
import { check } from "../utils/errors.js";

const router = Router();
const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { error: "Too many queries. Please try again in 15 minutes." },
});

router.post(
  ["/", "/mine"],
  limit,
  (req, res, next) => req.path === "/mine" ? authenticated(req, res, next) : next(),
  body("email").isString().trim().isLength({ max: 254 }).isEmail(),
  body("subject").isString().trim().isLength({ min: 1, max: 120 }),
  body("message").isString().trim().isLength({ min: 1, max: 2000 }),
  async (req, res) => {
    check(validationResult(req).isEmpty(), "Enter a valid email, subject and message.", 422);
    const { email, subject, message } = req.body;
    const ticket = await transaction(async (db) => {
      const query = await one(
        "INSERT INTO support_queries(email, subject, message, requester_id) VALUES ($1,$2,$3,$4) RETURNING id",
        [req.user?.email ?? email, subject, message, req.user?.id ?? null], db,
      );
      await db.query(
        "INSERT INTO notifications(user_id,message) SELECT id,$1 FROM users WHERE role='operator'",
        ["New support query #" + query.id + " - " + subject],
      );
      return query;
    });
    res.status(201).json(ticket);
  },
);

router.use(authenticated);
router.get("/mine", async (req, res) => {
  res.json(await rows(
    "SELECT id, subject, message, reply, resolved_at FROM support_queries WHERE requester_id=$1 ORDER BY id DESC",
    [req.user.id],
  ));
});
router.use(role("operator"));
router.patch("/:id/reply", body("reply").isString().trim().isLength({ min: 1, max: 2000 }), async (req, res) => {
  check(/^\d{1,18}$/.test(req.params.id) && validationResult(req).isEmpty(), "Enter a valid reply.", 422);
  const ticket = await transaction(async (db) => {
    const query = await one(
      `UPDATE support_queries SET reply=$2, resolved_at=now()
       WHERE id=$1 AND requester_id IS NOT NULL AND resolved_at IS NULL
       RETURNING id, requester_id, subject`,
      [req.params.id, req.body.reply], db,
    );
    check(query, "This query is no longer open for an in-app reply.", 409);
    await db.query("INSERT INTO notifications(user_id,message) VALUES($1,$2)", [
      query.requester_id,
      "Support replied to #" + query.id + " - " + query.subject + ". Open Help & support > My queries.",
    ]);
    return { id: query.id };
  });
  res.json(ticket);
});
router.get("/", async (req, res) => {
  res.json(await rows(
    "SELECT id, email, subject, message, created_at, requester_id IS NOT NULL AS can_reply FROM support_queries WHERE resolved_at IS NULL ORDER BY id LIMIT 50",
  ));
});
router.patch("/:id/resolve", async (req, res) => {
  check(/^\d{1,18}$/.test(req.params.id), "Invalid query number.");
  const ticket = await one(
    "UPDATE support_queries SET resolved_at = COALESCE(resolved_at, now()) WHERE id=$1 AND requester_id IS NULL RETURNING id",
    [req.params.id],
  );
  check(ticket, "Query unavailable.", 404);
  res.json(ticket);
});
export default router;
