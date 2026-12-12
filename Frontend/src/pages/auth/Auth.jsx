import Support from "../../components/common/Support";
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, CircleHelp, BookOpen, Pencil, GraduationCap, Printer, UsersRound, ArrowRight, CircleCheck } from "lucide-react";
import Logo from "../../components/common/Logo";
import { Button, Field, Modal, Password } from "../../components/common/UI";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/session";

export default function Auth({ role, mode = "login" }) {
  const signup = mode === "register";
  return (
    <main className={"authscreen theme " + role + (signup ? " signup" : "")}>
      <header>
        <Logo />
        <Link to="/">
          <ArrowLeft size={15} /> Back to portals
        </Link>
      </header>
      <div className="authgrid">
        <figure className="art">
          <figcaption>
            <span>{role === "student" ? "Student portal" : "Operator portal"}</span>
            <strong>{role === "student" ? "Skip the print queue." : "Keep the queue moving."}</strong>
            <p>{role === "student"
              ? "Upload your PDF from class. Pick it up when it is ready."
              : "See incoming orders, manage printing and let students know when to collect."}</p>
          </figcaption>
          <div className="campus-art" aria-hidden="true">
            {role === "student" ? <GraduationCap /> : <UsersRound />}
            <ArrowRight />
            <div className="print-station">
              <Printer />
              <BookOpen />
              <Pencil />
            </div>
            <ArrowRight />
            <CircleCheck />
          </div>
        </figure>
        <div className="authcolumn">
          <AuthForm key={role + mode} role={role} mode={mode} />
        </div>
      </div>
    </main>
  );
}
function AuthForm({ role, mode }) {
  const { user, setUser } = useAuth(),
    nav = useNavigate(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [help, setHelp] = useState(false);
  const location = useLocation();
  const signup = mode === "register",
    login = mode === "login",
    forgot = mode === "forgot",
    base = "/" + role;
  if (user && mode !== "reset")
    return <Navigate replace to={"/" + user.role + "/dashboard"} />;
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    setMessage("");
    if ((signup || mode === "reset") && f.password !== f.confirm) {
      setError("Passwords must match.");
      return;
    }
    setBusy(true);
    try {
      if (login) {
        const account = await authService.login({
          ...f,
          role,
          remember: f.remember === "on",
        });
        setUser(account);
        nav("/" + account.role + "/dashboard", { replace: true });
      } else if (signup) {
        await authService.register({ ...f, role });
        nav(base + "/login", { state: { registered: true } });
      } else if (forgot)
        setMessage((await authService.forgot({ ...f, role })).message);
      else {
        setMessage(
          (
            await authService.reset({
              ...f,
              token: window.location.hash.slice(1),
            })
          ).message,
        );
        setUser(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form className="authcard" onSubmit={submit}>
        <h1>
          {login
            ? "Welcome back"
            : signup
              ? "Create your account"
              : forgot
                ? "Forgot password?"
                : "Reset password"}
        </h1>
        <p>
          {login
            ? "Sign in to your " + role + " account."
            : signup
              ? "Get started with UniPrint."
              : forgot
                ? "Enter the email associated with your account."
                : "Choose a new password for your account."}
        </p>
        {login && location.state?.registered && (
          <p className="notice" role="status">
            Your account is ready. Sign in to continue.
          </p>
        )}
        {signup && (
          <>
            <Field
              label="Full name"
              name="full_name"
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
            />
            {role === "operator" ? (
              <Password label="Staff invitation code" name="invitation" autoComplete="off" />
            ) : (
              <Field
                label="Enrollment number"
                name="enrollment_number"
                required
                pattern="[A-Za-z0-9\/\-]{2,40}"
                title="2–40 letters, numbers, slashes or hyphens"
              />
            )}
          </>
        )}
        {mode !== "reset" && (
          <Field
            label={
              role === "student" ? "University email" : "Operator email"
            }
            name="email"
            type="email"
            autoComplete="email"
            placeholder={
              role === "student"
                ? "student@university.edu.pk"
                : "operator@university.edu.pk"
            }
            required
          />
        )}
        {!forgot && (
          <Password
            name="password"
            minLength={login ? 1 : 8}
            autoComplete={login ? "current-password" : "new-password"}
            placeholder="Enter your password"
          />
        )}
        {(signup || mode === "reset") && (
          <Password
            label="Confirm password"
            name="confirm"
            autoComplete="new-password"
          />
        )}
        {login && (
          <div className="row spread">
            <label className="check">
              <input name="remember" type="checkbox" /> Remember me
            </label>
            <Link to={base + "/forgot"}>Forgot password?</Link>
          </div>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy
            ? "Please wait…"
            : login
              ? "Sign in"
              : signup
                ? "Create account"
                : forgot
                  ? "Request reset link"
                  : "Update password"}
        </Button>
        {login && (
          <small>
            New to UniPrint?{" "}
            <Link to={base + "/register"}>Create an account</Link>
          </small>
        )}
        {!login && (
          <small>
            {signup ? "Already have an account? " : ""}
            <Link to={base + "/login"}>Sign in</Link>
          </small>
        )}
      </form>
      <button className="support" onClick={() => setHelp(true)}>
        <CircleHelp size={16} /> Help &amp; support
      </button>
      {help && (
        <Modal title="Help & support" close={() => setHelp(false)}>
          <Support />
        </Modal>
      )}
    </>
  );
}
