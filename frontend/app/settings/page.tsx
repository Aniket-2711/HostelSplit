"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/client";
import Shell from "../components/Shell";
import "./settings.css";

export default function Settings() {
  const [me, setMe] = useState<any>();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const db = createClient();
    db.auth.getUser().then(async ({ data }) => {
      if (!data.user) return location.assign("/");
      const profile = await db.from("profiles").select("id, full_name, email").eq("id", data.user.id).single();
      if (profile.error) setMsg(profile.error.message);
      else setMe(profile.data);
    });
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!me) return;
    const formElement = event.currentTarget;
    setBusy(true); setMsg("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    const db = createClient();
    let { error }: { error: any } = await db.from("profiles").update({ full_name: String(form.get("name")).trim() }).eq("id", me.id);
    if (!error && password) ({ error } = await db.auth.updateUser({ password }));
    if (error) setMsg(error.message);
    else {
      setMe({ ...me, full_name: String(form.get("name")).trim() });
      setMsg("Your settings have been saved.");
      formElement.reset();
    }
    setBusy(false);
  }

  async function logout() {
    await createClient().auth.signOut();
    location.assign("/");
  }

  return (
    <Shell title="Settings">
      <div className="settings-page">
        <div className="settings-intro"><p className="hs-eyebrow">YOUR ACCOUNT</p><h2>Account settings</h2><p>Manage your profile and keep your account secure.</p></div>
        {msg && <p className="settings-message" role="status">{msg}</p>}
        {!me ? <div className="hs-loading"><span className="hs-spinner" />Loading your profile…</div> : (
          <form className="settings-grid" onSubmit={save}>
            <section className="settings-card settings-profile-card">
              <div className="settings-card-heading"><div><h3>Personal information</h3><p>Update the details associated with your account.</p></div><span className="settings-heading-icon">◎</span></div>
              <div className="settings-profile-summary"><span className="settings-avatar">{(me.full_name || me.email || "U").charAt(0).toUpperCase()}</span><div><strong>{me.full_name || "Your profile"}</strong><span>{me.email}</span></div></div>
              <label className="settings-field">Full name<input name="name" defaultValue={me.full_name || ""} placeholder="Your full name" required /></label>
              <label className="settings-field">Email address<input value={me.email || ""} readOnly disabled /></label>
              <div className="settings-card-footer"><span>Your email is managed by your sign-in provider.</span></div>
            </section>
            <section className="settings-card">
              <div className="settings-card-heading"><div><h3>Password & security</h3><p>Change your password to protect your account.</p></div><span className="settings-heading-icon violet">⌑</span></div>
              <label className="settings-field">New password<input name="password" type="password" minLength={8} placeholder="Leave blank to keep current password" autoComplete="new-password" /></label>
              <p className="settings-help">Use at least 8 characters. You can leave this blank if you only want to update your name.</p>
              <div className="settings-security-note"><span>✓</span><p><strong>Account protected</strong><br />Your account is secured through Supabase authentication.</p></div>
              <div className="settings-card-footer"><button type="button" className="settings-logout" onClick={logout}>Log out of HostelSplit ↗</button></div>
            </section>
            <div className="settings-actions"><span>Changes are saved to your account.</span><button className="hs-button hs-button-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div>
          </form>
        )}
      </div>
    </Shell>
  );
}
