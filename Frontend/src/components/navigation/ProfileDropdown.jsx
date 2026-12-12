import { ChevronDown } from "lucide-react";
export default function ProfileDropdown({ user, open }) {
  const initials = user.full_name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <details className="profile">
      <summary aria-label={"Account menu for " + user.full_name}>
        <b>{initials}</b>
        <span>{user.full_name}</span>
        <ChevronDown size={14} />
      </summary>
      <div>
        {["Profile settings", "Change password", "Logout"].map((label) => (
          <button
            key={label}
            onClick={(e) => {
              e.currentTarget.closest("details").open = false;
              open(label);
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
