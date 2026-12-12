import { Bell, CircleCheck, CircleX, Clock, FilePlus2, MessageCircle, PackageCheck, Printer } from "lucide-react";

const events = {
  "New print request": ["New print order received", "is waiting for review.", FilePlus2, "blue"],
  Pending: ["Order submitted", "is waiting for review.", Clock, "blue"],
  Accepted: ["Order accepted", "has been accepted.", CircleCheck, "amber"],
  Printing: ["Printing started", "is being printed.", Printer, "amber"],
  "Ready for pickup": ["Ready for pickup", "is ready for collection.", PackageCheck, "green"],
  Collected: ["Order completed", "has been collected.", CircleCheck, "purple"],
  Rejected: ["Order rejected", "was rejected. See order history for details.", CircleX, "red"],
  Cancelled: ["Order cancelled", "was cancelled.", CircleX, "red"],
};

export function describe(item, role) {
  const [ref, kind] = item.message.split(" \u00b7 ");
  if (/^UP-\d+$/.test(ref) && Object.hasOwn(events, kind)) {
    const [title, suffix, icon, tone] = events[kind];
    const status = item.order_status || kind;
    const closed = ["Collected", "Cancelled", "Rejected"].includes(status);
    const path = closed ? "orders/history" : role === "student" ? "orders/track"
      : status === "Ready for pickup" ? "pickup" : "queue";
    return { title, message: "Order #" + ref + " " + suffix, icon, tone,
      path: "/" + role + "/" + path,
      label: closed ? "View history" : path === "queue" ? "View queue" : path === "pickup" ? "View pickups" : "Track orders" };
  }
  const reply = item.message.startsWith("Support replied to #");
  const query = item.message.startsWith("New support query #");
  return {
    title: reply ? "Support replied" : query ? "New support query" : "UniPrint update",
    message: item.message.replace(". Open Help & support > My queries.", ""),
    icon: reply || query ? MessageCircle : Bell, tone: "slate",
    panel: reply ? "My queries" : "Help & support", label: "Open support",
  };
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export function timeAgo(value) {
  const seconds = (Date.now() - Date.parse(value)) / 1000;
  if (seconds < 60) return "Just now";
  for (const [unit, size] of [["day", 86400], ["hour", 3600], ["minute", 60]]) {
    if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit);
  }
}
