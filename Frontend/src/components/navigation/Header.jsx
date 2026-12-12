import { useState } from "react";
import { Bell, Sun, Moon, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../common/Logo";
import NotificationPanel from "./NotificationPanel";
import ProfileDropdown, { Avatar } from "./ProfileDropdown";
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

export default function Header({ user, open, feed }) {
  const { dark, toggle } = useTheme();
  const [panel, set] = useState("");
  const close = () => set("");
  const unread = feed.data?.unread;
  function trigger(name) {
    return {
      "aria-expanded": panel === name,
      "aria-haspopup": "dialog",
      onClick: (event) => {
        event.currentTarget.focus();
        set(panel === name ? "" : name);
      },
    };
  }
  return (
    <header className="pagehead">
      <div className="workspace-brand">
        <Link aria-label="UniPrint dashboard" to={"/" + user.role + "/dashboard"}><Logo /></Link>
      </div>
      <div className="row tools">
        <div className="panel-anchor">
          <button className="icon" aria-label="Notifications" title="Notifications" {...trigger("inbox")}>
            <span className="notification-bell">
              <Bell size={19} />
              {!!unread && <span key={feed.data.latest} className="unread-dot" role="status" aria-label={unread + " unread notifications"} />}
            </span>
          </button>
          {panel === "inbox" && <NotificationPanel feed={feed} role={user.role} open={open} close={close} />}
        </div>
        <button className="icon appearance-toggle" aria-label="Toggle appearance" title="Toggle appearance" onClick={toggle}>
          {dark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <div className="panel-anchor">
          <button className="account-trigger" aria-label={"Account menu for " + user.full_name} {...trigger("profile")}>
            <Avatar user={user} /><span>{user.full_name}</span><ChevronDown size={14} />
          </button>
          {panel === "profile" && <ProfileDropdown user={user} open={open} close={close} />}
        </div>
      </div>
    </header>
  );
}
