
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  FiActivity,
  FiHome,
  FiUsers,
  FiCreditCard,
  FiDollarSign,
  FiCalendar,
  FiLogOut,
} from "react-icons/fi";

import api from "@/lib/api";

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const getLinkClass = (path: string) =>
    pathname === path
      ? "flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary"
      : "flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-background hover:text-foreground";

  // Logout current user
  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      await api.post("/auth/logout");

      // Remove protected page from navigation history
      router.replace("/login");
      router.refresh();
      setSidebarOpen(false);
    } catch (error) {
      console.error("Logout error:", error);
      setLogoutError("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300 lg:translate-x-0 ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* GymFlow Logo */}
      <div className="flex h-20 items-center gap-3 border-b border-border px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
          <FiActivity className="text-2xl text-background" />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-wide">GymFlow</h1>
          <p className="text-[10px] tracking-[0.2em] text-muted">
            MANAGEMENT SYSTEM
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="px-5 pt-8">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
          Workspace
        </p>

        <nav className="space-y-2">
          <Link
            href="/"
            className={getLinkClass("/")}
            onClick={() => setSidebarOpen(false)}
          >
            <FiHome size={18} />
            Overview
          </Link>

          <Link
            href="/trainers"
            className={getLinkClass("/trainers")}
            onClick={() => setSidebarOpen(false)}
          >
            <FiUsers size={18} />
            Trainers
          </Link>
        </nav>

        <p className="mb-4 mt-9 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
          Management
        </p>

        <nav className="space-y-2">
          <Link
            href="/memberships"
            className={getLinkClass("/memberships")}
            onClick={() => setSidebarOpen(false)}
          >
            <FiCreditCard size={18} />
            Memberships
          </Link>

          <Link
            href="/payments"
            className={getLinkClass("/payments")}
            onClick={() => setSidebarOpen(false)}
          >
            <FiDollarSign size={18} />
            Payments
          </Link>

          <Link
            href="/scheduling"
            className={getLinkClass("/scheduling")}
            onClick={() => setSidebarOpen(false)}
          >
            <FiCalendar size={18} />
            Scheduling
          </Link>
        </nav>
      </div>

      {/* Admin Profile */}
      <div className="mt-auto border-t border-border p-5">
        <div className="flex items-center gap-3 rounded-xl bg-background p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
            A
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold">Gym Admin</p>
            <p className="text-xs text-muted">Administrator</p>
          </div>

          <span className="ml-auto h-2 w-2 rounded-full bg-success" />
        </div>

        {/* Logout Error */}
        {logoutError && (
          <p className="mt-3 text-xs text-red-400">{logoutError}</p>
        )}

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-muted transition hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiLogOut size={18} />
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </aside>
  );
}
