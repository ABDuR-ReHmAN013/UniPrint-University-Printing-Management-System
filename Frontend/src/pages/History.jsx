import { useState } from "react";
import { Search } from "lucide-react";
import { useAuth } from "../context/session";
import { useResource } from "../hooks/useResource";
import {
  Feedback,
  Empty,
  Stats,
  Status,
  Button,
  Table,
  Field,
} from "../components/common/UI";
import { money, date } from "../utils/format";
import Details from "../components/orders/Details";
const statuses = [
  "Pending",
  "Accepted",
  "Printing",
  "Ready for pickup",
  "Collected",
  "Rejected",
  "Cancelled",
];
export default function History() {
  const student = useAuth().user.role === "student",
    state = useResource(student ? "/orders" : "/operator/history"),
    [id, setId] = useState(null),
    [search, find] = useState(""),
    [status, setStatus] = useState(""),
    [day, setDay] = useState(""),
    [sort, order] = useState("Newest first");
  if (!state.data) return <Feedback state={state} />;
  const all = state.data,
    paid = all.filter((o) => o.paid_at),
    shown = all.filter((o) => {
      const local = new Date(o.created_at);
      const ymd = [
        local.getFullYear(),
        String(local.getMonth() + 1).padStart(2, "0"),
        String(local.getDate()).padStart(2, "0"),
      ].join("-");
      return (
        (!status || o.status === status) &&
        (!day || day === ymd) &&
        [o.original_name, o.order_number, ...(student ? [] : [o.student_name])]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      );
    });
  if (sort === "Oldest first") shown.reverse();
  return (
    <div className="stack history">
      <Stats
        values={{
          "Total orders": all.length,
          "Collected orders": paid.length,
          [student ? "Total paid" : "Revenue collected"]: money(
            paid.reduce((sum, o) => sum + Number(o.paid_amount), 0),
          ),
        }}
      />
      <section className="panel">
        <h2>All orders</h2>
        <div className="filters">
          <Field label="Search orders">
            <div className="search">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => find(e.target.value)}
                placeholder={
                  student
                    ? "Document or order ID"
                    : "Name, file or order ID"
                }
              />
            </div>
          </Field>
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field
            label="Date"
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
          <Field label="Sort">
            <select value={sort} onChange={(e) => order(e.target.value)}>
              <option>Newest first</option>
              <option>Oldest first</option>
            </select>
          </Field>
        </div>
        <div className="row spread">
          <small>
            {shown.length} matching {shown.length === 1 ? "order" : "orders"}
          </small>
          <Button
            kind="plain"
            onClick={() => {
              find("");
              setStatus("");
              setDay("");
              order("Newest first");
            }}
          >
            Reset filters
          </Button>
        </div>
        {shown.length ? (
          <Table
            columns={
              student
                ? ["Document", "Date", "Cost", "Status"]
                : ["Order / Document", "Student", "Amount", "Status"]
            }
          >
            {shown.map((o) => (
              <tr key={o.id}>
                <td>
                  <button className="textlink" onClick={() => setId(o.id)}>
                    {student ? o.original_name : o.order_number}
                  </button>
                  <small>{student ? o.order_number : o.original_name}</small>
                </td>
                {student ? (
                  <td>{date(o.created_at)}</td>
                ) : (
                  <td>{o.student_name}<small>{new Date(o.created_at).toLocaleString()}</small></td>
                )}
                <td>{money(o.total_amount)}{!student && <small>{o.paid_at ? "Paid" : "Unpaid"}</small>}</td>
                <td>
                  <Status value={o.status} />
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>
            {all.length
              ? "No orders match these filters."
              : "Your order history is empty."}
          </Empty>
        )}
      </section>
      {id && (
        <Details id={id} close={() => setId(null)} refresh={state.reload} />
      )}
    </div>
  );
}
