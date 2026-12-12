import { Link, NavLink } from "react-router-dom";
import { Printer, CircleHelp } from "lucide-react";
export default function Sidebar({ base, nav, open }) {
  return (
    <aside className="rail">
      <Link
        className="brandmark"
        aria-label="UniPrint dashboard"
        to={base + "dashboard"}
      >
        <Printer /> <span>UniPrint</span>
      </Link>
      <nav aria-label="Primary navigation">
        {nav.map(([p, name, , Icon]) => (
          <NavLink key={p} title={name} aria-label={name} to={base + p}>
            <Icon size={21} /> <span>{name}</span>
          </NavLink>
        ))}
      </nav>
      <button
        className="railhelp"
        title="Help & support"
        aria-label="Help & support"
        onClick={() => open("Help & support")}
      >
        <CircleHelp size={20} /> <span>Help &amp; support</span>
      </button>
    </aside>
  );
}
