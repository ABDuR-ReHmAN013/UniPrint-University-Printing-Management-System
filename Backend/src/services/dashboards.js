import { one, rows, listOrders } from "../models/records.js";
import { pricing } from "./orders.js";
import { timezone } from "../config/settings.js";
export async function studentDashboard(id) {
  const stats = await one(
    `SELECT count(*)::int AS "Total orders",count(*) FILTER(WHERE status IN ('Pending','Accepted','Printing'))::int AS "In progress",
 count(*) FILTER(WHERE status='Ready for pickup')::int AS "Ready for pickup",count(*) FILTER(WHERE status='Collected')::int AS "Completed" FROM orders WHERE student_id=$1`,
    [id],
  );
  return {
    stats,
    pricing: await pricing(),
    recent: await listOrders(
      "o.student_id=$1",
      [id],
      false,
      "o.created_at DESC LIMIT 5",
    ),
  };
}
export async function operatorDashboard() {
  const stats = await one(
    `SELECT count(*) FILTER(WHERE status='Pending')::int AS "Pending requests",count(*) FILTER(WHERE status='Printing')::int AS "Printing",
 count(*) FILTER(WHERE status='Ready for pickup')::int AS "Ready for pickup",count(*) FILTER(WHERE (collected_at AT TIME ZONE $1)::date=(now() AT TIME ZONE $1)::date)::int AS "Collected today" FROM orders`,
    [timezone],
  );
  const revenue = await rows(
    `WITH days AS (SELECT (now() AT TIME ZONE $1)::date-i AS day FROM generate_series(0,6) i)
 SELECT to_char(day,'YYYY-MM-DD') AS date,to_char(day,'Dy') AS label,COALESCE(sum(amount),0)::float8 AS amount FROM days
 LEFT JOIN payments ON (paid_at AT TIME ZONE $1)::date=day GROUP BY day ORDER BY day`,
    [timezone],
  );
  return {
    stats,
    revenue,
    recent: await listOrders(
      "o.status IN ('Pending','Accepted','Printing')",
      [],
      false,
      "o.created_at DESC LIMIT 5",
    ),
  };
}
