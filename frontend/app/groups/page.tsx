"use client";

/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Shell from "../components/Shell";
import NewGroup from "../components/NewGroup";
import { api } from "./api";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "G";
}

export default function Groups() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const response = await api("");
      setRows((response.groups || []).filter((item: any) => item.group));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load groups.");
      setRows([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <Shell title="Your groups">
      <div className="groups-page">
        <div className="groups-intro">
          <div><p className="hs-eyebrow">YOUR SHARED SPACES</p><h2>All your groups</h2><p>Keep shared expenses and balances organized in one place.</p></div>
          <span className="groups-count">{rows?.length ?? "—"} groups</span>
        </div>

        <section className="groups-create-panel">
          <div><span className="groups-create-icon">＋</span><div><h3>Create a new group</h3><p>Start a space for your roommates, friends or next trip.</p></div></div>
          <NewGroup done={load} />
        </section>

        {error && <div className="hs-alert hs-alert-error" role="alert">{error}<button onClick={load}>Retry</button></div>}

        {rows === null ? <div className="hs-loading"><span className="hs-spinner" />Loading groups…</div> : rows.length === 0 ? (
          <div className="groups-empty"><span>◫</span><h3>No groups yet</h3><p>Create your first group above and start sharing expenses.</p></div>
        ) : (
          <div className="groups-grid">
            {rows.map((item, index) => (
              <Link className="group-card" href={`/groups/${item.group.id}`} key={item.group.id}>
                <div className="group-card-top">
                  <span className={`group-card-avatar tone-${index % 4}`}>{initials(item.group.name)}</span>
                  <span className="group-card-arrow">↗</span>
                </div>
                <h3>{item.group.name}</h3>
                <p>{item.group.description || "Shared expenses and group balances"}</p>
                <div className="group-card-footer"><span>{item.role === "admin" ? "Administrator" : "Member"}</span><span>Open group <b>→</b></span></div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
