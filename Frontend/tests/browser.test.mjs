import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";
const base = process.env.E2E_ORIGIN || "http://localhost:5173";
const launch = () =>
  chromium.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
    headless: true,
  });
test(
  "portal navigation, transition, registration validation and responsive public screens",
  { timeout: 100000 },
  async () => {
    const browser = await launch();
    try {
      const page = await browser.newPage();
      for (const [width, height] of [
        [1440, 900],
        [1366, 768],
        [768, 1024],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        for (const route of [
          "/",
          "/student/login",
          "/student/register",
          "/operator/login",
          "/operator/register",
        ]) {
          await page.goto(base + route);
          await page.getByRole("main").waitFor();
          await page.evaluate(() => document.fonts.ready);
          const dimensions = await page.evaluate(() => [
            document.documentElement.scrollWidth,
            document.documentElement.scrollHeight,
          ]);
          assert.ok(dimensions[0] <= width, route + " horizontal overflow");
          if (width >= 1000)
            assert.ok(
              dimensions[1] <= height,
              route + " desktop vertical overflow",
            );
        }
      }
      await page.goto(base);
      await page.getByRole("button", { name: "Continue as student" }).click();
      await page.locator(".printer-loader").waitFor();
      await page.locator(".printer-loader").waitFor({ state: "detached" });
      await page.getByRole("link", { name: "Create an account" }).click();
      await page.waitForURL("**/student/register");
      await page.locator(".printer-loader").waitFor({ state: "detached" });
      await page.getByLabel("Full name").fill("Test Student");
      await page.getByLabel("Enrollment number").fill("TEST-42");
      await page.getByLabel("University email").fill("test@example.edu");
      await page.getByLabel("Password", { exact: true }).fill("Password-123");
      await page
        .getByLabel("Confirm password", { exact: true })
        .fill("Mismatch-456");
      await page
        .getByRole("button", { name: "Create account", exact: true })
        .click();
      assert.match(await page.getByRole("alert").textContent(), /match/);
      await page.getByRole("button", { name: "Help & support" }).click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached" });
    } finally {
      await browser.close();
    }
  },
);
test(
  "browser registration through manual printing, verified payment and history",
  {
    skip:
      process.env.RUN_LIVE_E2E !== "1"
        ? "Set RUN_LIVE_E2E=1 and operator credentials for a seeded test API."
        : false,
    timeout: 180000,
  },
  async () => {
    const browser = await launch();
    try {
      const student = await browser.newContext(),
        staff = await browser.newContext(),
        s = await student.newPage(),
        o = await staff.newPage();
      const id = randomUUID().slice(0, 8),
        email =
          "test-" +
          id +
          "@" +
          (process.env.UNIVERSITY_EMAIL_DOMAIN || "example.edu"),
        password = "Test-" + randomUUID();
      async function signIn(page, address, pass) {
        await page.getByRole("heading", { name: "Welcome back" }).waitFor();
        await page.locator(".printer-loader").waitFor({ state: "detached" });
        await page.getByLabel(/^(University|Operator) email$/).fill(address);
        await page.getByLabel("Password", { exact: true }).fill(pass);
        await page
          .getByRole("button", { name: "Sign in", exact: true })
          .click();
        await page.waitForURL("**/dashboard");
      }
      await s.goto(base);
      await s.getByRole("button", { name: "Continue as student" }).click();
      await s.getByRole("link", { name: "Create an account" }).click();
      await s.waitForURL("**/student/register");
      await s.locator(".printer-loader").waitFor({ state: "detached" });
      await s.getByLabel("Full name").fill("Workflow Student");
      await s.getByLabel("Enrollment number").fill("TEST-" + id);
      await s.getByLabel("University email").fill(email);
      await s.getByLabel("Password", { exact: true }).fill(password);
      await s.getByLabel("Confirm password", { exact: true }).fill(password);
      await s
        .getByRole("button", { name: "Create account", exact: true })
        .click();
      await s.waitForURL("**/student/login");
      await signIn(s, email, password);
      await s.reload();
      await s
        .getByRole("link", { name: "New print order", exact: true })
        .last()
        .click();
      const require = createRequire(
          new URL("../../Backend/package.json", import.meta.url),
        ),
        { PDFDocument } = require("pdf-lib"),
        pdf = await PDFDocument.create();
      pdf.addPage();
      pdf.addPage();
      const name = "Workflow-" + id + ".pdf";
      await s
        .locator("input[type=file]")
        .setInputFiles({
          name,
          mimeType: "application/pdf",
          buffer: Buffer.from(await pdf.save()),
        });
      await s.getByText(name, { exact: true }).waitFor();
      await s.getByLabel("Number of copies").fill("2");
      await s.getByRole("button", { name: "Colour", exact: true }).click();
      await s
        .getByRole("button", { name: "Double-sided", exact: true })
        .click();
      await s.getByRole("button", { name: "Review order" }).click();
      await s.getByText(/^4 printed pages/).waitFor();
      assert.equal(
        await s.locator("dl div").filter({ hasText: "Physical sheets" }).locator("dd").textContent(),
        "2",
      );
      await s.getByRole("button", { name: "Edit order" }).click();
      assert.equal(await s.getByLabel("Number of copies").inputValue(), "2");
      await s.getByRole("button", { name: "Review order" }).click();
      await s.getByRole("button", { name: "Confirm order" }).click();
      await s.getByRole("link", { name: "Track order", exact: true }).click();
      await s.getByText("Pending", { exact: true }).waitFor();
      await o.goto(base + "/operator/login");
      await signIn(
        o,
        process.env.OPERATOR_EMAIL,
        process.env.OPERATOR_PASSWORD,
      );
      await o.getByText("New orders waiting", { exact: true }).waitFor();
      await o.getByRole("button", { name: "Dismiss message" }).click();
      await o.locator(".unread-dot").waitFor();
      await o.getByRole("button", { name: "Notifications" }).click();
      await o.getByRole("button", { name: "Mark all as read" }).click();
      await o.locator(".unread-dot").waitFor({ state: "detached" });
      await o.keyboard.press("Escape");
      await o.getByRole("link", { name: "Print queue", exact: true }).click();
      const row = o.getByRole("row").filter({ hasText: name });
      await row.getByRole("button", { name: "Accept", exact: true }).click();
      await o.getByRole("button", { name: "Confirm change" }).click();
      await row.getByRole("button", { name: /View print settings/ }).click();
      await o
        .getByRole("dialog")
        .getByText(/Double-sided/)
        .waitFor();
      await o.keyboard.press("Escape");
      const dl = o.waitForEvent("download");
      await row.getByRole("button", { name: "Download " + name }).click();
      assert.equal((await dl).suggestedFilename(), name);
      await row.getByRole("button", { name: "Start printing" }).click();
      await o.getByRole("button", { name: "Confirm change" }).click();
      await row.getByRole("button", { name: "Mark ready" }).click();
      await o.getByRole("button", { name: "Confirm change" }).click();
      await s.bringToFront();
      await s.locator(".code").waitFor({ timeout: 20000 });
      const code = await s.locator(".code").textContent();
      await o.getByRole("link", { name: "Ready for pickup" }).click();
      await o
        .locator("article")
        .filter({ hasText: name })
        .getByRole("button", { name: /Verify/ })
        .click();
      await o.getByLabel("Student pickup code").fill("00000000");
      await o.getByRole("button", { name: "Verify pickup" }).click();
      await o.getByText("Incorrect pickup code.", { exact: true }).waitFor();
      await o.getByLabel("Student pickup code").fill(code);
      await o.getByRole("button", { name: "Verify pickup" }).click();
      await o.getByRole("checkbox").check();
      const refreshed = o.waitForResponse((res) => res.url().includes("/notifications?center=1") && res.ok());
      await o.getByRole("button", { name: "Confirm handover" }).click();
      await o.getByText("Payment recorded and handover confirmed.").waitFor();
      await refreshed;
      await s.reload();
      for (const page of [s, o]) {
        await page.getByRole("link", { name: "Order history" }).click();
        await page.waitForURL("**/orders/history");
        await page.locator(".printer-loader").waitFor({ state: "detached" });
        await page.getByLabel("Search orders").fill(name);
        await page
          .getByRole("row")
          .filter({ hasText: name })
          .getByText("Collected", { exact: true })
          .waitFor();
        await page.setViewportSize({ width: 320, height: 568 });
        assert.equal(await page.locator(".menu-toggle, .portal-drawer").count(), 0);
        const account = page.getByRole("button", { name: /Account menu for/ });
        await account.click();
        await page.getByRole("switch", { name: "Dark mode" }).click();
        await page.getByRole("button", { name: "Log out" }).click();
        await page.getByRole("heading", { name: "Log out of UniPrint?" }).waitFor();
        assert.equal(await page.evaluate(() => document.activeElement.textContent), "Cancel");
        await page.keyboard.press("Escape");
        await page.locator("dialog[open]").waitFor({ state: "detached" });
        assert.ok(await account.evaluate((button) => button === document.activeElement));
        await page.getByRole("button", { name: "Notifications" }).click();
        await page.getByText("You're all caught up!", { exact: true }).waitFor();
        assert.equal(await page.locator(".unread-dot").count(), 0);
      }
    } finally {
      await browser.close();
    }
  },
);
