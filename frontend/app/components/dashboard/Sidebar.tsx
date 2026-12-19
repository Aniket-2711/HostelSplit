"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import "./Sidebar.css";

const navigationItems = [
  { name: "Dashboard", href: "/dashboard", icon: "⌂" },
  { name: "Groups", href: "/groups", icon: "◫" },
  { name: "Invite", href: "/invite", icon: "＋" },
  { name: "Settings", href: "/settings", icon: "⚙" },
];

export default function Sidebar() {
  const [name, setName] = useState("Loading...");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setName(user.user_metadata?.full_name || user.email?.split("@")[0] || "User");
        setEmail(user.email || "");
      }
    }
    loadUser();
  }, [supabase]);

  async function handleLogout() {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Logout error:", error.message);
      setLoading(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="sidebar-logo" aria-label="HostelSplit dashboard">
        <span className="logo-symbol">H</span>
        <span className="logo-word">Hostel<span>Split</span></span>
      </Link>

      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-navigation" aria-label="Main navigation">
        {navigationItems.map((item) => {
          const active = item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link key={item.name} href={item.href} className={`sidebar-link${active ? " active" : ""}`}>
              <span className="sidebar-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.name}</span>
              {active && <span className="nav-active-dot" />}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <span className="tip-icon">✦</span>
          <p><strong>Keep it fair.</strong><br />Clear splits make better roommates.</p>
        </div>
        <button type="button" className="sidebar-link logout-link" onClick={handleLogout} disabled={loading}>
          <span className="sidebar-icon" aria-hidden="true">↪</span>
          <span>{loading ? "Logging out..." : "Log out"}</span>
        </button>
        <div className="sidebar-profile">
          <div className="profile-avatar">{name.charAt(0).toUpperCase()}</div>
          <div className="profile-details">
            <p className="profile-name">{name}</p>
            <p className="profile-email">{email}</p>
          </div>
          <span className="profile-menu-mark">•••</span>
        </div>
      </div>
    </aside>
  );
}
