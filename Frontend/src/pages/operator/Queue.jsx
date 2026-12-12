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
export default function Queue() {
  const state = useResource("/operator/queue", true),
    [tab, filter] = useState("All"),
    [id, details] = useState(null),
    [reject, setReject] = useState(null),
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
      setReject(null);
      state.reload();
      if (message) notify(message);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  if (!state.data) return <Feedback state={state} />;
  const shown = state.data.filter((o) => tab === "All" || o.status === tab);
  return (
    <section className="panel">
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
      {err && !reject && (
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
              </td>
              <td>{o.student_name}</td>
              <td>{money(o.total_amount)}</td>
              <td>
                <Status value={o.status} />
              </td>
              <td>
                <div className="row wrap">
                  {o.status === "Pending" ? (
                    <Button
                      kind="danger"
                      disabled={busy}
                      onClick={() => {
                        setReject(o);
                        setReason("");
                        fail("");
                      }}
                    >
                      Reject
                    </Button>
                  ) : (
                    <>
                      <button
                        className="icon"
                        aria-label={
                          "View print settings for " + o.original_name
                        }
                        title="View print settings"
                        onClick={() => details(o.id)}
                      >
                        <Settings2 size={17} />
                      </button>
                      <button
                        className="icon"
                        aria-label={"Download " + o.original_name}
                        title="Download PDF"
                        disabled={busy}
                        onClick={() => run(() => operator.download(o))}
                      >
                        <Download size={17} />
                      </button>
                    </>
                  )}
                  <Button
                    disabled={busy}
                    onClick={() =>
                      run(
                        () =>
                          operator.status(
                            o.id,
                            {
                              Pending: "Accepted",
                              Accepted: "Printing",
                              Printing: "Ready for pickup",
                            }[o.status],
                          ),
                        "Order status updated.",
                      )
                    }
                  >
                    {
                      {
                        Pending: "Accept",
                        Accepted: "Start printing",
                        Printing: "Mark ready",
                      }[o.status]
                    }
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty>
          No {tab === "All" ? "queued" : tab.toLowerCase()} requests.
        </Empty>
      )}
      {id && (
        <Details id={id} close={() => details(null)} refresh={state.reload} />
      )}
      {reject && (
        <Modal
          title={"Reject " + reject.order_number + "?"}
          close={() => {
            if (!busy) setReject(null);
          }}
        >
          <form
            className="formstack"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                () => operator.status(reject.id, "Rejected", reason),
                "Order rejected.",
              );
            }}
          >
            <p>The student will see the reason in their order details.</p>
            <Field label="Rejection reason">
              <textarea
                required
                minLength={2}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            {err && (
              <p role="alert" className="error">
                {err}
              </p>
            )}
            <div className="actions">
              <Button
                kind="plain"
                disabled={busy}
                onClick={() => setReject(null)}
              >
                Keep order
              </Button>
              <Button type="submit" disabled={busy}>
                Confirm rejection
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
