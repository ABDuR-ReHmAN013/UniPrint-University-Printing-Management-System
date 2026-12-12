import { Bell, Sun, Moon } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../common/Logo";
import { MobileMenu } from "./Sidebar";
import ProfileDropdown from "./ProfileDropdown";
import { useTheme } from "../../context/theme";
export function PageHeading({ user, page }) {
  return (
    <div className="page-intro">
      <h1>
        {page.path === "dashboard"
          ? "Welcome back, " + user.full_name.split(" ")[0] + "!"
          : page.title}
      </h1>
      <p>{page.description}</p>
    </div>
  );
}

export default function Header({ user, open, unread }) {
  const { dark, toggle } = useTheme();
  return (
    <header className="pagehead">
      <div className="workspace-brand">
        <MobileMenu open={open} />
        <Link aria-label="UniPrint dashboard" to={"/" + user.role + "/dashboard"}><Logo /></Link>
      </div>
      <div className="row tools">
        <button
          className="icon"
          aria-label="Notifications"
          title="Notifications"
          onClick={() => open("Notifications")}
        >
          <span className="notification-bell">
            <Bell size={19} />
            {unread && <span className="unread-dot" role="status" aria-label="Unread notifications" />}
          </span>
          <span className="tool-label">Notifications</span>
        </button>
        <button
          className="icon appearance-toggle"
          aria-label="Toggle appearance"
          title="Toggle appearance"
          onClick={toggle}
        >
          {dark ? <Sun size={17} /> : <Moon size={17} />} <span className="tool-label">{dark ? "Light mode" : "Dark mode"}</span>
        </button>
        <ProfileDropdown user={user} open={open} />
      </div>
    </header>
  );
}
