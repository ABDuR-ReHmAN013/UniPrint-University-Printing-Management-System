const transitions = {
  Pending: ["Accepted", "Rejected", "Cancelled"],
  Accepted: ["Printing"],
  Printing: ["Ready for pickup"],
};
export function allowedTransition(previous, next, role) {
  return Boolean(
    transitions[previous]?.includes(next) &&
    (role === "student"
      ? next === "Cancelled"
      : role === "operator" && next !== "Cancelled"),
  );
}
