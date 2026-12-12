import * as lists from "../models/lists.js";
import * as reports from "../services/dashboards.js";
import { pricing } from "../services/orders.js";
import { profile } from "../services/accounts.js";
import { check } from "../utils/errors.js";
export const prices = async (req, res) => res.json(await pricing());
export const editProfile = async (req, res) =>
  res.json(await profile(req.user, req.body));
export const notifications = async (req, res) =>
  res.json(await lists.notices(req.user.id));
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
