import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile, unlink, readdir, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import * as model from "../models/documents.js";
import { check } from "../utils/errors.js";
export const storage = path.resolve(
  process.env.UPLOAD_DIR ||
    fileURLToPath(new URL("../../uploads/", import.meta.url)),
);
export const filePath = (key) => path.join(storage, key + ".pdf");
export async function upload(user, file) {
  check(
    file &&
      /\.pdf$/i.test(file.originalname) &&
      file.mimetype === "application/pdf",
    "Choose a PDF document.",
  );
  check(
    file.buffer.subarray(0, 5).toString() === "%PDF-" &&
      file.buffer.subarray(-2048).includes(Buffer.from("%%EOF")),
    "Invalid PDF file.",
  );
  let count;
  try {
    const pdf = await PDFDocument.load(file.buffer, {
      throwOnInvalidObject: true,
      updateMetadata: false,
    });
    count = pdf.getPageCount();
  } catch {
    check(false, "This PDF is encrypted, damaged or unsupported.");
  }
  check(count > 0, "This PDF has no printable pages.");
  const key = randomUUID(),
    name = path.win32
      .basename(file.originalname)
      .replace(/[\x00-\x1f\x7f<>:"|?*]/g, "_")
      .slice(-180);
  await mkdir(storage, { recursive: true });
  await writeFile(filePath(key), file.buffer, { flag: "wx", mode: 0o600 });
  try {
    return await model.insertDocument(
      user.id,
      name,
      key,
      file.mimetype,
      file.size,
      count,
    );
  } catch (err) {
    await unlink(filePath(key));
    throw err;
  }
}
export async function cleanup() {
  await model.removeExpiredDrafts();
  await mkdir(storage, { recursive: true });
  for (const file of await readdir(storage)) {
    if (!/^[0-9a-f-]{36}\.pdf$/.test(file)) continue;
    const target = path.join(storage, file);
    if (
      (await stat(target)).mtimeMs < Date.now() - 86400000 &&
      !(await model.hasStorageKey(file.slice(0, -4)))
    )
      await unlink(target);
  }
  await model.removeExpiredCredentials();
}
export async function download(user, id) {
  const doc = await model.downloadable(user, id);
  check(doc, "Document unavailable.", 404);
  return doc;
}
