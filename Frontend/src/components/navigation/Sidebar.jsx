import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { CircleHelp } from "lucide-react";

function Navigation({ base, nav, open }) {
  return (
    <>
      <nav aria-label="Primary navigation">
        {nav.map(({ path, title, icon: Icon }) => (
          <NavLink key={path} to={base + path}>
            <span className="rail-icon">
              <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span>{title}</span>
          </NavLink>
        ))}
      </nav>
      <button
        className="railhelp"
        onClick={() => open("Help & support")}
      >
        <span className="rail-icon"><CircleHelp size={16} strokeWidth={1.75} /></span>
        Help &amp; support
      </button>
    </>
  );
}

export function BottomNav({ open, nav, base }) {
  const [home, primary, secondary, history] = nav;
  const destinations = [home, secondary, primary, history];
  const bar = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => {
    if (bar.current.offsetHeight) window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      bar.current.classList.toggle("keyboard-open", viewport.height < window.innerHeight * 0.8);
    };
    update();
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);

  return (
    <nav ref={bar} className="bottom-nav" aria-label="Portal navigation">
      {destinations.map(({ path, mobileLabel, icon, mobileIcon: Icon = icon }, index) => (
        <NavLink key={path} to={base + path}>
          {index === 2 ? (
            <span className="print-disc"><Icon size={24} aria-hidden="true" /></span>
          ) : <Icon size={20} aria-hidden="true" />}
          {mobileLabel}
        </NavLink>
      ))}
      <button aria-haspopup="dialog" onClick={() => open("Help & support")}>
        <CircleHelp size={20} aria-hidden="true" />Help
      </button>
    </nav>
  );
}

export default function Sidebar(props) {
  return (
    <aside className="rail">
      <Navigation {...props} />
    </aside>
  );
}
