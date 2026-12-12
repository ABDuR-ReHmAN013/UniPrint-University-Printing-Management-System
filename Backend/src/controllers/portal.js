import * as lists from "../models/lists.js";
import * as reports from "../services/dashboards.js";
import { pricing } from "../services/orders.js";
import { profile } from "../services/accounts.js";
import { check } from "../utils/errors.js";
export const prices = async (req, res) => res.json(await pricing());
export const editProfile = async (req, res) =>
  res.json(await profile(req.user, req.body));
export async function notifications(req, res) {
  const rows = await lists.notificationCenter(req.user);
  if (req.query.center !== "1") {
    return res.json(rows.map(({ id, message, created_at, read_at }) =>
      ({ id, message, created_at, read_at })));
  }
  const { unread = 0, waiting = 0, latest = "0" } = rows[0] ?? {};
  res.json({
    unread, waiting, latest, latestWaiting: rows[0]?.latest_waiting ?? "0",
    items: rows.map(({ id, message, created_at, read_at, order_status }) =>
      ({ id, message, created_at, read_at, order_status })),
  });
}
export async function readAll(req, res) {
  const through = req.body?.through;
  check(typeof through === "string" && /^\d{1,19}$/.test(through) &&
    BigInt(through) <= 9223372036854775807n, "Invalid notification number.");
  res.json(await lists.readThrough(req.user.id, through));
}
export async function read(req, res) {
  const notification = await lists.readNotice(req.params.id, req.user.id);
  check(notification, "Notification unavailable.", 404);
  res.json(notification);
}
export const studentDashboard = async (req, res) =>
  res.json(await reports.studentDashboard(req.user.id));
export const operatorDashboard = async (req, res) =>
  res.json(await reports.operatorDashboard());
export const orders = async (req, res) =>
  res.json(await lists.studentOrders(req.user.id));
export const active = async (req, res) =>
  res.json(await lists.activeOrders(req.user.id));
export const queue = async (req, res) => res.json(await lists.queue());
export const pickups = async (req, res) => res.json(await lists.pickups());
export const history = async (req, res) => res.json(await lists.allOrders());
