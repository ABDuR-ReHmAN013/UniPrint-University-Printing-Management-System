import { DocName, Status } from "../common/UI";
import { money } from "../../utils/format";
export default function OrderCard({ order: o, highlight }) {
  return (
    <article
      className={"panel tracking" + (o.id === highlight ? " highlighted" : "")}
    >
      <div className="row spread">
        <DocName order={o} sub="" />
        <Status value={o.status} />
      </div>
      <div className="row spread">
        <div>
          <small>Total price</small>
          <strong>{money(o.total_amount)}</strong>
        </div>
        <div className="right">
          <small>Pickup code</small>
          {o.pickup_code ? (
            <b className="code">{o.pickup_code}</b>
          ) : (
            <span>Not available yet</span>
          )}
        </div>
      </div>
    </article>
  );
}
