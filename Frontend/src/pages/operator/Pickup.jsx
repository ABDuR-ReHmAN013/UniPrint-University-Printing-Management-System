import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import Details from "../../components/orders/Details";
import { useResource } from "../../hooks/useResource";
import { operator } from "../../services/operatorService";
import {
  DocName,
  Button,
  Empty,
  Field,
  Feedback,
  Modal,
} from "../../components/common/UI";
import { money } from "../../utils/format";
function Verify({ o, done, close }) {
  const [code, set] = useState(""),
    [paid, receive] = useState(false),
    [verified, verify] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  async function act(e) {
    e.preventDefault();
    if (busy || (verified && !paid)) return;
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
    <Modal title={"Verify " + o.order_number} close={() => { if (!busy) close(); }}>
      <form className="formstack" onSubmit={act}>
        <DocName order={o} sub={o.student_name} />
        <Field
          label="Student pickup code"
          disabled={busy}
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
            disabled={busy}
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
    </Modal>
  );
}
export default function Pickup() {
  const state = useResource("/operator/pickups", true),
    [id, details] = useState(null),
    [search, find] = useState(""),
    [selected, set] = useState(null),
    { notify, refreshNotifications } = useOutletContext(),
    o = state.data?.find((item) => item.id === selected);
  if (!state.data) return <Feedback state={state} />;
  const shown = state.data.filter((item) =>
    [item.student_name, item.original_name, item.order_number].join(" ").toLowerCase().includes(search.trim().toLowerCase())
  );
  return (
    <section className="panel pickups">
      <Field label="Search pickups" type="search" placeholder="Name, file or order ID"
        value={search} onChange={(e) => find(e.target.value)} />
      {shown.map((item) => (
        <article className="listrow wrap" key={item.id}>
          <DocName order={item} sub={[item.order_number, item.student_name, item.pickup_location].join(" / ")} />
          <strong>{money(item.total_amount)}</strong>
          <div className="row wrap">
            <Button kind="plain" onClick={() => details(item.id)}>View details</Button>
            <Button onClick={() => set(item.id)}>Verify</Button>
          </div>
        </article>
      ))}
      {!shown.length && <Empty>{search ? "No matching pickups." : "No orders are waiting for collection."}</Empty>}
      {id && <Details id={id} close={() => details(null)} />}
      {o && <Verify key={o.id} o={o} close={() => set(null)} done={() => {
        set(null);
        state.reload();
        refreshNotifications();
        notify("Payment recorded and handover confirmed.");
      }} />}
    </section>
  );
}
