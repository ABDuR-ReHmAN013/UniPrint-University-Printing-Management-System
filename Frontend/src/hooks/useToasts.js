import { useCallback, useEffect, useRef, useState } from "react";

export function useToasts() {
  const [items, set] = useState([]);
  const seq = useRef(0);
  const [blocked, block] = useState(false);
  const active = items.length > 0;
  useEffect(() => {
    if (!active) return;
    function check() {
      block(document.hidden || !!document.querySelector("dialog:modal, .bottom-nav.keyboard-open"));
    }
    const observer = new MutationObserver(check);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "class"] });
    document.addEventListener("visibilitychange", check);
    check();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
    };
  }, [active]);
  const [limit, setLimit] = useState(() => innerWidth < 768 ? 1 : 3);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 767px)");
    const resize = () => setLimit(mobile.matches ? 1 : 3);
    mobile.addEventListener("change", resize);
    return () => mobile.removeEventListener("change", resize);
  }, []);
  const notify = useCallback((value) => {
    const item = { id: ++seq.current, ...(typeof value === "string" ? { title: value } : value) };
    set((old) => old.some((entry) => entry.id === item.id) ? old : [...old, item]);
  }, []);
  const dismiss = useCallback((id) => set((old) => old.filter((item) => item.id !== id)), []);
  return { items: blocked ? [] : items.slice(0, limit), notify, dismiss };
}
