"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/services/api";
import { getMyProfile } from "@/services/authService";
import type { ProfileUser } from "@/types/auth";
import {
  getMyAssignedMembers,
  getWorkoutPlans,
} from "@/services/workoutService";

export default function TrainerDashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [planCount, setPlanCount] = useState(0);

  // Starts as true because the dashboard loads as soon as the page mounts.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetches the dashboard data. State is only updated after the first
  // request starts, so this is safe to call directly from an effect.
  const fetchDashboard = useCallback(async () => {
    try {
      const profileResponse = await getMyProfile();
      const currentUser = profileResponse.user;

      if (currentUser.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (currentUser.role !== "trainer") {
        router.replace("/dashboard");
        return;
      }

      setUser(currentUser);

      const [membersResult, plansResult] = await Promise.allSettled([
        getMyAssignedMembers(),
        getWorkoutPlans(),
      ]);

      const errors: string[] = [];

      if (membersResult.status === "fulfilled") {
        setMemberCount(membersResult.value.count);
      } else {
        errors.push("Unable to load assigned members.");
      }

      if (plansResult.status === "fulfilled") {
        setPlanCount(plansResult.value.count);
      } else {
        errors.push("Unable to load workout plans.");
      }

      if (errors.length > 0) {
        setError(errors.join(" "));
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load trainer dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Used by the Retry / Try Again buttons.
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    await fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
  let active = true;

  const loadInitialDashboard = async () => {
    try {
      const profileResponse = await getMyProfile();
      if (!active) return;

      const currentUser = profileResponse.user;

      if (currentUser.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }

      if (currentUser.role !== "trainer") {
        router.replace("/dashboard");
        return;
      }

      setUser(currentUser);

      const [membersResult, plansResult] = await Promise.allSettled([
        getMyAssignedMembers(),
        getWorkoutPlans(),
      ]);

      if (!active) return;

      if (membersResult.status === "fulfilled") {
        setMemberCount(membersResult.value.count);
      }

      if (plansResult.status === "fulfilled") {
        setPlanCount(plansResult.value.count);
      }

      const errors: string[] = [];

      if (membersResult.status === "rejected") {
        errors.push("Unable to load assigned members.");
      }

      if (plansResult.status === "rejected") {
        errors.push("Unable to load workout plans.");
      }

      if (errors.length) setError(errors.join(" "));
    } catch (err) {
      if (!active) return;

      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load trainer dashboard."
      );
    } finally {
      if (active) setLoading(false);
    }
  };

  void loadInitialDashboard();

  return () => {
    active = false;
  };
}, [router]);
  const cards = [
    {
      title: "My Assigned Members",
      description:
        "View members assigned to you by the gym administrator.",
      count: memberCount,
      icon: "≡ƒæÑ",
      href: "/trainer/members",
      action: "View Members",
    },
    {
      title: "My Workout Plans",
      description:
        "Create, manage and update your personal workout plans.",
      count: planCount,
      icon: "≡ƒôï",
      href: "/trainer/workouts/plans",
      action: "Manage Plans",
    },
    {
      title: "Assign Workouts",
      description:
        "Assign workout plans to one or multiple members.",
      icon: "≡ƒÅï∩╕Å",
      href: "/trainer/workouts/assign",
      action: "Assign Workout",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="mt-4 text-sm text-muted">
            Preparing your trainer dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
        <p className="text-center text-sm text-red-400">
          {error || "Trainer dashboard unavailable."}
        </p>

        <button
          type="button"
          onClick={loadDashboard}
          className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="text-foreground">
      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={loadDashboard}
            className="rounded-lg border border-red-500/40 px-4 py-2 font-bold transition hover:bg-red-500/10"
          >
            Retry
          </button>
        </div>
      )}

      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface p-7 shadow-xl sm:p-10">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-primary/15 blur-3xl" />

        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-primary">
            <span className="h-2 w-2 rounded-full bg-primary" />
            Trainer Workspace
          </span>

          <h1 className="mt-6 text-3xl font-black leading-tight sm:text-5xl">
            Welcome back,
            <span className="mt-2 block text-primary">
              {user.name}!
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base">
            Manage your assigned members, create personalized
            workout plans, and help members stay consistent
            with their fitness goals.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/trainer/workouts/plans"
              className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-110"
            >
              Create Workout Plan
            </Link>

            <Link
              href="/trainer/workouts/assign"
              className="rounded-xl border border-border bg-background px-6 py-3 text-sm font-bold transition hover:border-primary hover:text-primary"
            >
              Assign Workout
            </Link>
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="mt-8">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Overview
          </p>

          <h2 className="mt-2 text-2xl font-bold">
            Your Workspace
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-muted">
                Assigned Members
              </p>
              <span className="text-2xl">≡ƒæÑ</span>
            </div>

            <p className="mt-4 text-4xl font-black text-teal-400">
              {memberCount}
            </p>

            <p className="mt-2 text-xs text-muted">
              Active members assigned to you
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-muted">
                My Workout Plans
              </p>
              <span className="text-2xl">≡ƒôï</span>
            </div>

            <p className="mt-4 text-4xl font-black text-primary">
              {planCount}
            </p>

            <p className="mt-2 text-xs text-muted">
              Workout plans created by you
            </p>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS */}
      <section className="mt-9">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Management
          </p>

          <h2 className="mt-2 text-2xl font-bold">
            Quick Access
          </h2>

          <p className="mt-1 text-sm text-muted">
            Manage your daily trainer activities.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-2xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl hover:shadow-primary/5"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-2xl">
                  {card.icon}
                </div>

                <span className="rounded-lg bg-background px-3 py-1.5 text-lg font-bold text-primary">
                  {card.count}
                </span>
              </div>

              <h3 className="mt-5 text-lg font-bold">
                {card.title}
              </h3>

              <p className="mt-2 min-h-12 text-sm leading-6 text-muted">
                {card.description}
              </p>

              <p className="mt-5 text-sm font-bold text-primary transition group-hover:translate-x-1">
                {card.action} ΓåÆ
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-10 border-t border-border py-7 text-center text-xs text-muted">
        ┬⌐ {new Date().getFullYear()} GYMFLOW. Trainer Portal.
      </footer>
    </div>
  );
}
