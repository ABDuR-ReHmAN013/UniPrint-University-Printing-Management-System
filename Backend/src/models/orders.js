import { one, rows, listOrders } from "./records.js";
export const rates = (db) =>
  rows(
    "SELECT printing_mode,paper_size,price_per_page FROM pricing WHERE active ORDER BY paper_size,printing_mode",
    [],
    db,
  );
export const bindings = (db) =>
  rows("SELECT * FROM binding_prices ORDER BY amount", [], db);
export const ownedDocument = (student, id, db) =>
  one(
    "SELECT id,original_name,page_count,file_size FROM documents WHERE id=$1 AND student_id=$2 FOR SHARE",
    [id, student],
    db,
  );
export async function reserveRequest(student, key, db) {
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    student + key,
  ]);
  return one(
    "SELECT id,order_number,total_amount,status FROM orders WHERE student_id=$1 AND request_id=$2",
    [student, key],
    db,
  );
}
export const insertOrder = (student, p, q, db) =>
  one(
    `INSERT INTO orders(student_id,document_id,request_id,copies,paper_size,printing_mode,paper_sides,page_range,orientation,pickup_location,binding,special_instructions,printed_pages,sheets,total_amount)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id,student_id,order_number,total_amount,status`,
    [
      student,
      p.document_id,
      p.request_id,
      p.copies,
      p.paper_size,
      p.printing_mode,
      p.paper_sides,
      p.page_range,
      p.orientation,
      p.pickup_location,
      p.binding,
      p.special_instructions,
      q.printed_pages,
      q.sheets,
      q.total_amount,
    ],
    db,
  );
export async function logChange(db, order, previous, next, actor) {
  await db.query(
    "INSERT INTO order_status_history(order_id,previous_status,new_status,changed_by) VALUES($1,$2,$3,$4)",
    [order.id, previous, next, actor],
  );
  await db.query("INSERT INTO notifications(user_id,message) VALUES($1,$2)", [
    order.student_id,
    order.order_number + " · " + next,
  ]);
  if (next === "Pending")
    await db.query(
      "INSERT INTO notifications(user_id,message) SELECT id,$1 FROM users WHERE role='operator'",
      [order.order_number + " · New print request"],
    );
}
export const history = (id) =>
  rows(
    "SELECT h.new_status,h.created_at,u.full_name AS changed_by FROM order_status_history h JOIN users u ON u.id=h.changed_by WHERE h.order_id=$1 ORDER BY h.id",
    [id],
  );
export const orderForUser = (id, user) =>
  listOrders(
    "o.id=$1 AND (o.student_id=$2 OR $3='operator')",
    [id, user.id, user.role],
    user.role === "student",
  );
export const lockOrder = (id, user, db) =>
  one(
    "SELECT * FROM orders WHERE id=$1 AND (student_id=$2 OR $3='operator') FOR UPDATE",
    [id, user.id, user.role],
    db,
  );
export const updateStatus = (id, next, code, operator, reason, db) =>
  db.query(
    "UPDATE orders SET status=$2,pickup_code=$3,operator_id=COALESCE($4,operator_id),rejection_reason=$5,updated_at=now() WHERE id=$1",
    [id, next, code, operator, reason],
  );
export const wrongCode = (id, db) =>
  db.query(
    "UPDATE orders SET retry_after=CASE WHEN pickup_attempts>=4 THEN now()+interval '15 minutes' END,pickup_attempts=(pickup_attempts+1)%5 WHERE id=$1",
    [id],
  );
export async function recordPayment(order, operator, db) {
  await db.query(
    "INSERT INTO payments(order_id,amount,received_by) VALUES($1,$2,$3)",
    [order.id, order.total_amount, operator],
  );
  await db.query(
    "UPDATE orders SET status='Collected',pickup_code=NULL,operator_id=$2,updated_at=now(),collected_at=now() WHERE id=$1",
    [order.id, operator],
  );
}
