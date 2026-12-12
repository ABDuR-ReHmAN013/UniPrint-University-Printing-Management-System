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
import AccountDialog from "../components/common/AccountDialog";
import { Modal } from "../components/common/UI";
import { useToasts } from "../hooks/useToasts";
import { useNotifications } from "../hooks/useNotifications";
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
export default function DashboardLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [modal, open] = useState("");
  const { items, notify, dismiss } = useToasts();
  const { dark } = useTheme();
  const nav = user.role === "student" ? student : operator;
  const base = "/" + user.role + "/";
  const page = nav.find(({ path }) => pathname === base + path) || nav[0];
  const dashboard = page.path === "dashboard";
  const [ready, setReady] = useState(!dashboard);
  const feed = useNotifications(user, notify, open, ready || !dashboard);
  const close = () => open("");
  return (
    <div className={["workspace theme", user.role, dark && "dark", dashboard && "overview"].filter(Boolean).join(" ")}>
      <Header user={user} open={open} feed={feed} />
      <Sidebar base={base} nav={nav} open={open} />
      <main className="content">
        <PageHeading user={user} page={page} />
        <Outlet context={{ notify, setReady, refreshNotifications: feed.reload }} />
      </main>
      <BottomNav nav={nav} base={base} open={open} />
      <div className="toast-stack">
        {items.map((item) => <Toast key={item.id} item={item} dismiss={dismiss} />)}
      </div>
      {modal && (modal === "Help & support" || modal === "My queries" ? (
        <Modal title="Help & support" close={close} sheet>
          <Support user={user} initialTab={modal === "My queries" ? "mine" : undefined} />
        </Modal>
      ) : (
        <AccountDialog key={modal} mode={modal} close={close} open={open} notify={notify} />
      ))}
    </div>
  );
}
