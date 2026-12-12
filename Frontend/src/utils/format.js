export const money = (n) =>
  "Rs. " + Number(n).toLocaleString("en-PK", { maximumFractionDigits: 2 });
export const date = (s) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(s));
