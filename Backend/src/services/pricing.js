import { check } from "../utils/errors.js";
export function countPages(range, total) {
  if (range === "All") return total;
  check(
    typeof range === "string" && range.length <= 500 && range.trim(),
    "Enter pages such as 1–3, 5.",
  );
  const intervals = range
    .split(",")
    .map((part) => {
      const match = /^\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$/.exec(part);
      check(match, "Invalid page range. Use numbers and hyphens.");
      const start = Number(match[1]),
        end = Number(match[2] || match[1]);
      check(
        start >= 1 && end >= start && end <= total,
        "Page range is outside this document.",
      );
      return [start, end];
    })
    .sort((a, b) => a[0] - b[0]);
  let last = 0,
    count = 0;
  for (const [start, end] of intervals) {
    check(start > last, "Page ranges overlap.");
    count += end - start + 1;
    last = end;
  }
  return count;
}
export function calculate(p, doc, rates, bindings, locations) {
  check(
    Number.isInteger(p.copies) && p.copies >= 1 && p.copies <= 100,
    "Choose between 1 and 100 copies.",
  );
  const rate = rates.find(
    (r) => r.printing_mode === p.printing_mode && r.paper_size === p.paper_size,
  );
  const binding = bindings.find((b) => b.binding === p.binding);
  check(rate && binding, "Choose an available printing rate and binding.");
  check(
    ["Portrait", "Landscape"].includes(p.orientation) &&
      ["Single-sided", "Double-sided"].includes(p.paper_sides) &&
      locations.includes(p.pickup_location),
    "Check orientation, sides and pickup location.",
  );
  check(
    typeof p.special_instructions === "string" &&
      p.special_instructions.length <= 1000,
    "Instructions must fit within 1,000 characters.",
  );
  const selected = countPages(p.page_range, doc.page_count),
    printed_pages = selected * p.copies;
  const sheets =
    Math.ceil(selected / (p.paper_sides === "Double-sided" ? 2 : 1)) * p.copies;
  const cents =
    printed_pages * Math.round(Number(rate.price_per_page) * 100) +
    Math.round(Number(binding.amount) * 100) * p.copies;
  return {
    printed_pages,
    sheets,
    total_amount: (cents / 100).toFixed(2),
    payment_method: "Pay on collection",
  };
}
