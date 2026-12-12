import { useState } from "react";
import { api } from "../../services/api";
import { useResource } from "../../hooks/useResource";
import { Button, Feedback, Field } from "./UI";

function SupportInbox({ mine }) {
  const state = useResource(mine ? "/support/mine" : "/support", true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  async function resolve(id, reply) {
    if (sending) return;
    setSending(true);
    setError("");
    try {
      if (reply !== undefined) await api.patch("/support/" + id + "/reply", { reply });
      else await api.patch("/support/" + id + "/resolve");
      state.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="support-inbox">
      <Feedback state={state} />
      {error && <p role="alert" className="error">{error}</p>}
      {state.data?.length === 0 && <p>{mine ? "You have no queries yet." : "No open queries."}</p>}
      {state.data?.map((ticket) => (
        <details key={ticket.id}>
          <summary>#{ticket.id} · {ticket.subject}</summary>
          {mine ? (
            <small>{ticket.reply ? "Replied" : "Waiting for a reply"}</small>
          ) : <small>{new Date(ticket.created_at).toLocaleString()}</small>}
          <p>{ticket.message}</p>
          {mine ? (
            ticket.reply && <p className="notice"><strong>Print centre</strong><br />{ticket.reply}</p>
          ) : ticket.can_reply ? (
            <form className="formstack" onSubmit={(event) => {
              event.preventDefault();
              resolve(ticket.id, new FormData(event.currentTarget).get("reply"));
            }}>
              <Field label="Reply">
                <textarea name="reply" required maxLength={2000} rows={3} />
              </Field>
              <Button type="submit" disabled={sending}>Send reply and resolve</Button>
            </form>
          ) : (
          <div className="row spread wrap">
            <a href={"mailto:" + encodeURIComponent(ticket.email).replace("%40", "@") +
              "?subject=" + encodeURIComponent("UniPrint #" + ticket.id)}>
              Reply to {ticket.email}
            </a>
            <Button kind="plain" onClick={() => resolve(ticket.id)}>Mark resolved</Button>
          </div>
          )}
        </details>
      ))}
    </section>
  );
}

export default function Support({ user, initialTab }) {
  const operator = user?.role === "operator";
  const [tab, setTab] = useState(initialTab ?? (operator ? "open" : "new"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const query = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      setTicket(await api.post(user ? "/support/mine" : "/support", query));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {user && (
        <div className="tabs">
          {operator && <button aria-pressed={tab === "open"} onClick={() => setTab("open")}>Open queries</button>}
          <button aria-pressed={tab === "new"} onClick={() => setTab("new")}>Submit a query</button>
          <button aria-pressed={tab === "mine"} onClick={() => setTab("mine")}>My queries</button>
        </div>
      )}
      {tab !== "new" && <SupportInbox key={tab} mine={tab === "mine"} />}
      <div hidden={tab !== "new"}>
        {ticket ? (
          <p className="notice" role="status">The print centre received your query. Your reference is #{ticket.id}. {user && "Check My queries for a reply."}</p>
        ) : (
          <form className="formstack" onSubmit={submit}>
            <p>Send a question to the print centre. Include your order number if relevant. Keep passwords and pickup codes private.</p>
            <Field label="Reply email" name="email" type="email" defaultValue={user?.email} readOnly={!!user}
              autoComplete="email" required maxLength={254} />
            <Field label="Subject" name="subject" required maxLength={120} />
            <Field label="Message">
              <textarea name="message" required maxLength={2000} rows={5} />
            </Field>
            {error && <p role="alert" className="error">{error}</p>}
            <Button type="submit" disabled={busy}>{busy ? "Sending..." : "Submit query"}</Button>
          </form>
        )}
      </div>
    </>
  );
}
