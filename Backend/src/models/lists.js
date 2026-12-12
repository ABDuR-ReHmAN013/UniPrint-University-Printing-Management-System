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
export const readNotice = (id, owner) =>
  one(
    "UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=$1 AND user_id=$2 RETURNING id,read_at",
    [id, owner],
  );

// Count across the full inbox before limiting the panel to its latest entries.
export const notificationCenter = (user) =>
  rows(
    `SELECT n.id, n.message, n.created_at, n.read_at, o.status AS order_status,
       count(*) FILTER (WHERE n.read_at IS NULL) OVER ()::int AS unread,
       count(*) FILTER (WHERE pending) OVER ()::int AS waiting,
       max(n.id) FILTER (WHERE pending) OVER () AS latest_waiting,
       max(n.id) OVER () AS latest
     FROM notifications n
     LEFT JOIN orders o ON o.order_number=split_part(n.message, ' ', 1)
       AND ($2='operator' OR o.student_id=$1)
     CROSS JOIN LATERAL (SELECT n.read_at IS NULL AND o.status='Pending'
       AND n.message=o.order_number || ' \u00b7 New print request' AS pending) AS flags
     WHERE n.user_id=$1 AND o.status IS DISTINCT FROM 'Collected'
     ORDER BY (n.read_at IS NULL) DESC, n.id DESC LIMIT 50`,
    [user.id, user.role],
  );

export const readThrough = (owner, through) =>
  one(
    `WITH updated AS (
       UPDATE notifications SET read_at=now()
       WHERE user_id=$1 AND id <= $2 AND read_at IS NULL RETURNING id
     ) SELECT count(*)::int AS updated FROM updated`,
    [owner, through],
  );
