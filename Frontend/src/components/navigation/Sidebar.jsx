import { Link, NavLink } from "react-router-dom";
import Logo from "../common/Logo";
import { CircleHelp } from "lucide-react";
export default function Sidebar({ base, nav, open }) {
  return (
    <aside className="rail">
      <Link
        className="brandmark"
        aria-label="UniPrint dashboard"
        to={base + "dashboard"}
      >
        <Logo />
      </Link>
      <nav aria-label="Primary navigation">
        {nav.map(([p, name, , Icon]) => (
          <NavLink key={p} title={name} aria-label={name} to={base + p}>
            <span className="rail-icon"><Icon size={21} aria-hidden="true" /></span>
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>
      <button
        className="railhelp"
        title="Help & support"
        aria-label="Help & support"
        onClick={() => open("Help & support")}
      >
        <span className="rail-icon"><CircleHelp size={20} aria-hidden="true" /></span>
        <span>Help &amp; support</span>
      </button>
    </aside>
  );
}
