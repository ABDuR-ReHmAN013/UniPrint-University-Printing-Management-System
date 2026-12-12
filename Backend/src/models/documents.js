import { one, rows } from "./records.js";
export const insertDocument = (owner, name, key, mime, size, count) =>
  one(
    "INSERT INTO documents(student_id,original_name,storage_key,mime_type,file_size,page_count) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,original_name,page_count,file_size",
    [owner, name, key, mime, size, count],
  );
export const removeExpiredDrafts = () =>
  rows(
    "DELETE FROM documents d WHERE created_at<now()-interval '24 hours' AND NOT EXISTS(SELECT 1 FROM orders WHERE document_id=d.id)",
  );
export const hasStorageKey = (key) =>
  one("SELECT 1 FROM documents WHERE storage_key=$1", [key]);
export const downloadable = (user, id) =>
  one(
    "SELECT storage_key,original_name FROM documents d WHERE id=$1 AND (student_id=$2 OR ($3='operator' AND EXISTS(SELECT 1 FROM orders o WHERE o.document_id=d.id AND o.status IN ('Accepted','Printing'))))",
    [id, user.id, user.role],
  );
export async function removeExpiredCredentials() {
  await rows("DELETE FROM sessions WHERE expires_at<=now()");
  await rows("DELETE FROM reset_tokens WHERE expires_at<=now()");
}
