
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ApiError } from "@/services/api";
import { getMyProfile, logout } from "@/services/authService";

import {
  getMyMemberships,
  hasActiveMembership,
} from "@/services/membershipService";

import type { ProfileUser } from "@/types/auth";

export default function AccountPage() {
  const router = useRouter();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  // =====================================
  // LOAD ACCOUNT
  // =====================================

  useEffect(() => {
    let active = true;

    const loadAccount = async () => {
      try {
        const response = await getMyProfile();

        if (!active) return;

        const currentUser = response.user;

        // ADMIN
        if (currentUser.role === "admin") {
          router.replace("/admin/dashboard");
          return;
        }

        // TRAINER
        if (currentUser.role === "trainer") {
          router.replace("/trainer");
          return;
        }

        // NORMAL USER
        // Regular users should stay on the homepage.
        if (currentUser.role === "user") {
          router.replace("/");
          return;
        }

        // Only members can continue on this page.
        if (currentUser.role !== "member") {
          router.replace("/login");
          return;
        }

        // Check membership for existing members.
        if (!currentUser.id) {
          setUser(currentUser);
          return;
        }

        const membershipResponse =
          await getMyMemberships(currentUser.id);

        if (!active) return;

        const activeMembership =
          membershipResponse.success &&
          hasActiveMembership(
            membershipResponse.memberships
          );

        // Active members should use their portal.
        if (activeMembership) {
          router.replace("/dashboard");
          return;
        }

        // Expired/cancelled members can access
        // their account and renew their membership.
        setUser(currentUser);

      } catch (err) {
        if (!active) return;

        if (
          err instanceof ApiError &&
          err.status === 401
        ) {
          router.replace("/login");
          return;
        }

        console.error("Account loading error:", err);
        setError("Unable to load your account. Please try again.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAccount();

    return () => {
      active = false;
    };
  }, [router]);

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setError("");

      await logout();

      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to logout. Please try again.");
      setLoggingOut(false);
    }
  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted">
          Loading your account...
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-red-400">
          {error || "Unable to load your account."}
        </p>
      </main>
    );
  }

  // =====================================
  // ACCOUNT PAGE
  // =====================================

  const isExistingMember = user.role === "member";

  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* HEADER */}

      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/"
            className="text-2xl font-bold tracking-tight"
          >
            Gym<span className="text-primary">Flow</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50"
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>

        </div>
      </header>

      {/* MAIN */}

      <div className="mx-auto max-w-7xl px-6 py-12">

        {/* WELCOME */}

        <section className="rounded-3xl border border-border bg-surface p-8 sm:p-12">

          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Personal Account
          </p>

          <h1 className="text-3xl font-bold sm:text-4xl">
            Welcome, {user.name}!
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            Your previous membership is not currently active.
            Explore available plans to renew your membership.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">

            <Link
              href="/#plans"
              className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white transition hover:brightness-110"
            >
              Renew Membership
            </Link>

            <Link
              href="/"
              className="rounded-xl border border-border px-6 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary"
            >
              Visit Homepage
            </Link>

          </div>

        </section>

        {/* ACCOUNT INFORMATION */}

        <section className="mt-8 grid gap-6 md:grid-cols-2">

          <div className="rounded-2xl border border-border bg-surface p-6">

            <h2 className="text-lg font-bold">
              Account Information
            </h2>

            <div className="mt-5 space-y-4">

              <div>
                <p className="text-xs text-muted">
                  Full Name
                </p>
                <p className="mt-1 font-medium">
                  {user.name}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Email Address
                </p>
                <p className="mt-1 break-all font-medium">
                  {user.email}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Phone Number
                </p>
                <p className="mt-1 font-medium">
                  {user.phone || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Account Type
                </p>
                <p className="mt-1 font-medium capitalize">
                  {user.role}
                </p>
              </div>

            </div>
          </div>

          {/* MEMBERSHIP INFORMATION */}

          <div className="rounded-2xl border border-border bg-surface p-6">

            <h2 className="text-lg font-bold">
              Membership
            </h2>

            <p className="mt-3 text-sm leading-7 text-muted">
              Your account and membership history are preserved.
              Select an available plan to renew your membership.
            </p>

            <Link
              href="/#plans"
              className="mt-6 inline-flex text-sm font-bold text-primary hover:underline"
            >
              View renewal plans →
            </Link>

          </div>

        </section>

        {/* ERROR */}

        {error && (
          <p
            role="alert"
            className="mt-5 text-sm text-red-400"
          >
            {error}
          </p>
        )}

      </div>
    </main>
  );
}
