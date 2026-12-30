
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/services/api";
import {
    getMyTrainerClasses,
    type TrainerGymClass,
} from "@/services/gymClassService";

const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

const getStatusStyle = (status: string) => {
    switch (status) {
        case "Scheduled":
            return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
        case "Completed":
            return "bg-blue-500/10 text-blue-400 border-blue-500/20";
        case "Cancelled":
            return "bg-red-500/10 text-red-400 border-red-500/20";
        default:
            return "bg-gray-500/10 text-gray-400 border-gray-500/20";
    }
};

export default function TrainerClassesPage() {
    const router = useRouter();

    const [classes, setClasses] = useState<TrainerGymClass[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchClasses = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getMyTrainerClasses();

            setClasses(response.data || []);
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                router.replace("/login");
                return;
            }

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load your assigned classes."
            );
        } finally {
            setLoading(false);
        }
    }, [router]);

    useEffect(() => {
    let cancelled = false;

    const loadInitialClasses = async () => {
        try {
            const response = await getMyTrainerClasses();

            if (!cancelled) {
                setClasses(response.data || []);
            }
        } catch (err) {
            if (cancelled) return;

            if (err instanceof ApiError && err.status === 401) {
                router.replace("/login");
                return;
            }

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load your assigned classes."
            );
        } finally {
            if (!cancelled) {
                setLoading(false);
            }
        }
    };

    void loadInitialClasses();

    return () => {
        cancelled = true;
    };
}, [router]);

    const scheduledCount = classes.filter(
        (item) => item.status === "Scheduled"
    ).length;

    const completedCount = classes.filter(
        (item) => item.status === "Completed"
    ).length;

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
                    <p className="mt-4 text-sm text-muted">
                        Loading your classes...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 text-foreground">
            {/* HEADER */}
            <section className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                        Trainer Workspace
                    </p>

                    <h1 className="mt-2 text-3xl font-black sm:text-4xl">
                        My Classes
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        View your gym classes assigned by the administrator.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={fetchClasses}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-bold transition hover:border-primary hover:text-primary disabled:opacity-50"
                >
                    <span>↻</span>
                    Refresh
                </button>
            </section>

            {/* ERROR */}
            {error && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
                >
                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={fetchClasses}
                        className="rounded-lg border border-red-500/40 px-4 py-2 font-bold hover:bg-red-500/10"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* STATISTICS */}
            <section className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-border bg-surface p-5">
                    <p className="text-sm font-semibold text-muted">
                        Total Assigned Classes
                    </p>
                    <p className="mt-3 text-3xl font-black text-primary">
                        {classes.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-border bg-surface p-5">
                    <p className="text-sm font-semibold text-muted">
                        Scheduled Classes
                    </p>
                    <p className="mt-3 text-3xl font-black text-emerald-400">
                        {scheduledCount}
                    </p>
                </div>

                <div className="rounded-2xl border border-border bg-surface p-5">
                    <p className="text-sm font-semibold text-muted">
                        Completed Classes
                    </p>
                    <p className="mt-3 text-3xl font-black text-blue-400">
                        {completedCount}
                    </p>
                </div>
            </section>

            {/* CLASS LIST */}
            <section>
                <div className="mb-5">
                    <h2 className="text-xl font-bold">
                        Assigned Class Schedule
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        Your classes are displayed in date and time order.
                    </p>
                </div>

                {classes.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
                        <div className="text-4xl">🏋️</div>

                        <h3 className="mt-4 text-lg font-bold">
                            No Classes Assigned
                        </h3>

                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                            You do not have any gym classes assigned yet.
                            Classes assigned to you by the administrator
                            will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 lg:grid-cols-2">
                        {classes.map((gymClass) => {
                            const bookedCount = gymClass.bookedCount || 0;
                            const capacity = gymClass.capacity || 0;

                            const bookingPercentage = capacity > 0
                                ? Math.min(
                                    (bookedCount / capacity) * 100,
                                    100
                                )
                                : 0;

                            return (
                                <article
                                    key={gymClass._id}
                                    className="rounded-2xl border border-border bg-surface p-5 transition hover:border-primary/50 sm:p-6"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
                                                {gymClass.category}
                                            </span>

                                            <h3 className="mt-4 text-xl font-bold">
                                                {gymClass.name}
                                            </h3>
                                        </div>

                                        <span
                                            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusStyle(gymClass.status)}`}
                                        >
                                            {gymClass.status}
                                        </span>
                                    </div>

                                    {gymClass.description && (
                                        <p className="mt-3 text-sm leading-6 text-muted">
                                            {gymClass.description}
                                        </p>
                                    )}

                                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                        <div className="rounded-xl bg-background p-3">
                                            <p className="text-xs text-muted">
                                                Date
                                            </p>
                                            <p className="mt-1 text-sm font-semibold">
                                                {formatDate(gymClass.date)}
                                            </p>
                                        </div>

                                        <div className="rounded-xl bg-background p-3">
                                            <p className="text-xs text-muted">
                                                Start Time
                                            </p>
                                            <p className="mt-1 text-sm font-semibold">
                                                {gymClass.startTime}
                                            </p>
                                        </div>

                                        <div className="rounded-xl bg-background p-3">
                                            <p className="text-xs text-muted">
                                                Duration
                                            </p>
                                            <p className="mt-1 text-sm font-semibold">
                                                {gymClass.duration} minutes
                                            </p>
                                        </div>

                                        <div className="rounded-xl bg-background p-3">
                                            <p className="text-xs text-muted">
                                                Trainer
                                            </p>
                                            <p className="mt-1 text-sm font-semibold">
                                                {gymClass.trainer?.fullName || "You"}
                                            </p>
                                        </div>
                                    </div>

                                    {/* BOOKING CAPACITY */}
                                    <div className="mt-6">
                                        <div className="mb-2 flex items-center justify-between gap-3">
                                            <p className="text-sm font-semibold">
                                                Booked Members
                                            </p>

                                            <p className="text-sm font-bold text-primary">
                                                {bookedCount} / {capacity}
                                            </p>
                                        </div>

                                        <div className="h-2 overflow-hidden rounded-full bg-background">
                                            <div
                                                className="h-full rounded-full bg-primary transition-all"
                                                style={{
                                                    width: `${bookingPercentage}%`,
                                                }}
                                            />
                                        </div>

                                        <p className="mt-2 text-xs text-muted">
                                            {Math.max(capacity - bookedCount, 0)}{" "}
                                            available seats
                                        </p>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
