import { useState } from "react";
import { Check, CircleAlert, KeyRound, LoaderCircle, LockKeyhole, LogOut, Pencil, ShieldCheck } from "lucide-react";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/session";
import { Appearance, Identity } from "../navigation/ProfileDropdown";
import { Button, Field, Modal, Password } from "./UI";

function PasswordFields({ password, confirm, update }) {
  const length = password.length >= 8;
  const fits = new TextEncoder().encode(password).length <= 72;
  const matches = password === confirm;
  const varied = new Set(password).size >= 6;
  const score = !password ? 0 : !length || !fits || !varied ? 1 : password.length >= 14 ? 3 : 2;
  return (
    <>
      <p>Choose a new password to keep your account secure. You'll sign in again after updating it.</p>
      <Password label="Current password" name="current" icon={KeyRound} autoComplete="current-password" />
      <Password label="New password" name="password" icon={LockKeyhole} autoComplete="new-password"
        minLength={8} onChange={update} aria-describedby="requirements" />
      <div id="requirements" className="requirements" aria-live="polite">
        <div className="strength"><meter min={0} max={3} value={score} low={2} high={3} optimum={3} aria-label="Estimated password strength" />
          {["Strength", "Weak", "Fair", "Strong"][score]}</div>
        <span className={length ? "met" : ""}><Check size={14} />At least 8 characters</span>
        <span className={password && fits ? "met" : ""}><Check size={14} />At most 72 bytes</span>
        {!fits && <small className="invalid">Shorten your password. Some characters use multiple bytes.</small>}
      </div>
      <Password label="Confirm new password" name="confirm" icon={ShieldCheck} autoComplete="new-password"
        onChange={update} aria-invalid={!!confirm && !matches} aria-describedby="match-feedback" />
      <small id="match-feedback" role="status" className={matches ? "met" : "invalid"}>
        {confirm && (matches ? "Passwords match." : "Passwords do not match.")}
      </small>
    </>
  );
}

export default function AccountDialog({ mode, close, open, notify }) {
  const { user, setUser, setPasswordChanged } = useAuth();
  const [name, setName] = useState(user.full_name);
  const [editing, edit] = useState(false);
  const [discard, ask] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [values, change] = useState({ password: "", confirm: "" });
  const profile = mode === "My profile";
  const logout = mode === "Log out";
  const dirty = profile && name.trim() !== user.full_name;
  const validName = name.trim().length >= 2 && name.trim().length <= 100;
  const validPassword = values.password.length >= 8 && new TextEncoder().encode(values.password).length <= 72 &&
    values.password === values.confirm;

  function cancel() {
    if (busy) return;
    if (dirty) ask(true);
    else close();
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || discard) return;
    if (profile && (!editing || !dirty || !validName)) return;
    if (!profile && !logout && !validPassword) return;
    const form = new FormData(e.currentTarget);
    wait(true);
    fail("");
    try {
      if (profile) {
        setUser(await authService.profile({ full_name: name.trim() }));
        notify("Profile updated.");
        close();
      } else {
        if (logout) await authService.logout();
        else await authService.change({ current: form.get("current"), password: values.password });
        close();
        setPasswordChanged(!logout);
        setUser(null);
      }
    } catch (err) {
      fail(err.message);
      if (profile) notify({ title: "Could not save profile", message: err.message, tone: "red", icon: CircleAlert });
    } finally {
      wait(false);
    }
  }

  return (
    <Modal title={logout ? "Log out of UniPrint?" : mode}
      variant={"account-dialog " + (logout ? "sign-out" : profile ? "settings" : "security")}
      sheet={!logout} icon={logout ? LogOut : profile ? null : LockKeyhole} close={cancel}>
      {(hide) => (
        <form className="formstack" onSubmit={submit} aria-busy={busy}>
          {logout ? (
            <p>You'll need to sign in again to access your account.</p>
          ) : profile ? (
            <>
              <Identity user={user} />
              <section className="settings-group">
                <div className="row spread">
                  <h3>Account details</h3>
                  {!editing && <Button kind="plain" onClick={() => edit(true)}><Pencil size={15} /> Edit profile</Button>}
                </div>
                {editing && <Field label="Full name" value={name} autoComplete="name" required maxLength={100}
                  onChange={(e) => setName(e.target.value)} aria-invalid={!validName} />}
                {editing && !validName && <small className="invalid">Enter a name with 2 to 100 characters.</small>}
                <div className="row spread"><span>{user.enrollment_number ? "Student ID" : "Account type"}</span>
                  <strong>{user.enrollment_number || (user.role === "operator" ? "Operator" : "Student")}</strong></div>
              </section>
              <section className="settings-group">
                <h3>Appearance and security</h3>
                <Appearance />
                <button type="button" className="menu-action" disabled={dirty} onClick={() => open("Change password")}>
                  <LockKeyhole size={18} />Change password
                </button>
              </section>
            </>
          ) : (
            <PasswordFields {...values} update={(e) => change({ ...values, [e.target.name]: e.target.value })} />
          )}
          {error && <p role="alert" className="error">{error}</p>}
          {discard ? (
            <div className="discard" role="alert">
              <strong>Discard unsaved changes?</strong>
              <div className="actions">
                <Button kind="plain" onClick={() => ask(false)}>Keep editing</Button>
                <Button kind="danger" onClick={close}>Discard</Button>
              </div>
            </div>
          ) : (
            <div className="actions">
              <Button kind="plain" data-initial={logout ? "" : undefined} disabled={busy} onClick={hide}>
                {profile && !editing ? "Done" : "Cancel"}
              </Button>
              {(!profile || editing) && (
                <Button type="submit" kind={logout ? "destructive" : "primary"}
                  disabled={busy || (profile ? !dirty || !validName : !logout && !validPassword)}>
                  {busy ? <LoaderCircle className="spinner" size={17} /> : logout && <LogOut size={17} />}
                  {busy ? "Please wait..." : logout ? "Log out" : profile ? "Save changes" : "Update password"}
                </Button>
              )}
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
