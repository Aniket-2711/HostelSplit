
import { Suspense, type ReactNode } from "react";
import Sidebar from "./dashboard/Sidebar";
import "../dashboard/dashboard.css";
import "../groups/groups.css";

export default function Shell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="dashboard-page">
      <div className="dashboard-container">
        <Suspense fallback={<div className="sidebar-loading" />}>
          <Sidebar />
        </Suspense>

        <section className="dashboard-main">
          <header className="app-topbar">
            <div className="topbar-title">
              <div className="topbar-brand">
                <span className="topbar-brand-dot" />
                HOSTELSPLIT
                <span className="topbar-brand-divider">/</span>
                WORKSPACE
              </div>

              <h1>{title}</h1>

              <p className="topbar-subtitle">
                Manage your groups and shared expenses with ease.
              </p>
            </div>

            <div className="topbar-right">
              <div className="topbar-tagline">
                <strong>Split smarter.</strong>
                <span>Live better, together.</span>
              </div>

              <div className="topbar-logo" title="HostelSplit">
                H
              </div>
            </div>
          </header>

          <div className="shell-content">{children}</div>
        </section>
      </div>
    </main>
  );
}
