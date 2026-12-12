import { pool } from "../config/db.js";
export const rows = async (sql, params = [], db = pool) =>
  (await db.query(sql, params)).rows;
export const one = async (...args) => (await rows(...args))[0];
export const publicFields = "id,full_name,email,enrollment_number,role";
export const orderFields = `o.id,o.order_number,o.student_id,o.document_id,o.status,o.copies,o.paper_size,o.printing_mode,o.paper_sides,o.page_range,o.orientation,
 o.pickup_location,o.binding,o.special_instructions,o.printed_pages,o.sheets,o.total_amount,o.rejection_reason,o.created_at,o.updated_at,o.collected_at,
 d.original_name,d.file_size,d.page_count,u.full_name AS student_name,p.amount AS paid_amount,p.paid_at`;
export const orderFrom =
  " FROM orders o JOIN documents d ON d.id=o.document_id JOIN users u ON u.id=o.student_id LEFT JOIN payments p ON p.order_id=o.id ";
export function listOrders(
  where,
  params = [],
  student = false,
  sort = "o.created_at DESC",
  db = pool,
) {
  return rows(
    "SELECT " +
      orderFields +
      (student ? ",o.pickup_code" : "") +
      orderFrom +
      " WHERE " +
      where +
      " ORDER BY " +
      sort,
    params,
    db,
  );
}
