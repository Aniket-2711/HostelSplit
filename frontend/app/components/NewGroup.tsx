
"use client";

import { useState, type FormEvent } from "react";
import { api } from "../groups/api";

export default function NewGroup({ done }: { done: () => void }) {
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") || "").trim();

    if (!name || loading) return;

    setMsg("");
    setLoading(true);

    try {
      await api("", "POST", {
        name,
        description: "",
      });

      form.reset();
      setMsg("");
      done();
    } catch (error: unknown) {
      setMsg(
        error instanceof Error
          ? error.message
          : "Could not create group. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="new-group-form" onSubmit={handleSubmit}>
      <div className="new-group-input-wrap">
        <label htmlFor="new-group-name">GROUP NAME</label>

        <input
          id="new-group-name"
          name="name"
          type="text"
          placeholder="e.g. Hostel Room, Goa Trip..."
          maxLength={60}
          autoComplete="off"
          required
        />
      </div>

      <button
        type="submit"
        className="new-group-submit"
        disabled={loading}
      >
        <span className="new-group-plus">+</span>
        {loading ? "Creating..." : "Create group"}
      </button>

      {msg && (
        <p className="new-group-error" role="alert">
          {msg}
        </p>
      )}
    </form>
  );
}
