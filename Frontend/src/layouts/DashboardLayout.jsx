import Sidebar from "../components/navigation/Sidebar";
import Header from "../components/navigation/Header";
import Toast from "../components/common/Toast";
import { useTheme } from "../context/theme";
import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FilePlus2,
  ScanLine,
  History,
  ListOrdered,
  PackageCheck,
  Plus,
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
  [
    "dashboard",
    "Dashboard",
    "Here is an overview of your printing activity.",
    LayoutDashboard,
  ],
  [
    "orders/new",
    "New print order",
    "Upload your document and choose your printing preferences.",
    FilePlus2,
  ],
  [
    "orders/track",
    "Track orders",
    "Check the current status of your active orders.",
    ScanLine,
  ],
  [
    "orders/history",
    "Order history",
    "View and manage your previous printing orders.",
    History,
  ],
];
const operator = [
  [
    "dashboard",
    "Dashboard",
    "Here is your printing activity for today.",
    LayoutDashboard,
  ],
  [
    "queue",
    "Print queue",
    "Manage incoming print requests and printing progress.",
    ListOrdered,
  ],
  [
    "pickup",
    "Ready for pickup",
    "Verify payments and complete document handovers.",
    PackageCheck,
  ],
  [
    "orders/history",
    "Order history",
    "View and manage printing requests and payment records.",
    History,
  ],
];
function Notifications() {
  const state = useResource("/notifications");
  const [error, set] = useState("");
  return (
    <>
      <Feedback state={state} />
      {state.data?.length === 0 && <Empty>No order updates yet.</Empty>}
      {state.data?.map((n) => (
        <div className="listrow" key={n.id}>
          {n.message}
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
  const { dark } = useTheme();
  const nav = user.role === "student" ? student : operator,
    base = "/" + user.role + "/",
    page = nav.find(([p]) => pathname === base + p) || nav[0];

  function open(name) {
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
  return (
    <div className={"workspace theme " + user.role + (dark ? " dark" : "")}>
      <Sidebar base={base} nav={nav} open={open} />
      <main className="content">
        <Header user={user} page={page} open={open} />
        {user.role === "student" && page[0] === "dashboard" && (
          <div className="topaction">
            <Link className="btn primary" to="/student/orders/new">
              <Plus size={16} /> New print order
            </Link>
          </div>
        )}
        {toast && <Toast message={toast} dismiss={() => notify("")} />}
        <Outlet context={{ notify }} />
      </main>
      {modal && (
        <Modal
          title={modal}
          close={() => {
            if (!busy) set("");
          }}
        >
          {modal === "Notifications" ? (
            <Notifications />
          ) : modal === "Help & support" ? (
            <p>
              For help with a print request, visit the pickup location listed in
              your order details and provide your order ID. Students can find
              their collection code under Track orders when printing is
              complete.
            </p>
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
