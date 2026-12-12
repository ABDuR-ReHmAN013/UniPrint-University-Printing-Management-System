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
          <svg viewBox="0 0 120 112" width="112" aria-hidden="true">
            <rect
              x="34"
              y="6"
              width="52"
              height="38"
              rx="4"
              fill="white"
              stroke="currentColor"
              strokeWidth="3"
            />
            <rect
              x="11"
              y="31"
              width="98"
              height="51"
              rx="12"
              fill="currentColor"
            />
            <circle cx="92" cy="43" r="3" fill="white" />
            <rect x="30" y="62" width="60" height="9" rx="4" fill="#142630" />
            <g className="paper">
              <path
                d="M35 66H85L81 99H31Z"
                fill="white"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                d="M43 78H72M42 85H64"
                stroke="currentColor"
                strokeWidth="2"
              />
            </g>
          </svg>
          <span>Loading…</span>
        </div>
      )}
    </>
  );
}
