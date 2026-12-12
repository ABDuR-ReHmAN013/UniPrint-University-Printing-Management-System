import { one, rows, listOrders } from "./records.js";
export const studentOrders = (id) => listOrders("o.student_id=$1", [id], true);
export const activeOrders = (id) =>
  listOrders(
    "o.student_id=$1 AND o.status IN ('Pending','Accepted','Printing','Ready for pickup')",
    [id],
    true,
  );
export const queue = () =>
  listOrders(
    "o.status IN ('Pending','Accepted','Printing')",
    [],
    false,
    "(o.status='Pending') DESC,o.created_at ASC",
  );
export const pickups = () =>
  listOrders("o.status='Ready for pickup'", [], false, "o.updated_at ASC");
export const allOrders = () => listOrders("true");
export const notices = (id) =>
  rows(
    "SELECT id,message,created_at,read_at FROM notifications WHERE user_id=$1 ORDER BY (read_at IS NULL) DESC, id DESC LIMIT 50",
    [id],
  );
export const readNotice = (id, owner) =>
  one(
    "UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=$1 AND user_id=$2 RETURNING id,read_at",
    [id, owner],
  );
