import { Bell, Sun, Moon } from "lucide-react";
import ProfileDropdown from "./ProfileDropdown";
import { useTheme } from "../../context/theme";
export default function Header({ user, page, open }) {
  const { dark, toggle } = useTheme();
  return (
    <header className="pagehead">
      <div>
        <h1>
          {page[0] === "dashboard"
            ? "Welcome back, " + user.full_name.split(" ")[0] + "!"
            : page[1]}
        </h1>
        <p>{page[2]}</p>
      </div>
      <div className="row tools">
        <button
          className="icon"
          aria-label="Notifications"
          title="Notifications"
          onClick={() => open("Notifications")}
        >
          <Bell size={17} /> Notifications
        </button>
        <button
          className="icon"
          aria-label="Toggle appearance"
          title="Toggle appearance"
          onClick={toggle}
        >
          {dark ? <Sun size={17} /> : <Moon size={17} />} {dark ? "Light mode" : "Dark mode"}
        </button>
        <ProfileDropdown user={user} open={open} />
      </div>
    </header>
  );
}
