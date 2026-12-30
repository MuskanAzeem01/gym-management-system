
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiArrowLeft,
  FiCalendar,
  FiClock,
  FiMapPin,
  FiXCircle,
  FiRefreshCw,
  FiArrowRight,
} from "react-icons/fi";

import {
  getMyBookings,
  cancelMyBooking,
  type Booking,
  type GymClass,
} from "@/lib/bookingApi";

export default function MyBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyBookings();

      setBookings(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your bookings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchBookings = async () => {
      try {
        setError("");

        const response = await getMyBookings();

        if (!cancelled) {
          setBookings(
            Array.isArray(response.data) ? response.data : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your bookings."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchBookings();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCancel = async (bookingId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this class booking?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(bookingId);
      setError("");
      setSuccess("");

      await cancelMyBooking(bookingId);

      setSuccess("Your booking has been cancelled successfully.");
      await loadBookings();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel booking."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const getClass = (booking: Booking): GymClass | null => {
    if (typeof booking.gymClass === "string") {
      return null;
    }

    return booking.gymClass;
  };

  const formatDate = (date: string) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const activeBookings = bookings.filter(
    (booking) => booking.status === "Booked"
  );

  const cancelledBookings = bookings.filter(
    (booking) => booking.status === "Cancelled"
  );

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        {/* Page Header */}
        <header className="mb-8 flex flex-col justify-between gap-5 rounded-2xl border border-border bg-surface px-5 py-6 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              aria-label="Back to dashboard"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition hover:border-primary hover:text-primary"
            >
              <FiArrowLeft size={21} />
            </button>

            <div>
              <p className="mb-1 text-xs font-extrabold tracking-[0.16em] text-primary">
                GYMFLOW
              </p>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                My Bookings
              </h1>

              <p className="mt-1 text-sm text-muted">
                View and manage your gym class reservations.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadBookings()}
            disabled={loading}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiRefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Bookings
          </button>
        </header>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-400"
          >
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-surface py-32">
            <div className="text-center">
              <FiRefreshCw className="mx-auto animate-spin text-3xl text-primary" />
              <p className="mt-4 text-sm text-muted">
                Loading your bookings...
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Booking Summary */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-surface p-5">
                <p className="text-sm text-muted">
                  Active Bookings
                </p>

                <p className="mt-2 text-3xl font-black text-primary">
                  {activeBookings.length}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-5">
                <p className="text-sm text-muted">
                  Cancelled Bookings
                </p>

                <p className="mt-2 text-3xl font-black">
                  {cancelledBookings.length}
                </p>
              </div>
            </div>

            {/* Active Reservations */}
            <div className="mb-10">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">
                  Active Reservations
                </h2>

                <Link
                  href="/dashboard/classes"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  Explore Classes
                  <FiArrowRight />
                </Link>
              </div>

              {activeBookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-10 text-center">
                  <FiCalendar className="mx-auto text-4xl text-primary" />

                  <h3 className="mt-4 font-bold">
                    No active bookings
                  </h3>

                  <p className="mt-2 text-sm text-muted">
                    You have not booked any gym classes yet.
                  </p>

                  <Link
                    href="/dashboard/classes"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
                  >
                    Browse Classes
                    <FiArrowRight />
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {activeBookings.map((booking) => {
                    const gymClass = getClass(booking);

                    return (
                      <article
                        key={booking._id}
                        className="rounded-2xl border border-border bg-surface p-5 transition hover:border-primary/40"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-bold">
                              {gymClass?.name || "Gym Class"}
                            </h3>

                            <p className="mt-1 text-xs text-primary">
                              {gymClass?.category || "General"}
                            </p>
                          </div>

                          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                            Booked
                          </span>
                        </div>

                        {gymClass?.description && (
                          <p className="mt-3 text-sm leading-6 text-muted">
                            {gymClass.description}
                          </p>
                        )}

                        <div className="mt-5 space-y-3 border-t border-border pt-4">
                          <div className="flex items-center gap-3 text-sm text-muted">
                            <FiCalendar className="shrink-0 text-primary" />
                            {gymClass?.date
                              ? formatDate(gymClass.date)
                              : "Date unavailable"}
                          </div>

                          <div className="flex items-center gap-3 text-sm text-muted">
                            <FiClock className="shrink-0 text-primary" />
                            {gymClass?.startTime || "Time unavailable"}
                          </div>

                          {gymClass?.duration && (
                            <div className="flex items-center gap-3 text-sm text-muted">
                              <FiClock className="shrink-0 text-primary" />
                              {gymClass.duration} minutes
                            </div>
                          )}

                          <div className="flex items-center gap-3 text-sm text-muted">
                            <FiMapPin className="shrink-0 text-primary" />
                            {typeof gymClass?.trainer === "object"
                              ? gymClass.trainer.fullName
                              : "Trainer"}
                          </div>
                        </div>

                        <div className="mt-5 border-t border-border pt-4">
                          <p className="mb-3 text-xs text-muted">
                            Booked on: {formatDate(booking.bookingDate)}
                          </p>

                          <button
                            type="button"
                            onClick={() => handleCancel(booking._id)}
                            disabled={cancellingId === booking._id}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <FiXCircle />

                            {cancellingId === booking._id
                              ? "Cancelling..."
                              : "Cancel Booking"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cancelled Reservations */}
            <div>
              <h2 className="mb-5 text-xl font-bold">
                Cancelled Reservations
              </h2>

              {cancelledBookings.length === 0 ? (
                <div className="rounded-xl border border-border bg-surface/50 p-5 text-sm text-muted">
                  No cancelled bookings.
                </div>
              ) : (
                <div className="space-y-3">
                  {cancelledBookings.map((booking) => {
                    const gymClass = getClass(booking);

                    return (
                      <div
                        key={booking._id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4"
                      >
                        <div>
                          <h3 className="font-semibold">
                            {gymClass?.name || "Gym Class"}
                          </h3>

                          <p className="mt-1 text-xs text-muted">
                            {gymClass?.date
                              ? formatDate(gymClass.date)
                              : "Date unavailable"}
                          </p>
                        </div>

                        <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400">
                          Cancelled
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
