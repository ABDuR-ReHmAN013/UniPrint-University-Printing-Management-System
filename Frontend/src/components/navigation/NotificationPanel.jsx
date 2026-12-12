import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, X } from "lucide-react";
import Surface from "../common/Surface";
import { describe, timeAgo } from "../../utils/notifications";

export default function NotificationPanel({ feed, role, open, close }) {
  const [unreadOnly, filter] = useState(false);
  const navigate = useNavigate();
  const { data, mark, busy, error } = feed;
  const items = data?.items.filter((item) => !unreadOnly || !item.read_at);
  async function follow(item, event) {
    if (!await mark(item)) return;
    close();
    if (event.path) navigate(event.path);
    else open(event.panel);
  }
  return (
    <Surface anchor sheet className="flyout inbox sheet" aria-label="Notifications" close={close}>
      {(hide) => <>
        <div className="inbox-head">
          <h2>Notifications</h2>
          {!!data?.unread && <b>{data.unread}</b>}
          <button className="icon" aria-label="Close notifications" onClick={hide}><X size={18} /></button>
        </div>
        <div className="inbox-filters">
          <div>
            {["All", "Unread"].map((label, i) =>
              <button key={label} aria-pressed={unreadOnly === !!i} onClick={() => filter(!!i)}>{label}</button>)}
          </div>
          {!!data?.unread && <button className="textlink" disabled={busy} onClick={() => mark()}>
            <CheckCheck size={15} />Mark all as read
          </button>}
        </div>
        {error && <p role="alert" className="error">{error} <button className="textlink" onClick={feed.reload}>Retry</button></p>}
        <div className="inbox-list" aria-busy={busy}>
          {feed.loading && <p role="status">Loading notifications...</p>}
          {items?.length === 0 && !error && <div className="caught-up">
            <Bell size={28} /><h3>You're all caught up!</h3><p>New notifications will appear here.</p>
          </div>}
          {items?.map((item) => {
            const event = describe(item, role);
            const Icon = event.icon;
            return (
              <button key={item.id} className={"event-row" + (item.read_at ? "" : " unread")}
                disabled={busy} onClick={() => follow(item, event)}>
                <span className={"event-icon " + event.tone}><Icon size={17} /></span>
                <span><strong>{event.title}</strong><span>{event.message}</span>
                  <time dateTime={item.created_at} title={new Date(item.created_at).toLocaleString()}>{timeAgo(item.created_at)}</time>
                </span>
                {!item.read_at && <span className="event-dot" aria-label="Unread" />}
              </button>
            );
          })}
        </div>
      </>}
    </Surface>
  );
}
