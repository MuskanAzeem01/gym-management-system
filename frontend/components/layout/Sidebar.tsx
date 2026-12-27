
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { FiActivity, FiLogOut } from "react-icons/fi";

import api from "@/lib/api";
import { sidebarConfig } from "./sidebarConfig";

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

  // Fetch logged-in user profile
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

    void fetchUser();

    return () => {
      isMounted = false;
    };
  }, []);

  // Determine current user role
  const fallbackRole = pathname.startsWith("/member-")
  ? "member"
  : pathname === "/trainer" || pathname.startsWith("/trainer/")
    ? "trainer"
    : "admin";

  const role = (user?.role || fallbackRole).toLowerCase();

  // Get navigation links according to role
  const navigationLinks = sidebarConfig[role] || sidebarConfig.admin;

  const isMemberPortal = role === "member";

  // Active navigation styling
  const getLinkClass = (href: string) => {
    const path = href.split("#")[0];

    const isActive =
      pathname === path ||
      (path !== "/" && pathname.startsWith(`${path}/`));

    return isActive
      ? "flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary"
      : "flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-background hover:text-foreground";
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // Logout functionality
  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      await api.post("/auth/logout");

      setSidebarOpen(false);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      setLogoutError("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  // User display information
  const displayName =
    user?.name ||
    user?.fullName ||
    user?.email?.split("@")[0] ||
    (isMemberPortal ? "Member" : "Gym Staff");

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
      {/* Logo */}
      <div className="flex h-20 items-center gap-3 border-b border-border px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
          <FiActivity className="text-2xl text-background" />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-wide">GymFlow</h1>
          <p className="text-[10px] tracking-[0.2em] text-muted">
            {isMemberPortal
              ? "MEMBER PORTAL"
              : role === "trainer"
                ? "TRAINER PORTAL"
                : "ADMIN PORTAL"}
          </p>
        </div>
      </div>

      {/* Role-based Navigation */}
      <div className="px-5 pt-8">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
          {isMemberPortal
            ? "Member Workspace"
            : role === "trainer"
              ? "Trainer Workspace"
              : "Admin Workspace"}
        </p>

        <nav className="space-y-2">
          {navigationLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={getLinkClass(item.href)}
                onClick={closeSidebar}
              >
                <Icon size={18} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile and Logout */}
      <div className="mt-auto border-t border-border p-5">
        <div className="flex items-center gap-3 rounded-xl bg-background p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
            {initials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {displayName}
            </p>

            <p className="text-xs capitalize text-muted">
              {role}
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
