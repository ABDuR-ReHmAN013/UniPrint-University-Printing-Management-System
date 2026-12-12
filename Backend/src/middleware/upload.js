import multer from "multer";
import { rateLimit } from "express-rate-limit";
import { check } from "../utils/errors.js";
export const uploadLimit = rateLimit({
  windowMs: 60000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Please wait a minute before uploading another document." },
});
export const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
  fileFilter(req, file, accept) {
    try {
      check(
        file.mimetype === "application/pdf" &&
          /\.pdf$/i.test(file.originalname),
        "Choose a PDF document.",
      );
      accept(null, true);
    } catch (error) {
      accept(error);
    }
  },
}).single("file");
