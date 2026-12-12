import "./OrderSummary.css";
import { DocName, Facts } from "../common/UI";
import { date, money, pdfMetadata } from "../../utils/format";

export default function OrderSummary({ quote, order }) {
  const doc = order ?? quote.document;
  const prefs = order ?? quote.preferences;
  const { printed_pages: pages, sheets, total_amount: total, unit, bindingTotal } = order ?? quote;
  const copies = prefs.copies === 1 ? "1 copy" : prefs.copies + " copies";
  const range = prefs.page_range === "All" ? "All pages" : prefs.page_range;
  return (
    <>
      {order ? (
        <div>
          <strong>{order.student_name}</strong>
          <small>{new Date(order.created_at).toLocaleString()}</small>
        </div>
      ) : <h2>Order summary</h2>}
      <DocName order={doc} sub={pdfMetadata(doc)} />
      <div className="review-columns">
        <section>
          <h3>Printing preferences</h3>
          <Facts values={{
            "Printing mode": prefs.printing_mode,
            Paper: [prefs.paper_size, prefs.orientation, prefs.paper_sides].join(" · "),
            Pages: range + " · " + copies,
            ...(prefs.paper_sides === "Double-sided" && { "Physical sheets": sheets }),
            ...(prefs.binding !== "None" && { Binding: prefs.binding }),
          }} />
        </section>
        <section>
          <h3>Pickup &amp; payment</h3>
          <Facts values={{
            "Pickup location": prefs.pickup_location,
            "Payment method": order ? "Pay on collection" : quote.payment_method,
            ...(order && { Payment: order.paid_at ? money(order.paid_amount) + " received " + date(order.paid_at) : "Unpaid" }),
          }} />
        </section>
      </div>
      {prefs.special_instructions?.trim() && (
        <section>
          <h3>Special instructions</h3>
          <p className="review-note">{prefs.special_instructions}</p>
        </section>
      )}
      <section>
        <h3>{order ? "Order total" : "Cost breakdown"}</h3>
        <Facts values={order ? { "Printed pages": pages } : {
          [pages + (pages === 1 ? " printed page" : " printed pages") + " × " + money(unit / 100)]:
            money(pages * unit / 100),
          ...(bindingTotal > 0 && { "Binding charges": money(bindingTotal / 100) }),
        }} />
        <div className="review-total">
          <strong>Total amount</strong>
          <b>{money(total)}</b>
        </div>
      </section>
    </>
  );
}
