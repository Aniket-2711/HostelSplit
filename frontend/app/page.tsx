
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase/client";
import "./page.css";

function BrandLogo() {
  return (
    <div className="brand">
      <svg
        className="brand-icon"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M24 4L45 42H34L24 24L14 42H3L24 4Z"
          fill="currentColor"
        />
        <path d="M20 33H29L24 24L20 33Z" fill="#F5F5F5" />
      </svg>
      <span>HostelSplit</span>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
      <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.82c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.33-3.8-1.33-.5-1.3-1.25-1.64-1.25-1.64-1.03-.7.08-.68.08-.68 1.14.08 1.74 1.17 1.74 1.17 1.02 1.75 2.67 1.24 3.32.95.1-.73.4-1.24.72-1.53-2.5-.29-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.17-3.02-.12-.29-.5-1.43.11-2.98 0 0 .96-.3 3.08 1.16a10.6 10.6 0 0 1 5.6 0c2.13-1.45 3.08-1.16 3.08-1.16.62 1.55.23 2.69.12 2.98.73.79 1.17 1.79 1.17 3.02 0 4.32-2.64 5.26-5.15 5.54.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.35c0-3 1.79-4.66 4.53-4.66 1.31 0 2.68.24 2.68.24v2.95h-1.51c-1.49 0-1.96.92-1.96 1.87V12h3.34l-.53 3.47h-2.81v8.38A12 12 0 0 0 24 12Z" />
    </svg>
  );
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-section">
        <div className="login-content">
          <BrandLogo />

          <div className="login-heading">
            <h1>Sign in</h1>
            <p>Welcome back! Please enter your details.</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-wrapper">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.7" />
                </svg>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="4" y="10" width="16" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <circle cx="12" cy="15.5" r="1" fill="currentColor" />
                </svg>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="remember-option">
                <input type="checkbox" name="remember" />
                <span>Remember me</span>
              </label>
              <a href="/forgot-password">Forgot password?</a>
            </div>

            <button
              type="submit"
              className="signin-button"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            {message && (
              <p className="form-message" role="status">
                {message}
              </p>
            )}
          </form>

          <div className="signup-text">
            <span>Don&apos;t have an account?</span>
            <a href="/signup">Sign up</a>
          </div>

          <div className="social-section">
            <p>Or continue with</p>
            <div className="social-buttons">
              <button
                type="button"
                aria-label="Continue with Google"
                onClick={() => setMessage("Google authentication will be added later.")}
              >
                <GoogleIcon />
              </button>
              <button
                type="button"
                aria-label="Continue with GitHub"
                onClick={() => setMessage("GitHub authentication will be added later.")}
              >
                <GithubIcon />
              </button>
              <button
                type="button"
                aria-label="Continue with Facebook"
                onClick={() => setMessage("Facebook authentication will be added later.")}
              >
                <FacebookIcon />
              </button>
            </div>
          </div>
        </div>
      </section>

      <aside className="welcome-panel">
        <div className="panel-decoration" aria-hidden="true">
          <svg viewBox="0 0 480 420" fill="none">
            <path d="M45 370 235 35 425 370H330L235 202 140 370H45Z" fill="#333333" />
            <path d="M235 35 425 370H330L235 202V35Z" fill="#202020" />
            <path d="M235 202 280 280H190L235 202Z" fill="#111111" />
          </svg>
        </div>

        <div className="diagonal-lines" aria-hidden="true">
          <span />
          <span />
        </div>

        <div className="welcome-content">
          <span className="panel-brand">HostelSplit</span>
          <h2>Expenses made simple. Friendships made easier.</h2>
          <p>
            Keep track of shared hostel expenses, split bills fairly,
            and know exactly who owes whom.
          </p>
          <p className="welcome-note">
            Spend less time calculating. Spend more time living.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-copy">
            <h3>Everything shared, always clear.</h3>
            <p>
              Manage group expenses, track balances and settle up
              without the awkward calculations.
            </p>
          </div>
          <div className="avatar-stack" aria-label="Hostel group members">
            <span>R</span>
            <span>A</span>
            <span>K</span>
            <span>+3</span>
          </div>
        </div>

        <div className="panel-footer">
          <span>Made for hostel life.</span>
          <span>Fair splits. Clear balances.</span>
        </div>
      </aside>
    </main>
  );
}
