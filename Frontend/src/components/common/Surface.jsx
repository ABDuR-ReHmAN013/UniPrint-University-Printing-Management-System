import { useLayoutEffect, useRef } from "react";

// Desktop header panels stay anchored in normal layout. On phones the same
// dialog moves to the top layer so focus and gestures stay inside the sheet.
export default function Surface({ children, close, anchor = false, sheet = false, ...props }) {
  const panel = useRef(null);
  const dismiss = useRef(close);
  const start = useRef(null);
  useLayoutEffect(() => { dismiss.current = close; });
  useLayoutEffect(() => {
    const el = panel.current;
    const prior = document.activeElement;
    const mobile = matchMedia("(max-width: 767px)");
    const floating = anchor && !mobile.matches;
    if (floating) el.show();
    else el.showModal();
    el.querySelector("[data-initial]")?.focus({ preventScroll: true });
    const hide = () => dismiss.current();
    const outside = (e) => {
      if (!el.contains(e.target) && !prior?.contains(e.target)) hide();
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        hide();
      }
    };
    if (floating) {
      document.addEventListener("pointerdown", outside);
      document.addEventListener("keydown", escape);
      document.addEventListener("focusin", outside);
    }
    if (anchor) mobile.addEventListener("change", hide);
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport || floating) return;
      el.style.setProperty("--visible-height", viewport.height + "px");
      el.style.setProperty("--keyboard", Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + "px");
    }
    fit();
    viewport?.addEventListener("resize", fit);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      mobile.removeEventListener("change", hide);
      viewport?.removeEventListener("resize", fit);
      el.close();
      if (!document.querySelector("dialog[open]")) prior?.focus({ preventScroll: true });
    };
  }, [anchor]);

  function requestClose(event) {
    const el = event.currentTarget.closest("dialog");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return close();
    if (el.classList.contains("leaving")) return;
    el.classList.add("leaving");
    Promise.allSettled(el.getAnimations().map((a) => a.finished)).then(() => {
      el.classList.remove("leaving");
      if (el.open) close();
    });
  }

  return (
    <dialog ref={panel} {...props}
      onCancel={(event) => { event.preventDefault(); requestClose(event); }}
      onPointerDown={(event) => {
        const el = event.currentTarget;
        if (event.target !== el) return;
        const rect = el.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) requestClose(event);
      }}>
      {sheet && <div className="sheet-grip" aria-hidden="true"
        onPointerDown={(e) => { start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerUp={(e) => { if (start.current !== null && e.clientY - start.current > 60) requestClose(e); start.current = null; }}
        onPointerCancel={() => { start.current = null; }} />}
      {typeof children === "function" ? children(requestClose) : children}
    </dialog>
  );
}
