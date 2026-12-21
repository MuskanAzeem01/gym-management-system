
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  FiActivity,
  FiHome,
  FiUsers,
  FiCreditCard,
  FiDollarSign,
  FiCalendar,
  FiLogOut,
  FiBookOpen,
  FiUser,
  FiTarget,
} from "react-icons/fi";

import api from "@/lib/api";

interface UserProfile {
  name?: string;
  fullName?: string;
  email?: string;
  role?: string;
}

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
  const [user, setUser] = useState<UserProfile | null>(null);

  const isMemberPortal = pathname.startsWith("/member-");

  useEffect(() => {
    let isMounted = true;

    const fetchUser = async () => {
      try {
        const response = await api.get("/auth/me");

        const payload = response.data;

        const userData =
          payload.user ||
          payload.data?.user ||
          payload.data ||
          payload;

        if (isMounted) {
          setUser(userData);
        }
      } catch (error) {
        console.error("Unable to load sidebar user:", error);
      }
    };

    fetchUser();

    return () => {
      isMounted = false;
    };
  }, []);

  const getLinkClass = (path: string) =>
    pathname === path
      ? "flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary"
      : "flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-background hover:text-foreground";

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      await api.post("/auth/logout");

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

  const displayName =
    user?.name ||
    user?.fullName ||
    user?.email?.split("@")[0] ||
    (isMemberPortal ? "Member" : "Gym Admin");

  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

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
            {isMemberPortal ? "MEMBER PORTAL" : "GYM PORTAL"}
          </p>
        </div>
      </div>

      {/* MEMBER NAVIGATION */}
      {isMemberPortal ? (
        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
            Member Workspace
          </p>

          <nav className="space-y-2">
            <Link
              href="/member-booking"
              className={getLinkClass("/member-booking")}
              onClick={closeSidebar}
            >
              <FiHome size={18} />
              My Dashboard
            </Link>

            <Link
              href="/member-booking#classes"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-background hover:text-foreground"
              onClick={closeSidebar}
            >
              <FiCalendar size={18} />
              Browse Classes
            </Link>

            <Link
              href="/member-booking#my-bookings"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-background hover:text-foreground"
              onClick={closeSidebar}
            >
              <FiBookOpen size={18} />
              My Bookings
            </Link>

            <Link
              href="/member-nutrition"
              className={getLinkClass("/member-nutrition")}
              onClick={closeSidebar}
            >
              <FiTarget size={18} />
              My Nutrition
            </Link>

            <Link
              href="/member-booking#profile"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-background hover:text-foreground"
              onClick={closeSidebar}
            >
              <FiUser size={18} />
              My Profile
            </Link>
          </nav>
        </div>
      ) : (
        /* ADMIN / TRAINER NAVIGATION */
        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
            Workspace
          </p>

          <nav className="space-y-2">
            <Link
              href="/"
              className={getLinkClass("/")}
              onClick={closeSidebar}
            >
              <FiHome size={18} />
              Overview
            </Link>

            <Link
              href="/trainers"
              className={getLinkClass("/trainers")}
              onClick={closeSidebar}
            >
              <FiUsers size={18} />
              Trainers
            </Link>

            <Link
              href="/nutrition"
              className={getLinkClass("/nutrition")}
              onClick={closeSidebar}
            >
              <FiTarget size={18} />
              Nutrition
            </Link>
          </nav>

          <p className="mb-4 mt-9 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
            Management
          </p>

          <nav className="space-y-2">
            <Link
              href="/memberships"
              className={getLinkClass("/memberships")}
              onClick={closeSidebar}
            >
              <FiCreditCard size={18} />
              Memberships
            </Link>

            <Link
              href="/payments"
              className={getLinkClass("/payments")}
              onClick={closeSidebar}
            >
              <FiDollarSign size={18} />
              Payments
            </Link>

            <Link
              href="/booking"
              className={getLinkClass("/booking")}
              onClick={closeSidebar}
            >
              <FiCalendar size={18} />
              Bookings
            </Link>
          </nav>
        </div>
      )}

      {/* USER PROFILE AND LOGOUT */}
      <div className="mt-auto border-t border-border p-5">
        <div className="flex items-center gap-3 rounded-xl bg-background p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
            {initials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {displayName}
            </p>

            <p className="text-xs text-muted">
              {isMemberPortal
                ? "Member"
                : user?.role || "Gym Staff"}
            </p>
          </div>

          <span className="ml-auto h-2 w-2 rounded-full bg-success" />
        </div>

        {logoutError && (
          <p className="mt-3 text-xs text-red-400">
            {logoutError}
          </p>
        )}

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
