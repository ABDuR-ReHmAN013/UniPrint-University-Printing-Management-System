import { randomInt } from "node:crypto";
import { transaction } from "../config/db.js";
import { locations } from "../config/settings.js";
import * as model from "../models/orders.js";
import { calculate } from "./pricing.js";
import { check } from "../utils/errors.js";
export async function pricing(db) {
  const rates = await model.rates(db);
  return { rates, bindings: await model.bindings(db), locations };
}
export async function quote(user, p, db) {
  const doc = await model.ownedDocument(user.id, p.document_id, db);
  check(doc, "Document unavailable. Upload it again.", 404);
  const { rates, bindings } = await pricing(db);
  return { ...calculate(p, doc, rates, bindings, locations), document: doc };
}

export async function create(user, p) {
  check(
    typeof p.request_id === "string" &&
      /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(p.request_id),
    "Missing confirmation key.",
  );
  return transaction(async (db) => {
    const existing = await model.reserveRequest(user.id, p.request_id, db);
    if (existing) return existing;
    const q = await quote(user, p, db);
    check(
      q.total_amount === p.reviewed_amount,
      "Pricing has changed. Review your order again.",
      409,
    );
    const order = await model.insertOrder(user.id, p, q, db);
    await model.logChange(db, order, null, "Pending", user.id);
    return order;
  });
}
export async function detail(user, id) {
  const [order] = await model.orderForUser(id, user);
  check(order, "Order unavailable.", 404);
  order.history = await model.history(id);
  return order;
}
import { allowedTransition } from "./lifecycle.js";
export async function transition(user, id, next, reason) {
  return transaction(async (db) => {
    const order = await model.lockOrder(id, user, db);
    check(order, "Order unavailable.", 404);
    check(
      allowedTransition(order.status, next, user.role),
      "This action is unavailable for the current status.",
      409,
    );
    if (next === "Rejected")
      check(
        typeof reason === "string" &&
          reason.trim().length >= 2 &&
          reason.length <= 500,
        "Provide a rejection reason (2–500 characters).",
      );
    const code =
      next === "Ready for pickup"
        ? String(randomInt(10000000, 100000000))
        : null;
    await model.updateStatus(
      id,
      next,
      code,
      user.role === "operator" ? user.id : null,
      next === "Rejected" ? reason.trim() : null,
      db,
    );
    await model.logChange(db, order, order.status, next, user.id);
    return { status: next };
  });
}
export async function pickup(user, id, body, collect) {
  const result = await transaction(async (db) => {
    const order = await model.lockOrder(id, user, db);
    check(order, "Order unavailable.", 404);
    check(
      order.status === "Ready for pickup",
      "Order is no longer awaiting pickup.",
      409,
    );
    check(
      !order.retry_after || new Date(order.retry_after) <= new Date(),
      "Too many attempts. Try again after 15 minutes.",
      429,
    );
    if (order.pickup_code !== body.code) {
      await model.wrongCode(id, db);
      return { wrong: true };
    }
    if (!collect) return { verified: true };
    check(
      body.payment_received === true &&
        String(body.amount) === order.total_amount,
      "Confirm receipt of the exact amount due.",
    );
    await model.recordPayment(order, user.id, db);
    await model.logChange(db, order, order.status, "Collected", user.id);
    return { status: "Collected" };
  });
  check(!result.wrong, "Incorrect pickup code.", 422);
  return result;
}
