/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";
import { useEffect, useState } from "react";
import { api } from "../groups/api";
import Shell from "../components/Shell";
import "./invite.css";

export default function Invite() {
  const [groups, setGroups] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    api("").then((response) => setGroups(response.groups.filter((group: any) => group.role === "admin")))
      .catch((error) => setMsg(error.message));
  }, []);
  return (
    <Shell title="Invite">
      <div className="invite-page">
        <div className="invite-intro"><p className="hs-eyebrow">GROW YOUR CIRCLE</p><h2>Bring your group together</h2><p>Invite friends to HostelSplit and keep shared expenses in one place.</p></div>
        {msg && <p className="ledger-status" role="status">{msg}</p>}
        <section className="invite-card">
          <h3>1. Share your sign-up link</h3><p>Send this link to the people you want to invite. They can create their own HostelSplit account.</p>
          <button onClick={() => navigator.clipboard.writeText(`${location.origin}/signup`).then(() => setMsg("Sign-up link copied to clipboard."))}>Copy sign-up link ↗</button>
        </section>
        <section className="invite-card">
          <h3>2. Add them to a group</h3><p>Once they have signed up, add them to a group using their account email.</p>
          <form onSubmit={async (event) => {
            event.preventDefault();
            const formElement = event.currentTarget;
            const form = new FormData(formElement);
            try { await api(`/${form.get("group")}/members`, "POST", { email: form.get("email") }); setMsg("Member added successfully."); formElement.reset(); }
            catch (error: any) { setMsg(error.message); }
          }}>
            <select name="group" required defaultValue=""><option value="" disabled>Select a group</option>{groups.map((group: any) => <option key={group.group.id} value={group.group.id}>{group.group.name}</option>)}</select>
            <input name="email" type="email" placeholder="Friend’s account email" required />
            <button disabled={!groups.length}>Add member</button>
          </form>
          {!groups.length && <p>You need to be an administrator of a group to add members here.</p>}
        </section>
      </div>
    </Shell>
  );
}
