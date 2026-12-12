import { one, rows, publicFields } from "./records.js";
export const insertAccount = (name, enrollment, email, hash, role) =>
  one(
    "INSERT INTO users(full_name,enrollment_number,email,password_hash,role) VALUES($1,$2,$3,$4,$5) RETURNING " +
      publicFields,
    [name, enrollment, email, hash, role],
  );
export const findAccount = (email) =>
  one(
    "SELECT " +
      publicFields +
      ",password_hash,version FROM users WHERE email=$1",
    [email],
  );
export const openSession = (user, seconds) =>
  one(
    "INSERT INTO sessions(user_id,expires_at) SELECT id,now()+$2*interval '1 second' FROM users WHERE id=$1 AND version=$3 RETURNING id",
    [user.id, seconds, user.version],
  );
export const resetAccount = (email, role) =>
  one("SELECT id FROM users WHERE email=$1 AND role=$2", [email, role]);
export const saveToken = (hash, id) =>
  rows("INSERT INTO reset_tokens VALUES($1,$2,now()+interval '20 minutes')", [
    hash,
    id,
  ]);
export const lockResetAccount = (hash, db) =>
  one(
    "SELECT u.id FROM users u JOIN reset_tokens t ON t.user_id=u.id WHERE token_hash=$1 AND expires_at>now() FOR UPDATE OF u",
    [hash],
    db,
  );
export const activeToken = (hash, db) =>
  one(
    "SELECT 1 FROM reset_tokens WHERE token_hash=$1 AND expires_at>now()",
    [hash],
    db,
  );
export const lockPassword = (id, db) =>
  one("SELECT password_hash FROM users WHERE id=$1 FOR UPDATE", [id], db);
export async function replaceHash(db, id, hash) {
  await db.query(
    "UPDATE users SET password_hash=$2,version=version+1,updated_at=now() WHERE id=$1",
    [id, hash],
  );
  await db.query("DELETE FROM sessions WHERE user_id=$1", [id]);
  await db.query("DELETE FROM reset_tokens WHERE user_id=$1", [id]);
}
export const editProfile = (id, name) =>
  one(
    "UPDATE users SET full_name=$2,updated_at=now() WHERE id=$1 RETURNING " +
      publicFields,
    [id, name],
  );
