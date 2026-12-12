import { useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
export default function PrinterLoader({ children }) {
  const { pathname } = useLocation(),
    previous = useRef(pathname),
    [active, set] = useState(false);
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    const from = previous.current;
    previous.current = pathname;
    const authPair = /^\/(student|operator)\/(login|register)$/;
    if (authPair.test(from) && authPair.test(pathname) && from.split("/")[1] === pathname.split("/")[1]) {
      set(false);
      return;
    }
    set(true);
    const timer = setTimeout(() => set(false), 1000);
    return () => clearTimeout(timer);
  }, [pathname]);
  return (
    <>
      <div inert={active || undefined}>{children}</div>
      {active && (
        <div
          role="status"
          className={
            "printer-loader " + (pathname.startsWith("/operator") ? "mint" : "")
          }
        >
          <svg viewBox="0 0 128 112" width="112" aria-hidden="true">
            <defs>
              <clipPath id="output-slot"><rect x="35" y="68" width="58" height="39" /></clipPath>
            </defs>
            <g fill="white" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
              <g className="printer-input">
                <path d="M42 42V8h36l9 9v25z" />
                <path d="M78 8v10h9" fill="none" />
              </g>
              <rect x="19" y="35" width="90" height="46" rx="10" fill="currentColor" />
              <path d="M37 42h54" stroke="white" opacity=".55" />
              <circle cx="96" cy="53" r="2" fill="white" stroke="none" />
              <path d="M34 67h60" stroke="white" strokeLinecap="round" />
              <g clipPath="url(#output-slot)">
                <g className="printer-output">
                  <path d="M42 66h44v28q0 6-5 9H37q5-4 5-10z" />
                  <path d="M50 77h26m-26 6h22m-22 6h13" strokeWidth="2" strokeLinecap="round" />
                </g>
              </g>
            </g>
          </svg>
          <span>Loading…</span>
        </div>
      )}
    </>
  );
}
