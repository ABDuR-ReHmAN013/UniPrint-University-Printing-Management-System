import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Download, Settings2 } from "lucide-react";
import { useResource } from "../../hooks/useResource";
import { operator } from "../../services/operatorService";
import {
  Button,
  DocName,
  Empty,
  Feedback,
  Field,
  Modal,
  Status,
  Table,
} from "../../components/common/UI";
import { money } from "../../utils/format";
import Details from "../../components/orders/Details";
const transitions = {
  Pending: ["Accept", "Accepted"],
  Accepted: ["Start printing", "Printing"],
  Printing: ["Mark ready", "Ready for pickup"],
};

export default function Queue() {
  const state = useResource("/operator/queue", true),
    [tab, filter] = useState("All"),
    [id, details] = useState(null),
    [pending, setPending] = useState(null),
    [search, find] = useState(""),
    [reason, setReason] = useState(""),
    [busy, wait] = useState(false),
    [err, fail] = useState(""),
    { notify } = useOutletContext();
  async function run(fn, message) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await fn();
      setPending(null);
      state.reload();
      if (message) notify(message);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  if (!state.data) return <Feedback state={state} />;
  const shown = state.data.filter((o) =>
    (tab === "All" || o.status === tab) &&
    [o.order_number, o.original_name, o.student_name].join(" ").toLowerCase().includes(search.trim().toLowerCase())
  );
  function request(order, next, label) {
    details(null);
    fail("");
    setReason("");
    setPending({ order, next, label });
  }
  function actions(o, inDetails = false) {
    const transition = transitions[o.status];
    if (!transition) return null;
    const [label, next] = transition;
    return (
      <div className="row wrap queue-actions">
        {!inDetails && (
          <button className="icon" aria-label={"View print settings for " + o.original_name}
            title="View order details" onClick={() => { fail(""); details(o.id); }}>
            <Settings2 size={17} />
          </button>
        )}
        {o.status === "Pending" ? (
          <Button kind="danger" disabled={busy} onClick={() => request(o, "Rejected", "Reject")}>
            Reject
          </Button>
        ) : (
          <button className="icon" aria-label={"Download " + o.original_name}
            title="Download PDF" disabled={busy} onClick={() => run(() => operator.download(o))}>
            <Download size={17} />
          </button>
        )}
        <Button disabled={busy} onClick={() => request(o, next, label)}>{label}</Button>
        {inDetails && err && <p className="error" role="alert">{err}</p>}
      </div>
    );
  }
  const rejecting = pending?.next === "Rejected";
  return (
    <section className="panel queue-panel">
      <div className="queue-filters">
        <Field label="Search queue" type="search" placeholder="Name, file or order ID"
          value={search} onChange={(event) => find(event.target.value)} />
        <div className="tabs">
          {["All", "Pending", "Accepted", "Printing"].map((t) => (
            <button key={t} aria-pressed={t === tab} onClick={() => filter(t)}>
              {t}{" "}
              <small>
                {state.data.filter((o) => t === "All" || o.status === t).length}
              </small>
            </button>
          ))}
        </div>
      </div>
      {err && !pending && !id && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      {shown.length ? (
        <Table
          columns={[
            "Document",
            "Student",
            "Amount",
            "Status",
            "Available actions",
          ]}
        >
          {shown.map((o) => (
            <tr key={o.id}>
              <td>
                <DocName order={o} />
                <small>{[o.printing_mode, o.paper_size, o.paper_sides, o.printed_pages + " pp."].join(" / ")}</small>
              </td>
              <td>{o.student_name}<small>{new Date(o.created_at).toLocaleString()}</small></td>
              <td>{money(o.total_amount)}<small>{o.paid_at ? "Paid" : "Unpaid"}</small></td>
              <td>
                <Status value={o.status} />
              </td>
              <td>{actions(o)}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty>
          {search ? "No orders match your search." : "No " + (tab === "All" ? "queued" : tab.toLowerCase()) + " requests."}
        </Empty>
      )}
      {id && (
        <Details id={id} close={() => details(null)} actions={(order) => actions(order, true)} />
      )}
      {pending && (
        <Modal title={pending.label + " " + pending.order.order_number + "?"}
          close={() => { if (!busy) setPending(null); }}>
          <form className="formstack" onSubmit={(e) => {
            e.preventDefault();
            run(() => operator.status(pending.order.id, pending.next, rejecting ? reason : undefined),
              rejecting ? "Order rejected." : "Order status updated.");
          }}>
            <DocName order={pending.order} sub={pending.order.student_name} />
            {rejecting ? (
              <>
                <p>The student will see the reason in their order details.</p>
                <Field label="Rejection reason">
                  <textarea required minLength={2} maxLength={500} value={reason}
                    onChange={(e) => setReason(e.target.value)} />
                </Field>
              </>
            ) : (
              <p>Change status from {pending.order.status} to {pending.next}?</p>
            )}
            {err && <p role="alert" className="error">{err}</p>}
            <div className="actions wrap">
              <Button kind="plain" disabled={busy} onClick={() => setPending(null)}>
                {rejecting ? "Keep order" : "Cancel"}
              </Button>
              <Button type="submit" disabled={busy || (rejecting && reason.trim().length < 2)}>
                {busy ? "Updating..." : rejecting ? "Confirm rejection" : "Confirm change"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
