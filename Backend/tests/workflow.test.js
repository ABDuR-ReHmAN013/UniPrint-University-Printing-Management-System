import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const database = process.env.TEST_DATABASE_URL;
test(
  "PostgreSQL order lifecycle, account isolation, upload limits and atomic collection",
  {
    skip: database ? false : "Set TEST_DATABASE_URL to run against PostgreSQL.",
    timeout: 120000,
  },
  async (t) => {
    const { default: pg } = await import("pg");
    const admin = new pg.Pool({ connectionString: database });
    const schema = "uniprint_test_" + randomUUID().replaceAll("-", "");
    const url = new URL(database);
    url.searchParams.set("options", "-c search_path=" + schema + ",public");
    const folder = await mkdtemp(path.join(os.tmpdir(), "uniprint-uploads-"));
    const env = {
      DATABASE_URL: url.href,
      JWT_SECRET: randomBytes(40).toString("hex"),
      OPERATOR_EMAIL: "operator@example.edu",
      OPERATOR_INVITE_CODE: randomBytes(24).toString("hex"),
      OPERATOR_PASSWORD: randomBytes(18).toString("hex"),
      PICKUP_LOCATIONS: "Campus Print Centre",
      FRONTEND_ORIGIN: "http://localhost:5173",
      UPLOAD_DIR: folder,
      UNIVERSITY_EMAIL_DOMAIN: "example.edu",
      SMTP_URL: "",
      DEV_RECOVERY: "false",
    };
    Object.assign(process.env, env);
    await admin.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      await admin.query("DROP SCHEMA " + schema + " CASCADE");
      await admin.end();
      await rm(folder, { recursive: true, force: true });
    });
    const cwd = fileURLToPath(new URL("../", import.meta.url));
    for (const command of ["migrate", "migrate", "seed", "seed"])
      execFileSync(process.execPath, ["../database/manage.js", command], {
        cwd,
        env: process.env,
        stdio: "pipe",
      });
    const { app } = await import("../src/app.js"),
      { pool } = await import("../src/config/db.js");
    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    t.after(async () => {
      await new Promise((resolve) => server.close(resolve));
      await pool.end();
    });
    const base = "http://127.0.0.1:" + server.address().port + "/api";
    async function request(method, route, body, cookie, status = 200) {
      const multipart = body instanceof FormData;
      const r = await fetch(base + route, {
        method,
        headers: {
          Origin: env.FRONTEND_ORIGIN,
          "X-UniPrint-Request": "1",
          ...(cookie ? { cookie } : {}),
          ...(body && !multipart ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? (multipart ? body : JSON.stringify(body)) : undefined,
      });
      assert.equal(
        r.status,
        status,
        method + " " + route + " returned " + r.status,
      );
      return r;
    }
    const get = async (route, cookie) =>
      (await request("GET", route, null, cookie)).json();
    const post = async (route, body, cookie, status) =>
      (await request("POST", route, body, cookie, status)).json();
    const patch = async (route, body, cookie, status) =>
      (await request("PATCH", route, body, cookie, status)).json();
    const a = {
      full_name: "Test Student",
      email: "student@example.edu",
      enrollment_number: "A-123",
      password: "Student-test-42",
    };
    const b = { ...a, email: "other@example.edu", enrollment_number: "A-124" };
    const staff = { full_name: "Invited Operator", role: "operator",
      email: "invited@example.edu", password: "Operator-test-42" };
    await post("/auth/register", staff, null, 403);
    const invited = await post("/auth/register", { ...staff, invitation: env.OPERATOR_INVITE_CODE }, null, 201);
    assert.equal(invited.role, "operator");
    const student = await post("/auth/register", a, null, 201);
    await post("/auth/register", b, null, 201);
    await post(
      "/auth/register",
      { ...a, enrollment_number: "A-125" },
      null,
      409,
    );
    await post(
      "/auth/register",
      { ...a, email: "third@example.edu" },
      null,
      409,
    );
    const stored = (
      await pool.query("SELECT password_hash FROM users WHERE id=$1", [
        student.id,
      ])
    ).rows[0];
    assert.match(stored.password_hash, /^\$2/);
    const login = async (data, role) =>
      (
        await request("POST", "/auth/login", {
          email: data.email,
          password: data.password,
          role,
          remember: true,
        })
      ).headers
        .get("set-cookie")
        .split(";")[0];
    await post(
      "/auth/login",
      { ...a, password: "wrong", role: "student" },
      null,
      401,
    );
    await post("/auth/login", { ...a, role: "operator" }, null, 401);
    const s = await login(a, "student"),
      other = await login(b, "student"),
      op = await login(
        { email: env.OPERATOR_EMAIL, password: env.OPERATOR_PASSWORD },
        "operator",
      );
    const query = { email: a.email, subject: "Pickup", message: "Where is the counter?" };
    await post("/support", { ...query, message: "  " }, null, 422);
    const ticket = await post("/support", query, null, 201);
    await request("GET", "/support", null, null, 401);
    await request("GET", "/support", null, s, 403);
    const [received] = await get("/support", op);
    assert.equal(received.id, ticket.id);
    assert.equal(received.message, query.message);
    const resolvePath = "/support/" + ticket.id + "/resolve";
    await patch(resolvePath, {}, s, 403);
    await patch(resolvePath, {}, op, 200);
    assert.deepEqual(await get("/support", op), []);
    const linked = await post("/support/mine", { ...query, email: b.email }, s, 201);
    assert.ok((await get("/notifications", op)).some(n => n.message.includes("#" + linked.id)));
    const replyPath = "/support/" + linked.id + "/reply";
    const reply = "Collect at the main counter.";
    await patch(replyPath, { reply }, other, 403);
    await patch(replyPath, { reply }, op, 200);
    await patch(replyPath, { reply }, op, 409);
    assert.equal((await get("/support/mine", s))[0].reply, reply);
    assert.deepEqual(await get("/support/mine", other), []);
    const [notice] = await get("/notifications", s);
    assert.ok(notice.message.includes("#" + linked.id));
    assert.equal(notice.read_at, null);
    await patch("/notifications/" + notice.id + "/read", {}, s, 200);
    assert.ok((await get("/notifications", s))[0].read_at);
    assert.equal((await get("/auth/me", s)).id, student.id);
    assert.equal((await get("/student/dashboard", s)).stats["Total orders"], 0);
    await request("GET", "/operator/queue", null, s, 403);
    await request("GET", "/orders", null, null, 401);
    assert.equal(
      (
        await fetch(base + "/auth/logout", {
          method: "POST",
          headers: { cookie: s },
        })
      ).status,
      403,
    );
    const { PDFDocument } = await import("pdf-lib"),
      pdf = await PDFDocument.create();
    for (let i = 0; i < 5; i++) pdf.addPage();
    const bytes = await pdf.save();
    function form(bytes, name = "Research.pdf", type = "application/pdf") {
      const data = new FormData();
      data.append("file", new Blob([bytes], { type }), name);
      return data;
    }
    await post("/documents", form("not a pdf"), s, 400);
    await post("/documents", form(bytes, "document.txt", "text/plain"), s, 400);
    await post(
      "/documents",
      form(new Uint8Array(20 * 1024 * 1024 + 1)),
      s,
      413,
    );
    const doc = await post("/documents", form(bytes), s, 201);
    assert.equal(doc.page_count, 5);
    const p = {
      document_id: doc.id,
      request_id: randomUUID(),
      copies: 2,
      paper_size: "A4",
      printing_mode: "Colour",
      paper_sides: "Double-sided",
      page_range: "1-3",
      orientation: "Portrait",
      pickup_location: env.PICKUP_LOCATIONS,
      binding: "Staple",
      special_instructions: "Keep copies separate",
    };
    await post("/orders/quote", { ...p, page_range: "1-6" }, s, 400);
    await post("/orders/quote", p, other, 404);
    const q = await post("/orders/quote", p, s);
    assert.equal(q.total_amount, "100.00");
    assert.equal(q.printed_pages, 6);
    assert.equal(q.sheets, 4);
    assert.equal((await get("/orders", s)).length, 0);
    await post("/orders", { ...p, reviewed_amount: "1.00" }, s, 409);
    const [o, duplicate] = await Promise.all(
      [1, 2].map(() =>
        post("/orders", { ...p, reviewed_amount: q.total_amount }, s, 201),
      ),
    );
    assert.equal(o.id, duplicate.id);
    assert.equal(
      (await pool.query("SELECT count(*)::int AS n FROM orders")).rows[0].n,
      1,
    );
    const uri = "/orders/" + o.id;
    assert.equal((await get("/orders/active", s))[0].status, "Pending");
    const center = "/notifications?center=1";
    const inbox = await get(center, op);
    assert.equal(inbox.waiting, 1);
    assert.ok(inbox.unread >= 1);
    assert.equal((await get(center, other)).unread, 0);
    const bulk = "/notifications/read-all";
    await patch(bulk, { through: inbox.latest }, null, 401);
    await patch(bulk, { through: "invalid" }, op, 400);
    await patch(bulk, { through: inbox.latest }, other, 200);
    assert.equal((await get(center, op)).unread, inbox.unread);
    await patch(bulk, { through: inbox.latest }, op, 200);
    assert.equal((await get(center, op)).unread, 0);
    assert.ok((await get(center, s)).unread > 0);
    await request("GET", uri, null, other, 404);
    await request(
      "GET",
      "/documents/" + doc.id + "/download",
      null,
      other,
      404,
    );
    await patch(uri + "/status", { status: "Collected" }, op, 409);
    await patch(uri + "/status", { status: "Accepted" }, s, 403);
    await patch(uri + "/status", { status: "Accepted" }, op);
    assert.equal(
      (await get(uri, op)).special_instructions,
      p.special_instructions,
    );
    assert.deepEqual(
      new Uint8Array(
        await (
          await request("GET", "/documents/" + doc.id + "/download", null, op)
        ).arrayBuffer(),
      ),
      bytes,
    );
    await patch(uri + "/cancel", {}, s, 409);
    await patch(uri + "/status", { status: "Printing" }, op);
    await patch(uri + "/status", { status: "Ready for pickup" }, op);
    const ready = (await get("/orders/active", s))[0];
    assert.match(ready.pickup_code, /^\d{8}$/);
    assert.equal(
      "pickup_code" in (await get("/operator/pickups", op))[0],
      false,
    );
    for (let i = 0; i < 5; i++)
      await post(uri + "/verify-pickup", { code: "incorrect" }, op, 422);
    await post(uri + "/verify-pickup", { code: ready.pickup_code }, op, 429);
    await pool.query(
      "UPDATE orders SET retry_after=now()-interval '1 second' WHERE id=$1",
      [o.id],
    );
    await post(uri + "/verify-pickup", { code: ready.pickup_code }, op);
    await post(
      uri + "/collect",
      { code: ready.pickup_code, payment_received: true, amount: "1.00" },
      op,
      400,
    );
    const receipt = {
      code: ready.pickup_code,
      payment_received: true,
      amount: q.total_amount,
    };
    const forOrder = (item) => item.message.startsWith(ready.order_number + " ");
    for (const account of [s, op]) {
      assert.ok((await get(center, account)).items.some(forOrder));
    }
    await post(uri + "/collect", receipt, op);
    for (const account of [s, op]) {
      const after = await get(center, account);
      assert.equal(after.items.some(forOrder), false);
      assert.equal(after.unread, 0);
      assert.equal((await get("/notifications", account)).some(forOrder), false);
      assert.ok(after.items.some((item) => item.message.includes("#" + linked.id)));
    }
    await post(uri + "/collect", receipt, op, 409);
    assert.equal((await get("/orders/active", s)).length, 0);
    assert.equal((await get("/orders", s))[0].pickup_code, null);
    assert.equal((await get("/operator/history", op))[0].paid_amount, "100.00");
    assert.equal((await get(uri, s)).history.length, 5);
    const dashboard = await get("/operator/dashboard", op);
    assert.equal(dashboard.revenue.length, 7);
    assert.equal(dashboard.revenue.at(-1).amount, 100);
    for (const status of ["Cancelled", "Rejected"]) {
      const extra = await post(
        "/orders",
        { ...p, request_id: randomUUID(), reviewed_amount: q.total_amount },
        s,
        201,
      );
      if (status === "Cancelled")
        await patch("/orders/" + extra.id + "/cancel", {}, s);
      else
        await patch(
          "/orders/" + extra.id + "/status",
          { status, reason: "Damaged source" },
          op,
        );
    }
    await post(
      "/auth/change-password",
      { current: a.password, password: "New-student-test42" },
      s,
    );
    await request("GET", "/auth/me", null, s, 401);
    await post(
      "/auth/forgot-password",
      { email: a.email, role: "student" },
      null,
      503,
    );
    const token = randomBytes(32).toString("hex"),
      hash = createHash("sha256").update(token).digest("hex");
    await pool.query(
      "INSERT INTO reset_tokens VALUES($1,$2,now()+interval '1 minute')",
      [hash, student.id],
    );
    await post("/auth/reset-password", { token, password: "Reset-student-42" });
    await post(
      "/auth/reset-password",
      { token, password: "Reset-student-43" },
      null,
      400,
    );
    const fresh = await login(
      { ...a, password: "Reset-student-42" },
      "student",
    );
    await post("/auth/logout", {}, fresh);
    await request("GET", "/auth/me", null, fresh, 401);
  },
);
