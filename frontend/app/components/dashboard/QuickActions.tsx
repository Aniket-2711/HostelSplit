
"use client";

import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  type FormEvent,
} from "react";
import { createClient } from "../../../lib/supabase/client";
import "./QuickActions.css";

const members = ["You", "Dinesh", "Kalyan", "Ram", "Kiran"];

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type SplitType = "equal" | "exact" | "percentage";

type Share = {
  name: string;
  cents: number;
};

type Group = {
  id: string;
  name: string;
  description: string | null;
  role: string;
};

type GroupMembership = {
  role: string;
  group: Omit<Group, "role"> | null;
};

type GroupsResponse = {
  message?: string;
  groups: GroupMembership[];
};

function formatMoney(cents: number) {
  return `₹${(cents / 100).toFixed(2)}`;
}

function calculateShares(
  totalCents: number,
  selectedMembers: string[],
  splitType: SplitType,
  exactShares: Record<string, string>,
  percentageShares: Record<string, string>
): { shares: Share[]; error: string } {
  if (selectedMembers.length === 0) {
    return { shares: [], error: "Select at least one participant." };
  }

  if (splitType === "equal") {
    const baseShare = Math.floor(totalCents / selectedMembers.length);
    const remainder = totalCents % selectedMembers.length;

    return {
      shares: selectedMembers.map((name, index) => ({
        name,
        cents: baseShare + (index < remainder ? 1 : 0),
      })),
      error: "",
    };
  }

  if (splitType === "exact") {
    const shares = selectedMembers.map((name) => ({
      name,
      cents: Math.round(Number(exactShares[name]) * 100),
    }));

    if (
      selectedMembers.some(
        (name) =>
          exactShares[name] === undefined ||
          exactShares[name].trim() === "" ||
          !Number.isFinite(Number(exactShares[name])) ||
          Number(exactShares[name]) < 0
      )
    ) {
      return {
        shares: [],
        error: "Enter a valid amount for every participant.",
      };
    }

    const sum = shares.reduce((total, share) => total + share.cents, 0);

    if (sum !== totalCents) {
      return {
        shares: [],
        error: `Individual amounts must total ${formatMoney(totalCents)}. Currently they total ${formatMoney(sum)}.`,
      };
    }

    return { shares, error: "" };
  }

  const percentages = selectedMembers.map((name) =>
    Number(percentageShares[name])
  );

  if (
    selectedMembers.some(
      (name) =>
        percentageShares[name] === undefined ||
        percentageShares[name].trim() === "" ||
        !Number.isFinite(Number(percentageShares[name])) ||
        Number(percentageShares[name]) < 0
    )
  ) {
    return {
      shares: [],
      error: "Enter a valid percentage for every participant.",
    };
  }

  const percentageTotal = percentages.reduce(
    (total, value) => total + value,
    0
  );

  if (Math.abs(percentageTotal - 100) > 0.001) {
    return {
      shares: [],
      error: `Percentages must add up to 100%. Currently: ${percentageTotal.toFixed(2)}%.`,
    };
  }

  let allocatedCents = 0;

  const shares = selectedMembers.map((name, index) => {
    const cents =
      index === selectedMembers.length - 1
        ? totalCents - allocatedCents
        : Math.round((totalCents * percentages[index]) / 100);

    allocatedCents += cents;

    return { name, cents };
  });

  return { shares, error: "" };
}

export default function QuickActions() {
  const supabase = useMemo(() => createClient(), []);

  // EXPENSE MODAL STATE
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [expenseName, setExpenseName] = useState("");
  const [amount, setAmount] = useState("");
  const [group, setGroup] = useState("Hostel Room");
  const [paidBy, setPaidBy] = useState("You");
  const [splitType, setSplitType] = useState<SplitType>("equal");

  const [selectedMembers, setSelectedMembers] = useState<string[]>([
    "You",
    "Dinesh",
    "Kalyan",
  ]);

  const [exactShares, setExactShares] = useState<Record<string, string>>({});
  const [percentageShares, setPercentageShares] = useState<
    Record<string, string>
  >({});

  const [error, setError] = useState("");
  const [preview, setPreview] = useState<Share[] | null>(null);
  const [notice, setNotice] = useState("");

  // GROUP MODAL STATE
  const [isGroupOpen, setIsGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupLoading, setGroupLoading] = useState(false);
  const [groupError, setGroupError] = useState("");
  const [groupMessage, setGroupMessage] = useState("");

  // FETCH GROUPS FROM BACKEND
  const fetchGroups = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setGroups([]);
        return;
      }

      const response = await fetch(`${API_URL}/api/groups`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = (await response.json()) as GroupsResponse;

      if (!response.ok) {
        throw new Error(result.message || "Could not fetch groups.");
      }

      const formattedGroups: Group[] = result.groups.flatMap((item) =>
        item.group ? [{ ...item.group, role: item.role }] : []
      );

      setGroups(formattedGroups);
    } catch (err) {
      console.error("Fetch groups error:", err);
    }
  }, [supabase]);

  useEffect(() => {
    // This effect synchronizes the initial list with the remote API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchGroups();
  }, [fetchGroups]);

  // CREATE GROUP THROUGH EXPRESS API
  async function handleCreateGroup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setGroupError("");
    setGroupMessage("");

    if (!groupName.trim()) {
      setGroupError("Please enter a group name.");
      return;
    }

    setGroupLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`${API_URL}/api/groups`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          name: groupName.trim(),
          description: groupDescription.trim() || null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not create group.");
      }

      setGroupMessage("Group created successfully!");
      setGroupName("");
      setGroupDescription("");

      await fetchGroups();
    } catch (err) {
      setGroupError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setGroupLoading(false);
    }
  }

  // EXPENSE FUNCTIONS
  function toggleMember(member: string) {
    setSelectedMembers((current) =>
      current.includes(member)
        ? current.filter((item) => item !== member)
        : [...current, member]
    );

    setPreview(null);
    setError("");
  }

  function closeModal() {
    setIsExpenseOpen(false);
    setError("");
    setPreview(null);
  }

  function handlePreview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPreview(null);
    setError("");

    const totalCents = Math.round(Number(amount) * 100);

    if (!Number.isFinite(totalCents) || totalCents <= 0) {
      setError("Enter a valid expense amount greater than zero.");
      return;
    }

    const result = calculateShares(
      totalCents,
      selectedMembers,
      splitType,
      exactShares,
      percentageShares
    );

    if (result.error) {
      setError(result.error);
      return;
    }

    setPreview(result.shares);
  }

  function handleConfirm() {
    setNotice(
      "Your expense breakdown is valid. Permanent saving will be available after backend integration."
    );
    closeModal();
  }

  return (
    <>
      {/* QUICK ACTION BUTTONS */}
      <div className="quick-actions">
        <button
          className="add-expense-button"
          onClick={() => {
            setNotice("");
            setIsExpenseOpen(true);
          }}
        >
          + Add Expense
        </button>

        <button
          className="settle-up-button"
          onClick={() => setNotice("Settle Up functionality is coming next.")}
        >
          ↗ Settle Up
        </button>

        <button
          className="add-expense-button"
          onClick={() => {
            setGroupError("");
            setGroupMessage("");
            setIsGroupOpen(true);
          }}
        >
          + Create Group
        </button>
      </div>

      {/* GENERAL NOTIFICATION */}
      {notice && (
        <div className="quick-action-message">
          {notice}
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}

      {/* CREATE GROUP MODAL */}
      {isGroupOpen && (
        <div
          className="expense-modal-overlay"
          onClick={() => setIsGroupOpen(false)}
        >
          <div
            className="expense-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="expense-modal-header">
              <div>
                <p className="modal-eyebrow">HOSTELSPLIT</p>
                <h2>Create a Group</h2>
                <p className="modal-subtitle">
                  Create a group and start sharing expenses.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={() => setIsGroupOpen(false)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateGroup}>
              <div className="expense-form-body">
                <div className="form-field">
                  <label htmlFor="groupName">Group name</label>
                  <input
                    id="groupName"
                    type="text"
                    placeholder="e.g. Hostel Room 204"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="groupDescription">
                    Description (optional)
                  </label>
                  <input
                    id="groupDescription"
                    type="text"
                    placeholder="e.g. Monthly hostel expenses"
                    value={groupDescription}
                    onChange={(e) => setGroupDescription(e.target.value)}
                  />
                </div>

                {groupError && (
                  <p className="expense-form-error" role="alert">
                    {groupError}
                  </p>
                )}

                {groupMessage && (
                  <p className="field-hint">{groupMessage}</p>
                )}

                <div className="share-input-section">
                  <h3>Your Groups</h3>

                  {groups.length === 0 ? (
                    <p className="field-hint">
                      You haven&apos;t joined any groups yet.
                    </p>
                  ) : (
                    groups.map((item) => (
                      <div className="preview-row" key={item.id}>
                        <span>{item.name}</span>
                        <strong>
                          {item.role === "admin" ? "Admin" : "Member"}
                        </strong>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="expense-modal-footer">
                <button
                  type="button"
                  className="cancel-expense-button"
                  onClick={() => setIsGroupOpen(false)}
                >
                  Close
                </button>

                <button
                  type="submit"
                  className="save-expense-button"
                  disabled={groupLoading}
                >
                  {groupLoading ? "Creating..." : "Create Group"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD EXPENSE MODAL */}
      {isExpenseOpen && (
        <div className="expense-modal-overlay" onClick={closeModal}>
          <div
            className="expense-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="expense-modal-header">
              <div>
                <p className="modal-eyebrow">HOSTELSPLIT</p>
                <h2>Add an Expense</h2>
                <p className="modal-subtitle">
                  Record a shared expense with your group.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handlePreview}>
              <div className="expense-form-body">
                <div className="form-field">
                  <label htmlFor="expenseName">Expense name</label>
                  <input
                    id="expenseName"
                    type="text"
                    placeholder="e.g. Groceries, Electricity"
                    value={expenseName}
                    onChange={(e) => {
                      setExpenseName(e.target.value);
                      setPreview(null);
                    }}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="expenseAmount">Amount (₹)</label>
                  <input
                    id="expenseAmount"
                    type="number"
                    placeholder="Enter amount"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setPreview(null);
                    }}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="expenseGroup">Group</label>
                    <select
                      id="expenseGroup"
                      value={group}
                      onChange={(e) => setGroup(e.target.value)}
                    >
                      <option>Hostel Room</option>
                      <option>Mess & Groceries</option>
                      <option>Trip</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="paidBy">Paid by</label>
                    <select
                      id="paidBy"
                      value={paidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                    >
                      {members.map((member) => (
                        <option key={member} value={member}>
                          {member}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="splitType">Split method</label>
                  <select
                    id="splitType"
                    value={splitType}
                    onChange={(e) => {
                      setSplitType(e.target.value as SplitType);
                      setPreview(null);
                      setError("");
                    }}
                  >
                    <option value="equal">Equally</option>
                    <option value="exact">Exact amounts</option>
                    <option value="percentage">By percentage</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Split between</label>

                  <div className="participant-list">
                    {members.map((member) => (
                      <label className="participant-option" key={member}>
                        <input
                          type="checkbox"
                          checked={selectedMembers.includes(member)}
                          onChange={() => toggleMember(member)}
                        />
                        <span>{member}</span>
                      </label>
                    ))}
                  </div>

                  <p className="field-hint">
                    Select everyone who should share this expense.
                  </p>
                </div>

                {selectedMembers.length > 0 && splitType !== "equal" && (
                  <div className="share-input-section">
                    <h3>
                      {splitType === "exact"
                        ? "Individual amounts"
                        : "Individual percentages"}
                    </h3>

                    {selectedMembers.map((member) => (
                      <div className="share-input-row" key={member}>
                        <label htmlFor={`share-${member}`}>{member}</label>

                        <div className="share-input-wrapper">
                          <input
                            id={`share-${member}`}
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={
                              splitType === "exact"
                                ? exactShares[member] ?? ""
                                : percentageShares[member] ?? ""
                            }
                            onChange={(e) => {
                              const value = e.target.value;
                              setPreview(null);
                              setError("");

                              if (splitType === "exact") {
                                setExactShares((current) => ({
                                  ...current,
                                  [member]: value,
                                }));
                              } else {
                                setPercentageShares((current) => ({
                                  ...current,
                                  [member]: value,
                                }));
                              }
                            }}
                          />

                          <span>
                            {splitType === "exact" ? "₹" : "%"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {error && (
                  <p className="expense-form-error" role="alert">
                    {error}
                  </p>
                )}

                {preview && (
                  <div className="split-preview">
                    <h3>Expense Breakdown</h3>

                    {preview.map((share) => (
                      <div className="preview-row" key={share.name}>
                        <span>{share.name}</span>
                        <strong>{formatMoney(share.cents)}</strong>
                      </div>
                    ))}

                    <div className="preview-total">
                      <span>Total</span>
                      <strong>
                        {formatMoney(
                          preview.reduce((sum, share) => sum + share.cents, 0)
                        )}
                      </strong>
                    </div>

                    <p className="field-hint">
                      Breakdown calculated successfully. No data has been
                      saved yet.
                    </p>
                  </div>
                )}
              </div>

              <div className="expense-modal-footer">
                <button
                  type="button"
                  className="cancel-expense-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                {!preview ? (
                  <button type="submit" className="save-expense-button">
                    Calculate Split
                  </button>
                ) : (
                  <button
                    type="button"
                    className="save-expense-button"
                    onClick={handleConfirm}
                  >
                    Confirm Breakdown
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
