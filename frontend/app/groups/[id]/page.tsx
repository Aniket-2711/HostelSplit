"use client";

/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "../api";
import Shell from "../../components/Shell";

const rs = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Math.abs(paise || 0) / 100);
const initials = (value: string) => value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "G";

function Group() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [d, setD] = useState<any>();
  const [msg, setMsg] = useState("");
  const [expenseError, setExpenseError] = useState("");
  const [type, setType] = useState("equal");
  const [edit, setEdit] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const load = useCallback(async () => {
    try {
      const [ledger, groupList] = await Promise.all([api(`/${id}/ledger`), api("")]);
      const group = (groupList.groups || []).find((item: any) => item.group?.id === id)?.group;
      setD({ ...ledger.data, group });
    } catch (error: any) {
      setMsg(error.message || "Unable to load this group.");
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function send(path: string, method: string, body?: unknown) {
    setBusy(true); setMsg("");
    try {
      await api(`/${id}${path}`, method, body);
      await load();
      setMsg("Changes saved successfully.");
      return true;
    } catch (error: any) {
      const errorMessage = error.message || "Something went wrong.";

      if (path.includes("/expenses")) {
        setExpenseError(errorMessage);
      } else {
        setMsg(errorMessage);
      }

      return false;
    } finally {
      setBusy(false);
    }
  }

  async function deleteGroup() {
    setBusy(true);
    setDeleteError("");
    try {
      await api(`/${id}`, "DELETE");
      router.push("/groups");
    } catch (error: any) {
      setDeleteError(error.message || "Could not delete this group.");
      setBusy(false);
    }
  }

  if (!d) return <div className="hs-loading"><span className="hs-spinner" />{msg || "Loading group details…"}</div>;

  const name = (userId: string) => userId === d.me ? "You" : d.people.find((person: any) => person.id === userId)?.name || "Member";
  const currentUser = d.people.find((person: any) => person.id === d.me);
  const isAdmin = currentUser?.role === "admin";
  const totalSpend = (d.expenses || []).reduce((sum: number, expense: any) => sum + Number(expense.amount || 0), 0);

  async function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setExpenseError("");
    const form = event.currentTarget;
    const values = new FormData(form);
    const participants = values.getAll("who") as string[];
    const body = {
      ...Object.fromEntries(values),
      splitType: type,
      participants,
      values: Object.fromEntries(participants.map((person) => [person, values.get(`v-${person}`) ? Number(values.get(`v-${person}`)) : null])),
    };
    if (await send(edit ? `/expenses/${edit.id}` : "/expenses", edit ? "PUT" : "POST", body)) {
      form.reset(); setEdit(null); setType("equal");
    }
  }

  return (
    <div className="group-detail-page">
      <div className="group-detail-heading">
        <div className="group-detail-identity">
          <span className="group-detail-avatar">{initials(d.group?.name || "Group")}</span>
          <div><h2>{d.group?.name || "Group details"}</h2><p>{d.group?.description || `${d.people.length} members · Shared expenses`}</p></div>
        </div>
        <div className="group-heading-actions">
          {isAdmin && (
            <button
              type="button"
              className="ledger-delete-group-button"
              onClick={() => {
                setDeleteError("");
                setShowDeleteConfirm(true);
              }}
              disabled={busy}
            >
              Delete group
            </button>
          )}
          <Link className="group-back-link" href="/groups">← All groups</Link>
        </div>
      </div>

      {msg && <p className="ledger-status" role="status">{msg}</p>}

      <div className="group-detail-grid">
        <div className="group-detail-main">
          <section className="ledger-card">
            <h2>Expense history</h2>
            {(d.expenses || []).length === 0 && <p className="ledger-muted">No expenses have been added to this group yet.</p>}
            {(d.expenses || []).map((expense: any) => (
              <div className="ledger-row" key={expense.id}>
                <div><strong>{expense.description}</strong><small>{expense.spent_on} · Paid by {name(expense.paid_by)}</small><small>{Object.entries(expense.shares || {}).map(([userId, value]) => `${name(userId)} ${rs(value as number)}`).join(" · ")}</small></div>
                <div style={{ textAlign: "right" }}><strong>{rs(expense.amount)}</strong><div className="ledger-expense-actions"><button className="ledger-action secondary" onClick={() => { setEdit(expense); setType(expense.split_type); }}>Edit</button><button className="ledger-action secondary" disabled={busy} onClick={() => window.confirm("Delete this expense?") && send(`/expenses/${expense.id}`, "DELETE")}>Delete</button></div></div>
              </div>
            ))}
            {(d.settlements || []).map((settlement: any) => (
              <div className="ledger-row" key={settlement.id}><div><strong>Settlement</strong><small>{settlement.created_at.slice(0, 10)} · {name(settlement.from_user)} paid {name(settlement.to_user)}</small></div><strong>{rs(settlement.amount)}</strong></div>
            ))}
          </section>

          <section className="ledger-card">
            <h2>{edit ? "Edit expense" : "Add an expense"}</h2>
            <form className="ledger-expense-form" key={edit?.id ?? "new"} onSubmit={saveExpense}>
              <label className="wide">Description<input name="description" placeholder="e.g. Groceries, electricity bill" defaultValue={edit?.description} required /></label>
              <label>Amount (₹)<input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" defaultValue={edit ? edit.amount / 100 : ""} required /></label>
              <label>Date<input name="date" type="date" defaultValue={edit?.spent_on || new Date().toISOString().slice(0, 10)} /></label>
              <label>Paid by<select name="paidBy" defaultValue={edit?.paid_by ?? d.me}>{d.people.filter((person: any) => person.role).map((person: any) => <option key={person.id} value={person.id}>{name(person.id)}</option>)}</select></label>
              <label>Split method<select value={type} onChange={(event) => setType(event.target.value)}><option value="equal">Equally</option><option value="exact">Exact amounts</option><option value="percentage">Percentage</option></select></label>
              <label className="wide">Notes (optional)<input name="notes" placeholder="Add a note" defaultValue={edit?.notes ?? ""} /></label>
              <div className="ledger-participants">
                {d.people.filter((person: any) => person.role).map((person: any) => (
                  <div className="ledger-participant" key={person.id}>
                    <label className="ledger-participant-identity">
                      <input
                        type="checkbox"
                        name="who"
                        value={person.id}
                        defaultChecked={edit ? person.id in (edit.shares || {}) : true}
                      />
                      <span>{name(person.id)}</span>
                    </label>

                    {type !== "equal" && (
                      <div className="ledger-share-input">
                        <input
                          aria-label={`${type} for ${name(person.id)}`}
                          name={`v-${person.id}`}
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder={type === "exact" ? "Amount" : "Percent"}
                          defaultValue={
                            type === "exact" && edit?.shares?.[person.id] !== undefined
                              ? edit.shares[person.id] / 100
                              : ""
                          }
                        />
                        <span>{type === "exact" ? "₹" : "%"}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {expenseError && (
                <p className="ledger-form-error" role="alert">
                  {expenseError}
                </p>
              )}

              <div className="wide">
                <button className="ledger-action" disabled={busy}>{busy ? "Saving…" : edit ? "Update expense" : "Save expense"}</button>
                {edit && <button type="button" onClick={() => { setEdit(null); setType("equal"); }}>Cancel edit</button>}
              </div>
            </form>
          </section>
        </div>

        <aside className="group-detail-aside">
          <section className="ledger-card ledger-total-card">
            <p className="hs-eyebrow">TOTAL GROUP SPEND</p>
            <div className="total-amount">{rs(totalSpend)}</div>
            <p>{d.expenses?.length || 0} recorded expenses</p>
          </section>

          <section className="ledger-card">
            <h2>Group balances</h2>
            {d.people.map((person: any) => {
              const balance = Number(d.balances?.[person.id] || 0);
              return <div className="ledger-row" key={person.id}><div><strong>{name(person.id)}</strong><small>{balance > 0 ? "Gets back" : balance < 0 ? "Owes" : "Settled"}</small></div><strong className={balance > 0 ? "ledger-positive" : balance < 0 ? "ledger-negative" : "ledger-muted"}>{balance > 0 ? "+" : balance < 0 ? "−" : ""}{rs(balance)}</strong></div>;
            })}
          </section>

          <section className="ledger-card">
            <h2>Settle up</h2>
            {!d.suggestions?.length && <p className="ledger-muted">Everyone is settled up.</p>}
            {(d.suggestions || []).map((suggestion: any) => (
              <div className="ledger-row" key={`${suggestion.from}-${suggestion.to}`}>
                <div><strong>{name(suggestion.from)} → {name(suggestion.to)}</strong><small>Suggested payment</small></div>
                <div style={{ textAlign: "right" }}><strong>{rs(suggestion.paise)}</strong>{(suggestion.from === d.me || suggestion.to === d.me) && <button className="ledger-action" disabled={busy} onClick={() => window.confirm("Record this payment as completed?") && send("/settlements", "POST", suggestion)}>Mark paid</button>}</div>
              </div>
            ))}
          </section>

          <section className="ledger-card">
            <h2>Members <span className="ledger-muted">({d.people.length})</span></h2>
            {d.people.map((person: any) => (
              <div className="ledger-row" key={person.id}>
                <div><strong>{name(person.id)}</strong><small>{person.role || "Member"}</small></div>
                {isAdmin && person.id !== d.me && <div><button className="ledger-action secondary" disabled={busy} onClick={() => send(`/members/${person.id}`, "POST", { action: person.role === "admin" ? "member" : "admin" })}>{person.role === "admin" ? "Make member" : "Make admin"}</button><button className="ledger-action secondary" disabled={busy} onClick={() => window.confirm("Remove this member?") && send(`/members/${person.id}`, "POST", { action: "remove" })}>Remove</button></div>}
                {!isAdmin && person.id === d.me && <span className="ledger-muted">You</span>}
              </div>
            ))}
            <form className="ledger-form" onSubmit={(event) => { event.preventDefault(); send("/members", "POST", Object.fromEntries(new FormData(event.currentTarget))); event.currentTarget.reset(); }}>
              <input name="email" type="email" placeholder="Member's email" required />
              <button disabled={busy}>Add member</button>
            </form>
            {isAdmin && <form className="ledger-form" onSubmit={(event) => { event.preventDefault(); send("", "PATCH", Object.fromEntries(new FormData(event.currentTarget))); }}>
              <input name="name" placeholder="Rename group" defaultValue={d.group?.name || ""} required />
              <input name="description" placeholder="Description" defaultValue={d.group?.description || ""} />
              <button disabled={busy}>Save details</button>
            </form>}
          </section>
        </aside>
      </div>

      {showDeleteConfirm && (
        <div
          className="ledger-delete-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) {
              setShowDeleteConfirm(false);
            }
          }}
        >
          <section
            className="ledger-delete-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-group-title"
            aria-describedby="delete-group-description"
          >
            <div className="ledger-delete-icon" aria-hidden="true">!</div>
            <h2 id="delete-group-title">Delete this group?</h2>
            <p id="delete-group-description">
              This will permanently delete <strong>{d.group?.name || "this group"}</strong>,
              including its expenses, split records, settlements, activity history
              and member list. This action cannot be undone.
            </p>
            {deleteError && (
              <p className="ledger-delete-error" role="alert">{deleteError}</p>
            )}
            <div className="ledger-delete-actions">
              <button
                type="button"
                className="ledger-delete-cancel"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ledger-delete-confirm"
                onClick={deleteGroup}
                disabled={busy}
              >
                {busy ? "Deleting…" : "Yes, delete group"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return <Shell title="Group details"><Suspense fallback={<div className="hs-loading">Loading group…</div>}><Group /></Suspense></Shell>;
}
