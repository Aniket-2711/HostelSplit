"use client";

/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "../groups/api";
import NewGroup from "./NewGroup";
import "./home.css";

const rupees = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Math.abs(paise || 0) / 100);

function initials(value: string) {
  return value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "G";
}

function shortDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function Home() {
  const [groupsData, setGroupsData] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [kind, setKind] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const response = await api("");
      const entries = await Promise.all((response.groups || []).filter((item: any) => item.group).map(async ({ group }: any) => {
        const [ledger, activity] = await Promise.all([
          api(`/${group.id}/ledger`),
          api(`/${group.id}/activity`).catch(() => ({ data: [] })),
        ]);
        return { group, ...ledger.data, activity: activity.data || [] };
      }));
      setGroupsData(entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your dashboard.");
      setGroupsData([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const totals = useMemo(() => {
    const balances = (groupsData || []).map((group) => Number(group.balances?.[group.me] || 0));
    const owed = balances.filter((value) => value > 0).reduce((sum, value) => sum + value, 0);
    const owe = -balances.filter((value) => value < 0).reduce((sum, value) => sum + value, 0);
    return { owed, owe, net: owed - owe };
  }, [groupsData]);

  const feed = useMemo(() => (groupsData || [])
    .flatMap((group) => (group.activity || []).map((activity: any) => ({ ...activity, group })))
    .filter((activity: any) => !kind || activity.kind === kind)
    .sort((a: any, b: any) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, 8), [groupsData, kind]);

  if (groupsData === null) {
    return <div className="hs-loading"><span className="hs-spinner" />Loading your groups and balances…</div>;
  }

  const getName = (group: any, id: string) =>
    id === group.me ? "You" : group.people?.find((person: any) => person.id === id)?.name || "A member";

  return (
    <div className="hs-dashboard">
      <div className="hs-page-intro">
        <div>
          <p className="hs-eyebrow">YOUR OVERVIEW</p>
          <h2>Good to see you again.</h2>
          <p>Here’s where your shared expenses stand right now.</p>
        </div>
        <Link className="hs-button hs-button-primary" href="/groups">＋ Explore groups</Link>
      </div>

      {error && <div className="hs-alert hs-alert-error" role="alert">{error}<button onClick={load}>Retry</button></div>}

      <section className="hs-metric-grid" aria-label="Financial summary">
        <article className="hs-metric-card hs-metric-net">
          <div className="hs-metric-top"><span className="hs-metric-icon">₹</span><span className="hs-metric-caption">ACROSS YOUR GROUPS</span></div>
          <p className="hs-metric-label">Net balance</p>
          <strong className={totals.net >= 0 ? "positive" : "negative"}>{totals.net < 0 ? "−" : totals.net > 0 ? "+" : ""}{rupees(totals.net)}</strong>
          <span className="hs-metric-foot">{totals.net > 0 ? "You are owed more than you owe" : totals.net < 0 ? "You owe more than you are owed" : "You are all settled up"}</span>
        </article>
        <article className="hs-metric-card">
          <div className="hs-metric-top"><span className="hs-metric-icon icon-green">↙</span><span className="hs-metric-caption">MONEY COMING IN</span></div>
          <p className="hs-metric-label">You are owed</p>
          <strong className="positive">{rupees(totals.owed)}</strong>
          <span className="hs-metric-foot">Across all your groups</span>
        </article>
        <article className="hs-metric-card">
          <div className="hs-metric-top"><span className="hs-metric-icon icon-red">↗</span><span className="hs-metric-caption">MONEY GOING OUT</span></div>
          <p className="hs-metric-label">You owe</p>
          <strong className="negative">{rupees(totals.owe)}</strong>
          <span className="hs-metric-foot">Across all your groups</span>
        </article>
        <article className="hs-metric-card">
          <div className="hs-metric-top"><span className="hs-metric-icon icon-violet">◫</span><span className="hs-metric-caption">YOUR NETWORK</span></div>
          <p className="hs-metric-label">Active groups</p>
          <strong>{groupsData.length}</strong>
          <span className="hs-metric-foot">Groups you currently belong to</span>
        </article>
      </section>

      <div className="hs-dashboard-columns">
        <section className="hs-panel hs-groups-panel">
          <div className="hs-panel-heading">
            <div><p className="hs-eyebrow">STAY IN THE LOOP</p><h3>Your groups</h3></div>
            <Link href="/groups" className="hs-text-link">View all groups ↗</Link>
          </div>
          {groupsData.length === 0 ? (
            <div className="hs-empty">
              <div className="hs-empty-icon">◫</div>
              <h4>Your first group starts here</h4>
              <p>Create a group for your room, flatmates, mess or next trip.</p>
              <NewGroup done={load} />
            </div>
          ) : (
            <div className="hs-group-list">
              {groupsData.map((entry) => {
                const balance = Number(entry.balances?.[entry.me] || 0);
                return (
                  <Link className="hs-group-row" href={`/groups/${entry.group.id}`} key={entry.group.id}>
                    <span className="hs-group-avatar">{initials(entry.group.name)}</span>
                    <span className="hs-group-main"><strong>{entry.group.name}</strong><small>{entry.people?.length || 0} members · {entry.expenses?.length || 0} expenses</small></span>
                    <span className="hs-group-balance"><small>{balance > 0 ? "You are owed" : balance < 0 ? "You owe" : "Settled"}</small><strong className={balance > 0 ? "positive" : balance < 0 ? "negative" : ""}>{balance ? `${balance < 0 ? "−" : "+"}${rupees(balance)}` : "₹0.00"}</strong></span>
                    <span className="hs-row-chevron">›</span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="hs-panel hs-settle-panel">
          <div className="hs-panel-heading">
            <div><p className="hs-eyebrow">NEXT STEPS</p><h3>Settle up</h3></div>
            <span className="hs-heading-icon">↗</span>
          </div>
          {(groupsData || []).flatMap((group) => (group.suggestions || [])
            .filter((suggestion: any) => suggestion.from === group.me || suggestion.to === group.me)
            .map((suggestion: any) => ({ ...suggestion, group }))).length === 0 ? (
              <div className="hs-settled-state"><span>✓</span><strong>Nothing to settle</strong><p>Your balances are clear for now.</p></div>
            ) : (
              <div className="hs-suggestion-list">
                {(groupsData || []).flatMap((group) => (group.suggestions || [])
                  .filter((suggestion: any) => suggestion.from === group.me || suggestion.to === group.me)
                  .map((suggestion: any) => ({ ...suggestion, group }))).map((suggestion: any, index: number) => (
                    <Link className="hs-suggestion-row" href={`/groups/${suggestion.group.group.id}`} key={`${suggestion.group.group.id}-${suggestion.from}-${suggestion.to}-${index}`}>
                      <span className="hs-suggestion-avatar">{initials(getName(suggestion.group, suggestion.from))}</span>
                      <span className="hs-suggestion-copy"><strong>{suggestion.from === suggestion.group.me ? `Pay ${getName(suggestion.group, suggestion.to)}` : `${getName(suggestion.group, suggestion.from)} pays you`}</strong><small>{suggestion.group.group.name}</small></span>
                      <strong className="hs-suggestion-amount">{rupees(suggestion.paise)}</strong>
                    </Link>
                  ))}
              </div>
            )}
          <Link href="/groups" className="hs-button hs-button-soft hs-full-button">Open groups</Link>
        </section>
      </div>

      <section className="hs-panel hs-activity-panel">
        <div className="hs-panel-heading">
          <div><p className="hs-eyebrow">WHAT&apos;S HAPPENING</p><h3>Recent activity</h3></div>
          <select className="hs-filter" value={kind} onChange={(event) => setKind(event.target.value)} aria-label="Filter activity">
            <option value="">All activity</option><option value="expense">Expenses</option><option value="payment">Payments</option><option value="member">Members</option>
          </select>
        </div>
        {feed.length === 0 ? <div className="hs-activity-empty">No activity to show yet. New group activity will appear here.</div> : (
          <div className="hs-activity-list">
            {feed.map((activity: any) => (
              <div className="hs-activity-row" key={`${activity.group.group.id}-${activity.id}`}>
                <span className={`hs-activity-icon ${activity.kind === "payment" ? "is-payment" : activity.kind === "member" ? "is-member" : ""}`}>{activity.kind === "payment" ? "₹" : activity.kind === "member" ? "＋" : "↗"}</span>
                <div className="hs-activity-copy"><strong>{getName(activity.group, activity.actor)}</strong><span>{activity.detail}</span></div>
                <div className="hs-activity-meta"><span>{activity.group.group.name}</span><time>{shortDate(activity.created_at)}</time></div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
