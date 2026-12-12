import { money } from "./format";
export function printFacts(o) {
  return {
    Document: o.original_name,
    "PDF size": (o.file_size / 1024 / 1024).toFixed(2) + " MB",
    "Document pages": o.page_count,
    Copies: o.copies,
    "Printing mode": o.printing_mode,
    "Paper size": o.paper_size,
    "Paper sides": o.paper_sides,
    "Page range": o.page_range,
    Orientation: o.orientation,
    "Printed pages": o.printed_pages,
    "Physical sheets": o.sheets,
    "Pickup location": o.pickup_location,
    Binding: o.binding,
    "Special instructions": o.special_instructions || "None",
    "Payment method": "Pay on collection",
    "Total cost": money(o.total_amount),
  };
}
