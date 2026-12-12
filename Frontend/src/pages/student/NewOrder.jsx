import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { UploadCloud, Check, FileText, ArrowRight, Trash2 } from "lucide-react";
import { orders } from "../../services/orderService";
import { useResource } from "../../hooks/useResource";
import {
  Button,
  Field,
  Feedback,
  Facts,
  Status,
} from "../../components/common/UI";
import { money, pdfMetadata } from "../../utils/format";
import OrderSummary from "../../components/orders/OrderSummary";

function Segment({ label, options, value, change }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="segments">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => change(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export default function NewOrder() {
  const pricing = useResource("/pricing"),
    input = useRef(),
    key = useRef(crypto.randomUUID()),
    [doc, setDoc] = useState(null),
    [prefs, set] = useState({
      copies: 1,
      paper_size: "A4",
      printing_mode: "Black & white",
      paper_sides: "Single-sided",
      orientation: "Portrait",
      page_range: "All",
      binding: "None",
      special_instructions: "",
    }),
    [custom, range] = useState(false),
    [drag, hover] = useState(false),
    [quote, review] = useState(null),
    [placed, success] = useState(null),
    [busy, wait] = useState(""),
    [err, fail] = useState("");
  const lock = useRef(false);
  const step = useRef(null);
  useLayoutEffect(() => {
    step.current?.focus();
  }, [quote, placed]);
  function update(k, v) {
    set((p) => ({ ...p, [k]: v }));
  }
  const p = {
    ...prefs,
    pickup_location: prefs.pickup_location || pricing.data?.locations[0],
    document_id: doc?.id,
    request_id: key.current,
  };
  async function run(label, fn) {
    if (lock.current) return;
    lock.current = true;
    wait(label);
    fail("");
    try {
      await fn();
    } catch (e) {
      if (e.status === 409) pricing.reload();
      fail(e.message);
    } finally {
      lock.current = false;
      wait("");
    }
  }
  function upload(file) {
    if (!file) return;
    run("Uploading PDF…", async () => {
      if (file.size > 20971520 || !file.name.toLowerCase().endsWith(".pdf"))
        throw Error("Choose a PDF of 20 MB or less.");
      setDoc(await orders.upload(file));
    });
  }
  if (placed)
    return (
      <section className="confirmation" ref={step} tabIndex={-1}>
        <header>
          <span>
            <Check />
          </span>
          <h2>Order placed successfully!</h2>
          <p>Your document has been submitted for printing.</p>
        </header>
        <div>
          <Facts
            values={{
              "Order ID": placed.order_number,
              Document: doc.original_name,
              "Total cost": money(placed.total_amount),
              Status: <Status value={placed.status} />,
            }}
          />
          <Link
            className="btn primary"
            to="/student/orders/track"
            state={{ highlight: placed.id }}
          >
            Track order <ArrowRight size={16} />
          </Link>
          <Link className="btn plain" to="/student/dashboard">
            Back to dashboard
          </Link>
        </div>
      </section>
    );
  if (!pricing.data) return <Feedback state={pricing} />;
  if (quote)
    return (
      <section ref={step} tabIndex={-1} className="panel review" aria-busy={!!busy}>
        <OrderSummary quote={quote} />
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        <div className="actions">
          <Button kind="plain" disabled={!!busy} onClick={() => { fail(""); review(null); }}>
            Edit order
          </Button>
          <Button
            disabled={!!busy}
            onClick={() =>
              run("Confirming…", async () =>
                success(
                  await orders.confirm({
                    ...quote.preferences,
                    reviewed_amount: quote.total_amount,
                  }),
                ),
              )
            }
          >
            {busy || "Confirm order"}
          </Button>
        </div>
      </section>
    );
  const select = (label, k, options) => (
    <Field label={label}>
      <select value={p[k]} onChange={(e) => update(k, e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </Field>
  );
  const segment = (label, k, options) => (
    <Segment
      label={label}
      options={options}
      value={p[k]}
      change={(v) => update(k, v)}
    />
  );
  return (
    <form
      className="stack order-form"
      onSubmit={(e) => {
        e.preventDefault();
        run("Calculating…", async () => {
          if (!doc) throw Error("Upload a PDF before reviewing your order.");
          const result = await orders.quote(p);
          const rate = pricing.data.rates.find((item) =>
            item.printing_mode === p.printing_mode && item.paper_size === p.paper_size);
          const binding = pricing.data.bindings.find((item) => item.binding === p.binding);
          const unit = Math.round(Number(rate?.price_per_page) * 100);
          const bindingTotal = Math.round(Number(binding?.amount) * 100) * p.copies;
          if (unit * result.printed_pages + bindingTotal !== Math.round(Number(result.total_amount) * 100)) {
            pricing.reload();
            throw Error("Prices changed. Check your preferences and review again.");
          }
          review({ ...result, unit, bindingTotal, preferences: p });
        });
      }}
    >
      <section className="panel">
        <h2>Upload document</h2>
        <div
          className={"dropzone" + (drag ? " over" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            hover(true);
          }}
          onDragLeave={() => hover(false)}
          onDrop={(e) => {
            e.preventDefault();
            hover(false);
            upload(e.dataTransfer.files[0]);
          }}
        >
          {doc ? <FileText size={30} /> : <UploadCloud size={32} />}
          <strong>
            {busy.startsWith("Uploading")
              ? busy
              : doc
                ? doc.original_name
                : "Drag and drop your document"}
          </strong>
          <small>
            {doc
              ? pdfMetadata(doc)
              : "PDF format · Maximum 20 MB"}
          </small>
          <div className="row wrap">
            <Button disabled={!!busy} onClick={() => input.current.click()}>
              {doc ? "Replace file" : "Browse files"}
            </Button>
            {doc && (
              <Button
                kind="plain"
                disabled={!!busy}
                onClick={() => setDoc(null)}
              >
                <Trash2 size={15} />
                Remove
              </Button>
            )}
          </div>
          <input
            type="file"
            accept=".pdf,application/pdf"
            hidden
            ref={input}
            onChange={(e) => {
              upload(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </div>
      </section>
      <section className="panel">
        <h2>Printing preferences</h2>
        <fieldset className="prefgrid" disabled={!!busy}>
          <Field
            label="Number of copies"
            type="number"
            min="1"
            max="100"
            required
            value={p.copies || ""}
            onChange={(e) => update("copies", Number(e.target.value))}
          />
          {select("Paper size", "paper_size", [
            ...new Set(pricing.data.rates.map((r) => r.paper_size)),
          ])}
          {segment("Printing mode", "printing_mode", [
            "Black & white",
            "Colour",
          ])}
          {segment("Paper sides", "paper_sides", [
            "Single-sided",
            "Double-sided",
          ])}
          <div>
            <Segment
              label="Page range"
              options={["All pages", "Custom"]}
              value={custom ? "Custom" : "All pages"}
              change={(v) => {
                range(v === "Custom");
                update("page_range", v === "Custom" ? "" : "All");
              }}
            />
            {custom && (
              <Field
                label="Selected pages"
                required
                placeholder="1–3, 5"
                value={p.page_range}
                onChange={(e) => update("page_range", e.target.value)}
              />
            )}
          </div>
          {segment("Orientation", "orientation", ["Portrait", "Landscape"])}
          {select("Pickup location", "pickup_location", pricing.data.locations)}
          {select(
            "Binding",
            "binding",
            pricing.data.bindings.map((b) => b.binding),
          )}
        </fieldset>
        <Field label="Special instructions (optional)">
          <textarea
            disabled={!!busy}
            rows="2"
            maxLength="1000"
            value={p.special_instructions}
            onChange={(e) => update("special_instructions", e.target.value)}
            placeholder="Add any additional printing instructions"
          />
        </Field>
      </section>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      <div className="actions">
        <Button type="submit" disabled={!!busy}>
          {busy || "Review order"} <ArrowRight size={16} />
        </Button>
      </div>
    </form>
  );
}
