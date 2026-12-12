import OrderSummary from "./OrderSummary";
import { useState } from "react";
import { useResource } from "../../hooks/useResource";
import { orders } from "../../services/orderService";
import { useAuth } from "../../context/session";
import { Modal, Facts, Feedback, Status, Button } from "../common/UI";
import { date } from "../../utils/format";
import { printFacts } from "../../utils/printFacts";
export default function Details({ id, close, refresh, actions }) {
  const { user } = useAuth(),
    state = useResource("/orders/" + id),
    o = state.data,
    [confirm, set] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function cancel() {
    wait(true);
    try {
      await orders.cancel(id);
      refresh();
      close();
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Modal
      title={o?.order_number || "Order details"}
      close={() => {
        if (!busy) close();
      }}
    >
      <Feedback state={state} />
      {o && (
        <>
          <Status value={o.status} />
          {user.role === "operator" ? (
            <div className="review receipt">
              <OrderSummary order={o} />
              {o.rejection_reason && <p>Rejection reason: {o.rejection_reason}</p>}
              {actions?.(o)}
            </div>
          ) : (
            <Facts
              values={{
                ...printFacts(o),
                Payment: o.paid_at ? "Received " + date(o.paid_at) : "Unpaid",
                ...(o.rejection_reason
                  ? { "Rejection reason": o.rejection_reason }
                  : {}),
              }}
            />
          )}
          <h3>Status history</h3>
          {o.history.map((h, i) => (
            <p className="listrow" key={i}>
              {h.new_status}
              <small>
                {h.changed_by} · {new Date(h.created_at).toLocaleString()}
              </small>
            </p>
          ))}
          {user.role === "student" && o.status === "Pending" && (
            <div>
              {confirm ? (
                <>
                  <p>Cancel this print order?</p>
                  <Button disabled={busy} onClick={cancel}>
                    Confirm cancellation
                  </Button>{" "}
                  <Button kind="plain" onClick={() => set(false)}>
                    Keep order
                  </Button>
                </>
              ) : (
                <Button kind="plain" onClick={() => set(true)}>
                  Cancel order
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </Modal>
  );
}
