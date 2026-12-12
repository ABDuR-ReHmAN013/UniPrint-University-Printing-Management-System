export const money = (n) =>
  "Rs. " + Number(n).toLocaleString("en-PK", { maximumFractionDigits: 2 });
export const date = (s) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(s));

export function pdfMetadata(doc) {
  const size = doc.file_size < 1048576
    ? Math.ceil(doc.file_size / 1024) + " KB"
    : (doc.file_size / 1048576).toFixed(2) + " MB";
  const pages = doc.page_count === 1 ? "1 page" : doc.page_count + " pages";
  return ["PDF", size, pages].join(" \u00b7 ");
}
