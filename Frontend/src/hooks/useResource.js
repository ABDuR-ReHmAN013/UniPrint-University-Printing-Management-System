import { useEffect, useReducer, useState } from "react";
import { api } from "../services/api";
export function useResource(path, poll = false) {
  const [revision, reload] = useReducer((n) => n + 1, 0),
    [state, set] = useState({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function fetchData() {
      if (busy || controller.signal.aborted) return;
      busy = true;
      try {
        const data = await api.get(path, { signal: controller.signal });
        if (!controller.signal.aborted) set({ data, loading: false });
      } catch (e) {
        if (!controller.signal.aborted)
          set((old) => ({ ...(typeof poll === "number" ? old : {}), error: e.message, loading: false }));
      } finally {
        busy = false;
      }
    }
    function resume() {
      if (!document.hidden) fetchData();
    }
    fetchData();
    if (poll) {
      window.addEventListener("focus", resume);
      document.addEventListener("visibilitychange", resume);
    }
    const timer = poll
      ? setInterval(resume, typeof poll === "number" ? poll : 12000)
      : null;
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [path, poll, revision]);
  return { ...state, reload };
}
