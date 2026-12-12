import MagicCursor from "./components/common/MagicCursor";
import { Route, Routes, Navigate } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import PortalSelection from "./pages/PortalSelection";
import Auth from "./pages/auth/Auth";
import AuthContext from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import { lazy, Suspense } from "react";
const Dashboard = lazy(() => import("./pages/Dashboard"));
import History from "./pages/History";
import NewOrder from "./pages/student/NewOrder";
import Track from "./pages/student/Track";
import Queue from "./pages/operator/Queue";
import Pickup from "./pages/operator/Pickup";
import PrinterLoader from "./components/loaders/PrinterLoader";
import "./styles/application.css";
import "./styles/portal-layout.css";
import "./styles/portal-dashboard.css";
import "./styles/interactions.css";
export default function App() {
  return (
    <AuthContext>
      <ThemeProvider>
        <MagicCursor />
        <PrinterLoader>
          <Routes>
            <Route path="/" element={<PortalSelection />} />
            {["student", "operator"].map((role) => (
              <Route key={role} path={role}>
                {[
                  "login",
                  "forgot",
                  "reset",
                  "register",
                ].map((mode) => (
                  <Route
                    key={mode}
                    path={mode}
                    element={<Auth key={role} role={role} mode={mode} />}
                  />
                ))}
                <Route element={<ProtectedRoute role={role} />}>
                  <Route element={<DashboardLayout />}>
                    <Route
                      index
                      element={<Navigate to="dashboard" replace />}
                    />
                    <Route
                      path="dashboard"
                      element={
                        <Suspense
                          fallback={
                            <p className="quiet" role="status">
                              Loading dashboard...
                            </p>
                          }
                        >
                          <Dashboard />
                        </Suspense>
                      }
                    />
                    <Route path="orders/history" element={<History />} />
                    {role === "student" ? (
                      <>
                        <Route path="orders/new" element={<NewOrder />} />
                        <Route path="orders/track" element={<Track />} />
                      </>
                    ) : (
                      <>
                        <Route path="queue" element={<Queue />} />
                        <Route path="pickup" element={<Pickup />} />
                      </>
                    )}
                  </Route>
                </Route>
              </Route>
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PrinterLoader>
      </ThemeProvider>
    </AuthContext>
  );
}
