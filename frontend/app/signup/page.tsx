
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import "./signup.css";

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const hostel = String(data.get("hostel") || "").trim();
    const password = String(data.get("password") || "");
    const confirmPassword = String(data.get("confirmPassword") || "");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            hostel_name: hostel,
          },
        },
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      if (authData.session) {
        setMessage("Account created successfully!");
        router.replace("/dashboard");
        router.refresh();
      } else {
        setMessage(
          "Account created! Please check your email to verify your account before signing in."
        );
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="signup-page">
      <section className="signup-container">
        <Link href="/" className="signup-brand">
          <span className="signup-logo">H</span>
          <span>HostelSplit</span>
        </Link>

        <div className="signup-heading">
          <h1>Create your account</h1>
          <p>Join your hostel group and start sharing expenses.</p>
        </div>

        <form className="signup-form" onSubmit={handleSubmit}>
          <div className="signup-field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter your full name"
              autoComplete="name"
              required
            />
          </div>

          <div className="signup-field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="signup-field">
            <label htmlFor="hostel">Hostel / Residence</label>
            <input
              id="hostel"
              name="hostel"
              type="text"
              placeholder="Enter your hostel name"
              required
            />
          </div>

          <div className="signup-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>

          <div className="signup-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <div className="signup-password-wrapper">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password again"
                autoComplete="new-password"
                minLength={8}
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <label className="signup-terms">
            <input type="checkbox" required />
            <span>I agree to the terms and conditions.</span>
          </label>

          <button
            type="submit"
            className="signup-submit"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create account"}
          </button>

          {message && (
            <p className="signup-message" role="status">
              {message}
            </p>
          )}
        </form>

        <p className="signup-login-link">
          Already have an account? <Link href="/">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
