import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Bell, CircleHelp, KeyRound, LogOut, Menu, Moon, Sun, UserRound, X } from "lucide-react";
import Logo from "../common/Logo";
import { useTheme } from "../../context/theme";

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

const accountActions = [
  ["Profile settings", UserRound],
  ["Change password", KeyRound],
  ["Notifications", Bell],
  ["Logout", LogOut],
];

export function MobileMenu({ open }) {
  const drawer = useRef(null);
  const { dark, toggle } = useTheme();
  const close = () => drawer.current.close();
  function show(event) {
    event.currentTarget.focus();
    drawer.current.showModal();
  }

  function trapFocus(event) {
    if (event.key !== "Tab") return;
    const controls = event.currentTarget.querySelectorAll("button, a[href]");
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first.focus();
    }
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const panel = drawer.current;
    function onResize() {
      if (desktop.matches) panel.close();
    }
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);
  return (
    <>
      <button className="icon menu-toggle" aria-label="Open navigation"
        aria-haspopup="dialog" onClick={show}>
        <Menu size={20} />
      </button>
      <dialog ref={drawer} className="portal-drawer" aria-label="Portal navigation"
        onKeyDown={trapFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}>
        <div className="drawer-body">
          <div className="row spread">
            <Logo />
            <button className="icon" aria-label="Close navigation" onClick={close}><X /></button>
          </div>
          {accountActions.map(([label, Icon]) => (
            <button key={label} onClick={() => { close(); open(label); }}>
              <Icon size={19} aria-hidden="true" />{label}
            </button>
          ))}
          <button className="appearance" onClick={toggle}>
            {dark ? <Sun size={21} /> : <Moon size={21} />}
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </dialog>
    </>
  );
}

export default function Sidebar(props) {
  return (
    <aside className="rail">
      <Navigation {...props} />
    </aside>
  );
}
