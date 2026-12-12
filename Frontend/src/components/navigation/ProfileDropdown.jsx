import { ChevronRight, CircleHelp, LockKeyhole, LogOut, Moon, UserRound, X } from "lucide-react";
import Surface from "../common/Surface";
import { useTheme } from "../../context/theme";

export function Avatar({ user }) {
  const initials = user.full_name.trim().split(/\s+/).slice(0, 2).map((s) => s[0]).join("");
  return <b className="avatar" aria-hidden="true">{initials.toUpperCase()}</b>;
}

export function Identity({ user }) {
  return (
    <div className="identity">
      <Avatar user={user} />
      <div><strong>{user.full_name}</strong><small>{user.email}</small>
        <span className="role-tag">{user.role === "operator" ? "Operator" : "Student"}</span>
      </div>
    </div>
  );
}

export function Appearance() {
  const { dark, toggle } = useTheme();
  return (
    <button className="menu-action" role="switch" aria-checked={dark} onClick={toggle} type="button">
      <Moon size={18} />Dark mode<span className="theme-switch" />
    </button>
  );
}

export default function ProfileDropdown({ user, open, close }) {
  function arrows(event) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const buttons = [...event.currentTarget.querySelectorAll(".menu-action")];
    const index = buttons.indexOf(document.activeElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
      (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
  }
  function action(label, Icon, danger = false) {
    return (
      <button className={"menu-action" + (danger ? " logout-link" : "")}
        data-initial={label === "My profile" ? "" : undefined}
        onClick={() => { close(); open(label); }}>
        <Icon size={18} />{label}{!danger && <ChevronRight size={15} />}
      </button>
    );
  }
  return (
    <Surface anchor sheet className="flyout account-menu sheet" aria-label="Account menu" close={close} onKeyDown={arrows}>
      {(hide) => <>
        <button className="icon sheet-close" aria-label="Close account menu" onClick={hide}><X size={18} /></button>
        <Identity user={user} />
        {action("My profile", UserRound)}
        {action("Change password", LockKeyhole)}
        <Appearance />
        {action("Help & support", CircleHelp)}
        <div className="menu-divider" />
        {action("Log out", LogOut, true)}
      </>}
    </Surface>
  );
}
