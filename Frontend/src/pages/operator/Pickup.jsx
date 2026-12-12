import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useResource } from "../../hooks/useResource";
import { operator } from "../../services/operatorService";
import {
  DocName,
  Button,
  Empty,
  Field,
  Feedback,
} from "../../components/common/UI";
import { money } from "../../utils/format";
function Verify({ o, done }) {
  const [code, set] = useState(""),
    [paid, receive] = useState(false),
    [verified, verify] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  async function act(e) {
    e.preventDefault();
    wait(true);
    fail("");
    try {
      if (verified) {
        await operator.collect(o.id, {
          code,
          payment_received: paid,
          amount: o.total_amount,
        });
        done();
      } else {
        await operator.verify(o.id, code);
        verify(true);
      }
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <form className="formstack" onSubmit={act}>
      <DocName order={o} />
      <Field
        label="Student pickup code"
        autoComplete="off"
        inputMode="numeric"
        pattern="[0-9]{8}"
        required
        maxLength={8}
        value={code}
        onChange={(e) => {
          set(e.target.value);
          verify(false);
        }}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={paid}
          onChange={(e) => receive(e.target.checked)}
        />
        Payment of {money(o.total_amount)} received
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {verified && (
        <p role="status" className="notice">
          Pickup code verified. Confirm when handing over the document.
        </p>
      )}
      <Button type="submit" disabled={busy || (verified && !paid)}>
        {busy ? "Checking…" : verified ? "Confirm handover" : "Verify pickup"}
      </Button>
    </form>
  );
}
export default function Pickup() {
  const state = useResource("/operator/pickups", true),
    [selected, set] = useState(null),
    { notify } = useOutletContext(),
    o = state.data?.find((item) => item.id === selected);
  if (!state.data) return <Feedback state={state} />;
  return (
    <div className="pickupgrid">
      <section className="panel">
        <div className="row spread">
          <h2>Ready for pickup</h2>
          <small>{state.data.length} orders waiting</small>
        </div>
        {state.data.map((item) => (
          <article className="listrow wrap" key={item.id}>
            <DocName
              order={item}
              sub={
                item.student_name +
                " · " +
                item.order_number +
                " · " +
                item.printed_pages +
                " pages"
              }
            />
            <strong>{money(item.total_amount)}</strong>
            <Button kind="plain" onClick={() => set(item.id)}>
              Verify →
            </Button>
          </article>
        ))}
        {!state.data.length && (
          <Empty>No orders are waiting for collection.</Empty>
        )}
      </section>
      <section className="panel">
        <h2>Verification</h2>
        {o ? (
          <Verify
            key={o.id}
            o={o}
            done={() => {
              set(null);
              state.reload();
              notify("Payment recorded and handover confirmed.");
            }}
          />
        ) : (
          <div className="verification">
            <ShieldCheck />
            <p>Select an order to verify pickup and confirm payment.</p>
          </div>
        )}
      </section>
    </div>
  );
}
