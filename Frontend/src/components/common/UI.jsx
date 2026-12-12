import Surface from "./Surface";
import { useState, useId } from "react";
import {
  Plus,
  Eye,
  EyeOff,
  X,
  Files,
  Clock,
  PackageCheck,
  CircleCheck,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";

export function NewOrderLink() {
  return (
    <Link className="btn primary new-order" to="/student/orders/new">
      <Plus size={18} aria-hidden="true" /> New print order
    </Link>
  );
}

export const Button = ({ children, kind = "primary", ...props }) => (
  <button type="button" className={"btn " + kind} {...props}>
    {children}
  </button>
);
export function Field({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
export function Password({ label = "Password", icon: Icon, ...props }) {
  const [visible, set] = useState(false),
    id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password">
        {Icon && <Icon size={17} aria-hidden="true" />}
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          {...props}
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => set(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}
export function Modal({ title, close, children, variant = "", icon: Icon, sheet = false }) {
  const heading = useId();
  return (
    <Surface className={["modal", variant, sheet && "sheet"].filter(Boolean).join(" ")}
      close={close} sheet={sheet} aria-labelledby={heading}>
      {(requestClose) => (
        <>
          <div className="row spread dialog-heading">
            {Icon && <span className="dialog-symbol"><Icon size={22} /></span>}
            <h2 id={heading}>{title}</h2>
            <button type="button" className="icon" onClick={requestClose} aria-label="Close dialog">
              <X size={19} />
            </button>
          </div>
          {typeof children === "function" ? children(requestClose) : children}
        </>
      )}
    </Surface>
  );
}
export const Status = ({ value }) => (
  <span className={"badge " + value.toLowerCase().replaceAll(" ", "-")}>
    {value}
  </span>
);
export function Stats({ values }) {
  const icons = [Files, Clock, PackageCheck, CircleCheck];
  return (
    <section className="stats">
      {Object.entries(values).map(([label, value], i) => {
        const Icon = icons[i];
        return (
          <article key={label}>
            <Icon size={20} />
            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        );
      })}
    </section>
  );
}
export function Feedback({ state, retry = state.reload }) {
  return state.loading ? (
    <p role="status" className="quiet">
      Loading…
    </p>
  ) : state.error ? (
    <div role="alert" className="error">
      {state.error}{" "}
      {retry && (
        <Button kind="plain" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  ) : null;
}
export const Empty = ({ children }) => (
  <p className="empty">
    <FileText size={24} />
    {children}
  </p>
);
export const DocName = ({ order, sub = order.order_number }) => (
  <div className="docname">
    <span className="docicon">
      <FileText size={18} />
    </span>
    <div>
      <strong>{order.original_name}</strong>
      <small>{sub}</small>
    </div>
  </div>
);
export function Facts({ values }) {
  return (
    <dl className="facts">
      {Object.entries(values).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Table({ columns, children }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
