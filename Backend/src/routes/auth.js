import { Router } from "express";
import { body, validationResult } from "express-validator";
import { rateLimit } from "express-rate-limit";
import { authenticated } from "../middleware/auth.js";
import { register, login, logout } from "../controllers/auth.js";
import * as accounts from "../services/accounts.js";
const router = Router();
const limit = rateLimit({
  windowMs: 15 * 60000,
  limit: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many attempts. Try again in 15 minutes." },
});
const email = body("email")
  .isString()
  .trim()
  .isLength({ max: 254 })
  .isEmail()
  .customSanitizer((s) => s.toLowerCase());
const password = body("password").isString().isLength({ min: 1, max: 72 });
const role = body("role").isIn(["student", "operator"]);
const validate = (req, res, next) =>
  validationResult(req).isEmpty()
    ? next()
    : res.status(422).json({
        error:
          "Check your " + validationResult(req).array()[0].path + " field.",
      });
router.post("/register", limit, email, password, validate, register);
router.post("/login", limit, email, password, role, validate, login);
router.get("/me", authenticated, (req, res) => res.json(req.user));
router.post("/logout", authenticated, logout);
router.post("/change-password", authenticated, limit, async (req, res) =>
  res.json(await accounts.change(req.user, req.body)),
);
router.post(
  "/forgot-password",
  limit,
  email,
  role,
  validate,
  async (req, res) =>
    res.json(await accounts.recover(req.body.email, req.body.role)),
);
router.post("/reset-password", limit, async (req, res) =>
  res.json(await accounts.reset(req.body)),
);
export default router;
