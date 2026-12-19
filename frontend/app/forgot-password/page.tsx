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
      <p className="hs-eyebrow">ACCOUNT RECOVERY</p><h1>Forgot your password?</h1>
      <p className="simple-auth-copy">Enter the email address associated with your account. We’ll send you a link to reset your password.</p>
      <form onSubmit={async (event) => {
        event.preventDefault(); setBusy(true); setMsg("");
        const email = String(new FormData(event.currentTarget).get("email"));
        const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` });
        setMsg(error ? error.message : "Check your email for the reset link."); setBusy(false);
      }}>
        <label>Email address<input type="email" name="email" placeholder="you@example.com" required /></label>
        <button disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
      </form>
      {msg && <p className="simple-auth-message" role="status">{msg}</p>}
      <Link href="/" className="simple-auth-back">← Back to sign in</Link>
    </section></main>
  );
}
