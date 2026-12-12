import { useEffect, useRef, useState } from "react";
import { FilePlus2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useResource } from "./useResource";
import { api } from "../services/api";
import { describe } from "../utils/notifications";

export function useNotifications(user, notify, open, ready) {
  const navigate = useNavigate();
  const feed = useResource("/notifications?center=1", 20000);
  const { data } = feed;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const previous = useRef(null);
  const key = "uniprint:last-alert:" + user.id;

  useEffect(() => {
    if (!data || !ready) return;
    // Collecting an order can remove the highest visible ID. Never replay older alerts.
    if (previous.current !== null && BigInt(data.latest) <= BigInt(previous.current)) return;
    const first = previous.current === null;
    let last = previous.current;
    if (first && user.role === "operator") {
      try { last = sessionStorage.getItem(key); } catch { /* Storage is optional. */ }
    }
    previous.current = data.latest;
    const newWaiting = data.waiting && BigInt(data.latestWaiting) > BigInt(last || 0);
    if (user.role === "operator" && newWaiting) {
      try { sessionStorage.setItem(key, data.latestWaiting); } catch { /* Storage is optional. */ }
    }
    if (first) {
      if (user.role === "operator" && newWaiting) {
        const count = data.waiting;
        notify({
          icon: FilePlus2, tone: "blue", label: "View queue",
          title: "New orders waiting",
          message: count + (count === 1 ? " print order needs" : " print orders need") + " your review.",
          action: () => navigate("/operator/queue"),
        });
      }
      return;
    }
    const fresh = data.items.filter((n) => !n.read_at && BigInt(n.id) > BigInt(last));
    for (const item of fresh.reverse()) {
      const event = describe(item, user.role);
      notify({ ...event, id: "event-" + item.id,
        action: () => event.path ? navigate(event.path) : open(event.panel) });
    }
  }, [data, key, navigate, notify, open, ready, user.role]);

  async function mark(item) {
    if (busy) return false;
    if (item?.read_at) return true;
    setBusy(true);
    setError("");
    try {
      if (item) await api.patch("/notifications/" + item.id + "/read");
      else await api.patch("/notifications/read-all", { through: data.latest });
      feed.reload();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { ...feed, busy, error: error || feed.error, mark };
}
