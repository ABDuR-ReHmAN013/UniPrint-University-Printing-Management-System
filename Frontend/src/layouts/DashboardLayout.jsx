import Support from "../components/common/Support";
import Sidebar, { BottomNav } from "../components/navigation/Sidebar";
import Header, { PageHeading } from "../components/navigation/Header";
import Toast from "../components/common/Toast";
import { useTheme } from "../context/theme";
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FilePlus2,
  Plus,
  ScanLine,
  History,
  ListOrdered,
  PackageCheck,
} from "lucide-react";
import { useAuth } from "../context/session";
import { authService } from "../services/authService";
import { api } from "../services/api";
import { useResource } from "../hooks/useResource";
import {
  Modal,
  Field,
  Password,
  Button,
  Feedback,
  Empty,
} from "../components/common/UI";
const student = [
  {
    path: "dashboard", title: "Dashboard",
    description: "Here is an overview of your printing activity.",
    icon: LayoutDashboard, mobileLabel: "Home",
  },
  {
    path: "orders/new", title: "New print order",
    description: "Upload your document and choose your printing preferences.",
    icon: FilePlus2, mobileLabel: "Print", mobileIcon: Plus,
  },
  {
    path: "orders/track", title: "Track orders",
    description: "Check the current status of your active orders.",
    icon: ScanLine, mobileLabel: "Track",
  },
  {
    path: "orders/history", title: "Order history",
    description: "View and manage your previous printing orders.",
    icon: History, mobileLabel: "History",
  },
];
const operator = [
  {
    path: "dashboard", title: "Dashboard",
    description: "Here is an overview of your printing operations.",
    icon: LayoutDashboard, mobileLabel: "Home",
  },
  {
    path: "queue", title: "Print queue",
    description: "Manage incoming print requests and printing progress.",
    icon: ListOrdered, mobileLabel: "Queue",
  },
  {
    path: "pickup", title: "Ready for pickup",
    description: "Verify payments and complete document handovers.",
    icon: PackageCheck, mobileLabel: "Pickup",
  },
  {
    path: "orders/history", title: "Order history",
    description: "View and manage printing requests and payment records.",
    icon: History, mobileLabel: "History",
  },
];
function Notifications({ state }) {
  const [error, set] = useState("");
  return (
    <>
      <Feedback state={state} />
      {state.data?.length === 0 && <Empty>No notifications yet.</Empty>}
      {state.data?.map((n) => (
        <div className="listrow" key={n.id}>
          <span className="notice-message">{n.message}</span>
          {!n.read_at && (
            <Button
              kind="plain"
              onClick={async () => {
                try {
                  await api.patch("/notifications/" + n.id + "/read");
                  state.reload();
                } catch (e) {
                  set(e.message);
                }
              }}
            >
              Mark read
            </Button>
          )}
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export default function DashboardLayout() {
  const { user, setUser } = useAuth(),
    { pathname } = useLocation(),
    [modal, set] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [toast, notify] = useState("");
  const notices = useResource("/notifications", true);
  const { dark } = useTheme();
  const nav = user.role === "student" ? student : operator,
    base = "/" + user.role + "/",
    page = nav.find(({ path }) => pathname === base + path) || nav[0];

  function open(name) {
    if (name === "Notifications") notices.reload();
    set(name);
    fail("");
    notify("");
  }
  async function submit(event) {
    event.preventDefault();
    const p = Object.fromEntries(new FormData(event.currentTarget));
    wait(true);
    fail("");
    try {
      if (modal === "Profile settings") {
        setUser(await authService.profile(p));
        notify("Profile updated.");
      } else if (modal === "Change password") {
        if (p.password !== p.confirm) throw Error("Passwords must match.");
        await authService.change(p);
        setUser(null);
      } else {
        await authService.logout();
        setUser(null);
      }
      set("");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  const dashboard = page.path === "dashboard";
  const header = (
    <Header
      unread={notices.data?.some((item) => !item.read_at)}
      user={user} open={open}
    />
  );
  return (
    <div className={["workspace theme", user.role, dark && "dark", dashboard && "overview"].filter(Boolean).join(" ")}>
      {header}
      <Sidebar base={base} nav={nav} open={open} />
      <main className="content">
        <PageHeading user={user} page={page} />
        {toast && <Toast message={toast} dismiss={() => notify("")} />}
        <Outlet context={{ notify }} />
      </main>
      <BottomNav nav={nav} base={base} open={open} />
      {modal && (
        <Modal
          title={modal}
          close={() => {
            if (!busy) set("");
          }}
        >
          {modal === "Notifications" ? (
            <Notifications state={notices} />
          ) : modal === "Help & support" ? (
            <Support user={user} />
          ) : (
            <form onSubmit={submit} className="formstack">
              {modal === "Profile settings" ? (
                <>
                  <Field
                    label="Full name"
                    name="full_name"
                    required
                    minLength={2}
                    maxLength={100}
                    defaultValue={user.full_name}
                  />
                  <Field label="Email" readOnly value={user.email} />
                </>
              ) : modal === "Change password" ? (
                <>
                  <Password
                    label="Current password"
                    name="current"
                    autoComplete="current-password"
                  />
                  <Password
                    label="New password"
                    name="password"
                    minLength={8}
                    autoComplete="new-password"
                  />
                  <Password
                    label="Confirm password"
                    name="confirm"
                    autoComplete="new-password"
                  />
                  <p>You will sign in again after changing your password.</p>
                </>
              ) : (
                <p>Sign out of your UniPrint account on this device?</p>
              )}
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={busy}>
                {busy
                  ? "Saving…"
                  : modal === "Logout"
                    ? "Sign out"
                    : "Save changes"}
              </Button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
