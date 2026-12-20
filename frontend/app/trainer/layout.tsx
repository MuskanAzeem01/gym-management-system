
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ApiError } from "@/services/api";
import { getMyProfile, logout } from "@/services/authService";
import type { ProfileUser } from "@/types/auth";

const navigation = [
  {
    label: "Dashboard",
    href: "/trainer",
    description: "Trainer overview",
    icon: "⌂",
  },
  {
    label: "My Members",
    href: "/trainer/members",
    description: "View assigned members",
    icon: "♙",
  },
  {
  label: "Member Progress",
  href: "/trainer/progress",
  description: "Track assigned members",
  icon: "📈",
  },
  {
    label: "Workout Plans",
    href: "/trainer/workouts/plans",
    description: "Create and manage plans",
    icon: "✦",
  },
  {
    label: "Assign Workouts",
    href: "/trainer/workouts/assign",
    description: "Assign plans to members",
    icon: "↗",
  },
];

function isNavActive(pathname: string, href: string) {
  if (href === "/trainer") {
    return pathname === "/trainer";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

type TrainerSidebarContentProps = {
  user: ProfileUser;
  pathname: string;
  onLogout: () => void;
  loggingOut: boolean;
  logoutError: string;
};

function TrainerSidebarContent({
  user,
  pathname,
  onLogout,
  loggingOut,
  logoutError,
}: TrainerSidebarContentProps) {
  return (
    <>
      {/* BRAND */}
      <div className="shrink-0 border-b border-border px-6 py-6">
        <Link href="/trainer" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-xl font-black text-white shadow-lg shadow-primary/20">
            G
          </span>

          <span>
            <span className="block text-xl font-black tracking-wide">
              GYM<span className="text-primary">FLOW</span>
            </span>

            <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
              Trainer workspace
            </span>
          </span>
        </Link>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 space-y-2 overflow-y-auto p-4">
        <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
          Trainer Navigation
        </p>

        {navigation.map((item) => {
          const active = isNavActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-xl border px-3 py-3 transition duration-200 ${
                active
                  ? "border-primary/20 bg-primary/10 text-primary"
                  : "border-transparent text-muted hover:border-border hover:bg-background hover:text-foreground"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl transition ${
                  active
                    ? "bg-primary text-white"
                    : "bg-background text-muted group-hover:text-primary"
                }`}
              >
                {item.icon}
              </span>

              <span className="min-w-0">
                <span className="block text-sm font-bold">
                  {item.label}
                </span>

                <span className="mt-1 block text-xs text-muted">
                  {item.description}
                </span>
              </span>

              {active && (
                <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* USER PROFILE AND LOGOUT */}
      <div className="shrink-0 border-t border-border p-4">
        <div className="rounded-xl border border-border bg-background p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 font-bold text-primary">
              {user.name?.charAt(0).toUpperCase() || "T"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {user.name}
              </p>

              <p className="mt-1 truncate text-xs text-muted">
                {user.email}
              </p>
            </div>
          </div>

          <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-teal-400">
            Trainer
          </p>

          {logoutError && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400"
            >
              {logoutError}
            </p>
          )}

          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>↪</span>
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>
    </>
  );
}

function TrainerLayoutContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const verifyTrainer = useCallback(async () => {
    try {
      setLoading(true);
      setAuthError("");

      const response = await getMyProfile();
      const currentUser = response.user;

      if (currentUser.role !== "trainer") {
        if (currentUser.role === "admin") {
          router.replace("/admin/dashboard");
        } else {
          router.replace("/dashboard");
        }

        return;
      }

      setUser(currentUser);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace("/login");
        return;
      }

      setAuthError(
        error instanceof Error
          ? error.message
          : "Unable to verify trainer access."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void verifyTrainer();
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [verifyTrainer]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMobileMenuOpen(false);
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Logout failed. Please try again."
      );

      setLoggingOut(false);
    }
  };

  const currentPage =
    [...navigation]
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) => isNavActive(pathname, item.href))?.label ||
    "Trainer Portal";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />

          <p className="mt-4 text-sm text-muted">
            Verifying trainer access...
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-foreground">
        <p className="text-center text-sm text-red-400">
          {authError || "Trainer access unavailable."}
        </p>

        <button
          type="button"
          onClick={verifyTrainer}
          className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
        >
          Try Again
        </button>
      </main>
    );
  }

  const sidebarProps = {
    user,
    pathname,
    onLogout: handleLogout,
    loggingOut,
    logoutError,
  };

  return (
    <div className="min-h-screen bg-background text-foreground md:flex">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-border bg-surface md:sticky md:top-0 md:flex md:h-screen">
        <TrainerSidebarContent {...sidebarProps} />
      </aside>

      {/* MOBILE NAVIGATION */}
      {mobileMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/70 md:hidden"
          />

          <aside
            id="trainer-mobile-navigation"
            className="fixed inset-y-0 left-0 z-50 flex w-[285px] flex-col border-r border-border bg-surface shadow-2xl md:hidden"
          >
            <div className="flex items-center justify-end px-4 pt-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-lg border border-border px-3 py-2 text-muted hover:border-primary hover:text-primary"
              >
                ✕
              </button>
            </div>

            <TrainerSidebarContent {...sidebarProps} />
          </aside>
        </>
      )}

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              aria-controls="trainer-mobile-navigation"
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-border text-muted transition hover:border-primary hover:text-primary md:hidden"
            >
              <span className="h-0.5 w-5 rounded bg-current" />
              <span className="h-0.5 w-5 rounded bg-current" />
              <span className="h-0.5 w-5 rounded bg-current" />
            </button>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                GYMFLOW / TRAINER
              </p>

              <h1 className="mt-1 text-lg font-bold sm:text-xl">
                {currentPage}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-success/20 bg-success/10 px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-success" />

            <span className="text-xs font-bold text-success">
              Trainer
            </span>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function TrainerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted">
            Loading trainer portal...
          </p>
        </main>
      }
    >
      <TrainerLayoutContent>
        {children}
      </TrainerLayoutContent>
    </Suspense>
  );
}
