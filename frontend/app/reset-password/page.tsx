"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";
import "../simple-auth.css";

export default function Page() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="simple-auth-page"><section className="simple-auth-card">
      <Link href="/" className="simple-auth-brand"><span>H</span> HostelSplit</Link>
      <p className="hs-eyebrow">ACCOUNT SECURITY</p><h1>Set a new password</h1>
      <p className="simple-auth-copy">Choose a new password for your HostelSplit account.</p>
      <form onSubmit={async (event) => {
        event.preventDefault(); setBusy(true); setMsg("");
        const password = String(new FormData(event.currentTarget).get("password"));
        const { error } = await createClient().auth.updateUser({ password });
        setMsg(error ? error.message : "Password updated. You can now sign in."); setBusy(false);
      }}>
        <label>New password<input type="password" name="password" minLength={8} placeholder="At least 8 characters" required /></label>
        <button disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
      </form>
      {msg && <p className="simple-auth-message" role="status">{msg}</p>}
      <Link href="/" className="simple-auth-back">← Back to sign in</Link>
    </section></main>
  );
}
