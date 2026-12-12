import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/session";
import { Feedback } from "../components/common/UI";
export default function ProtectedRoute({ role }) {
  const auth = useAuth();
  if (auth.loading || (!auth.user && auth.error))
    return <Feedback state={auth} retry={auth.retry} />;
  if (!auth.user) return <Navigate replace to={"/" + role + "/login"} />;
  if (auth.user.role !== role)
    return <Navigate replace to={"/" + auth.user.role + "/dashboard"} />;
  return <Outlet />;
}
