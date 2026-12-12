import Toast from "../components/common/Toast";
import { useEffect, useState } from "react";
import { authService } from "../services/authService";
import { Session } from "./session";
export default function AuthContext({ children }) {
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    const expire = () => setUser(null);
    window.addEventListener("uniprint-session-expired", expire);
    authService
      .me()
      .then((u) => {
        if (live) {
          setUser(u);
          setError("");
        }
      })
      .catch((e) => {
        if (live) setError(e.status === 401 ? "" : e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
      window.removeEventListener("uniprint-session-expired", expire);
    };
  }, [attempt]);
  return (
    <Session.Provider
      value={{
        user,
        setUser,
        setPasswordChanged,
        loading,
        error,
        retry: () => {
          setLoading(true);
          retry((x) => x + 1);
        },
      }}
    >
      {children}
      {passwordChanged && !user && (
        <div className="theme toast-stack">
          <Toast item={{ title: "Password updated", message: "Sign in with your new password." }}
            dismiss={() => setPasswordChanged(false)} />
        </div>
      )}
    </Session.Provider>
  );
}
