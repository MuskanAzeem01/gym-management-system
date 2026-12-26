"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError } from "@/services/api";
import { getMyProfile, logout } from "@/services/authService";
import type { ProfileUser } from "@/types/auth";
import NotificationBell from "@/components/NotificationBell";

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await getMyProfile();
        if (active) setUser(response.user);
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error ? err.message : "Unable to load dashboard."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed.");
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="mt-4 text-sm text-muted">
            Preparing your dashboard...
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <p className="text-sm text-red-400">
          {error || "Dashboard unavailable."}
        </p>
      </main>
    );
  }

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: "âŒ‚" },
    { href: "/dashboard/profile", label: "My Profile", icon: "â—‰" },
    { href: "/dashboard/attendance", label: "Attendance History", icon: "â–¤" },
    { href: "/dashboard/attendance/scan", label: "QR Attendance", icon: "â–¦" },
    { href: "/dashboard/workouts", label: "My Workouts", icon: "ðŸ‹ï¸" },
    { href: "/dashboard/progress", label: "My Progress", icon: "ðŸ“ˆ" },
  ];

  return (
    <main className="min-h-screen bg-background text-foreground">
      {menuOpen && (
        <>
          <button
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/70"
          />

          <aside className="fixed inset-y-0 left-0 z-50 flex w-71.25 flex-col border-r border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-6">
              <div>
                <p className="text-xl font-black tracking-[0.2em] text-primary">
                  GYMFLOW
                </p>
                <p className="mt-1 text-xs text-muted">Member workspace</p>
              </div>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-lg border border-border px-3 py-2 text-muted hover:border-primary hover:text-primary"
              >
                âœ•
              </button>
            </div>

            <div className="border-b border-border p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 font-bold text-primary">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{user.name}</p>
                  <p className="mt-1 text-xs capitalize text-teal-400">
                    {user.role}
                  </p>
                </div>
              </div>
            </div>

            <nav className="flex-1 space-y-2 p-4">
              <p className="px-3 pb-2 text-xs font-bold uppercase tracking-[0.18em] text-muted">
                Workspace
              </p>

              {links.map((link, index) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    index === 0
                      ? "border border-primary/20 bg-primary/10 text-primary"
                      : "text-muted hover:bg-background hover:text-foreground"
                  }`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-background text-lg">
                    {link.icon}
                  </span>
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="border-t border-border p-4">
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full rounded-xl border border-red-500/30 px-4 py-3 text-left text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                {loggingOut ? "Logging out..." : "â†ª  Logout"}
              </button>
            </div>
          </aside>
        </>
      )}

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-4 shadow-lg sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-xl border border-border text-muted transition hover:border-primary hover:bg-primary/10 hover:text-primary"
            >
              <span className="h-0.5 w-5 rounded bg-current" />
              <span className="h-0.5 w-5 rounded bg-current" />
              <span className="h-0.5 w-5 rounded bg-current" />
            </button>

            <div>
              <p className="text-xs font-black tracking-[0.2em] text-primary">
                GYMFLOW
              </p>
              <p className="text-sm font-bold">Member Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />

            <Link
              href="/dashboard/profile"
              className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 transition hover:border-primary hover:bg-primary/10"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-sm font-semibold sm:inline">
                Profile
              </span>
            </Link>
          </div>
        </header>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        <section
          className="relative mt-7 min-h-85 overflow-hidden rounded-3xl border border-border bg-cover bg-center shadow-2xl sm:min-h-97.5"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(15,19,24,0.97) 0%, rgba(15,19,24,0.86) 48%, rgba(15,19,24,0.32) 100%), url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1800&q=85')",
          }}
        >
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex min-h-85 items-center px-6 py-10 sm:min-h-97.5 sm:px-10 lg:px-14">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-orange-300">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Your fitness journey starts here
              </span>

              <h1 className="mt-6 text-3xl font-black leading-tight sm:text-5xl">
                Welcome back,
                <span className="mt-2 block text-primary">{user.name}!</span>
              </h1>

              <p className="mt-5 max-w-lg text-sm leading-7 text-gray-300 sm:text-base">
                Stay consistent, keep moving, and make every workout count.
                Your fitness workspace is ready.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/dashboard/attendance/scan"
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  Scan QR for Attendance
                </Link>
                <Link
                  href="/dashboard/workouts"
                  className="rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  View My Workouts
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-9">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Your workspace
            </p>
            <h2 className="mt-2 text-2xl font-bold">Quick Access</h2>
            <p className="mt-1 text-sm text-muted">
              Everything you need, in one place.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/dashboard/profile"
              className="group rounded-2xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl hover:shadow-primary/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-2xl text-primary">
                â—‰
              </div>
              <h3 className="mt-5 text-lg font-bold">My Profile</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                View and update your personal account information.
              </p>
              <p className="mt-5 text-sm font-bold text-primary transition group-hover:translate-x-1">
                Manage Profile â†’
              </p>
            </Link>

            <Link
              href="/dashboard/attendance"
              className="group rounded-2xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-teal-400/50 hover:shadow-xl hover:shadow-teal-500/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-400/10 text-2xl text-teal-400">
                â–¤
              </div>
              <h3 className="mt-5 text-lg font-bold">Attendance History</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Check your previous gym visits and attendance records.
              </p>
              <p className="mt-5 text-sm font-bold text-teal-400 transition group-hover:translate-x-1">
                View History â†’
              </p>
            </Link>

            <Link
              href="/dashboard/attendance/scan"
              className="group rounded-2xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-xl hover:shadow-violet-500/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-400/10 text-2xl text-violet-400">
                â–¦
              </div>
              <h3 className="mt-5 text-lg font-bold">QR Check-in</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Open the QR scanner to mark your gym attendance.
              </p>
              <p className="mt-5 text-sm font-bold text-violet-400 transition group-hover:translate-x-1">
                Open Scanner â†’
              </p>
            </Link>

            <Link
              href="/dashboard/workouts"
              className="group rounded-2xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl hover:shadow-primary/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-2xl text-primary">
                ðŸ‹ï¸
              </div>
              <h3 className="mt-5 text-lg font-bold">My Workouts</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                View assigned workout plans, exercise instructions, and track
                completed workouts.
              </p>
              <p className="mt-5 text-sm font-bold text-primary transition group-hover:translate-x-1">
                View Workouts â†’
              </p>
            </Link>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-400">
                Stay consistent
              </p>
              <h2 className="mt-2 text-xl font-bold">
                Small steps. Stronger you.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                Build a routine, show up regularly, and keep working towards
                your fitness goals.
              </p>
            </div>
            <div className="text-5xl" aria-hidden="true">
              ðŸ‹ï¸
            </div>
          </div>
        </section>

        <footer className="py-8 text-center text-xs text-muted">
          Â© {new Date().getFullYear()} GYMFLOW. Member Portal.
        </footer>
      </div>
    </main>
  );
}