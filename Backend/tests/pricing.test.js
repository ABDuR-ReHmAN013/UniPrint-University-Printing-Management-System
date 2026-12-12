import test from "node:test";
import assert from "node:assert/strict";
import { calculate, countPages } from "../src/services/pricing.js";
import { allowedTransition } from "../src/services/lifecycle.js";
const prefs = {
  copies: 3,
  printing_mode: "Colour",
  paper_size: "A3",
  binding: "Spiral",
  orientation: "Landscape",
  paper_sides: "Double-sided",
  pickup_location: "Main",
  special_instructions: "",
  page_range: "5, 1-2",
};
const args = [
  { page_count: 5 },
  [{ printing_mode: "Colour", paper_size: "A3", price_per_page: "15.25" }],
  [{ binding: "Spiral", amount: "5.25" }],
  ["Main"],
];
test("charges selected printed pages and binding per copy while counting duplex sheets per copy", () => {
  assert.deepEqual(calculate(prefs, ...args), {
    printed_pages: 9,
    sheets: 6,
    total_amount: "153.00",
    payment_method: "Pay on collection",
  });
});
test("all pages, single-sided copies and zero-priced binding", () => {
  const result = calculate(
    { ...prefs, paper_sides: "Single-sided", page_range: "All" },
    ...args,
  );
  assert.equal(result.printed_pages, 15);
  assert.equal(result.sheets, 15);
  assert.equal(result.total_amount, "244.50");
});
test("server rejects invalid preferences", () => {
  for (const change of [
    { copies: 0 },
    { copies: 101 },
    { copies: 1.5 },
    { binding: "Hardback" },
    { paper_size: "A1" },
    { orientation: "invalid" },
    { paper_sides: "unknown" },
    { pickup_location: "other" },
    { special_instructions: "x".repeat(1001) },
  ])
    assert.throws(() => calculate({ ...prefs, ...change }, ...args));
});
for (const range of [
  "",
  "0",
  "2-1",
  "1-6",
  "2,2",
  "1-3,3-4",
  "1.5",
  "1,,2",
  "-1",
  "1-",
  "1e3",
  null,
])
  test("invalid page selection " + JSON.stringify(range), () =>
    assert.throws(() => countPages(range, 5)),
  );
test("role and state control every transition", () => {
  const states = [
    "Pending",
    "Accepted",
    "Printing",
    "Ready for pickup",
    "Collected",
    "Rejected",
    "Cancelled",
  ];
  for (const role of ["operator", "student"])
    for (const from of states)
      for (const to of states) {
        const valid =
          role === "student"
            ? from === "Pending" && to === "Cancelled"
            : [
                "Pending:Accepted",
                "Pending:Rejected",
                "Accepted:Printing",
                "Printing:Ready for pickup",
              ].includes(from + ":" + to);
        assert.equal(allowedTransition(from, to, role), valid);
      }
});
