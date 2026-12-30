"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FiArrowLeft,
  FiCalendar,
  FiClock,
  FiUsers,
  FiUser,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";

import {
  getGymClasses,
  getMyBookings,
  createBooking,
} from "@/lib/bookingApi";

import type {
  GymClass,
  Booking,
} from "@/lib/bookingApi";

function getTrainerName(trainer: GymClass["trainer"]) {
  if (typeof trainer === "string") return "Trainer";
  return trainer?.fullName || "Trainer";
}

function formatClassDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error: unknown) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    err.response?.data?.message ||
    err.message ||
    "Something went wrong. Please try again."
  );
}

export default function MemberClassesPage() {
  const router = useRouter();

  const [classes, setClasses] = useState<GymClass[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadClasses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [classResponse, bookingResponse] = await Promise.all([
        getGymClasses(),
        getMyBookings(),
      ]);

      setClasses(
        Array.isArray(classResponse.data)
          ? classResponse.data
          : []
      );

      setBookings(
        Array.isArray(bookingResponse.data)
          ? bookingResponse.data
          : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  let cancelled = false;

  const fetchClasses = async () => {
    try {
      setError("");

      const [classResponse, bookingResponse] = await Promise.all([
        getGymClasses(),
        getMyBookings(),
      ]);

      if (!cancelled) {
        setClasses(
          Array.isArray(classResponse.data)
            ? classResponse.data
            : []
        );

        setBookings(
          Array.isArray(bookingResponse.data)
            ? bookingResponse.data
            : []
        );
      }
    } catch (err) {
      if (!cancelled) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  void fetchClasses();

  return () => {
    cancelled = true;
  };
}, []);

  const handleBooking = async (classId: string) => {
    try {
      setBookingId(classId);
      setError("");
      setSuccess("");

      const response = await createBooking({ classId });

      setSuccess(
        response.message || "Class booked successfully!"
      );

      await loadClasses();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBookingId(null);
    }
  };

  const isAlreadyBooked = (classId: string) => {
    return bookings.some((booking) => {
      const bookedClass =
        typeof booking.gymClass === "string"
          ? booking.gymClass
          : booking.gymClass?._id;

      return (
        bookedClass === classId &&
        booking.status === "Booked"
      );
    });
  };

  const availableClasses = classes.filter(
    (gymClass) => gymClass.status === "Scheduled"
  );

  const getAvailableSeats = (gymClass: GymClass) => {
    return Math.max(
      0,
      gymClass.capacity - gymClass.bookedCount
    );
  };

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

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
                Browse Classes
              </h1>

              <p className="mt-1 text-sm text-muted">
                Explore upcoming gym classes and reserve your spot.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadClasses()}
            disabled={loading}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiRefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Classes
          </button>
        </header>

        {/* Alerts */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
            <FiCheckCircle className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-surface py-32">
            <div className="text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
              <p className="mt-4 text-sm text-muted">
                Loading available classes...
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Class Summary */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted">
                      Scheduled Classes
                    </p>
                    <h2 className="mt-2 text-3xl font-bold">
                      {availableClasses.length}
                    </h2>
                  </div>

                  <div className="rounded-xl bg-primary/10 p-3 text-primary">
                    <FiCalendar size={22} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted">
                      My Active Bookings
                    </p>
                    <h2 className="mt-2 text-3xl font-bold">
                      {
                        bookings.filter(
                          (booking) => booking.status === "Booked"
                        ).length
                      }
                    </h2>
                  </div>

                  <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
                    <FiCheckCircle size={22} />
                  </div>
                </div>
              </div>
            </div>

            {/* Classes */}
            {availableClasses.length === 0 ? (
              <div className="rounded-2xl border border-border bg-surface px-6 py-16 text-center">
                <FiCalendar className="mx-auto text-4xl text-muted" />

                <h2 className="mt-4 text-lg font-semibold">
                  No Classes Available
                </h2>

                <p className="mt-2 text-sm text-muted">
                  There are currently no scheduled classes.
                  Please check again later.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {availableClasses.map((gymClass) => {
                  const alreadyBooked = isAlreadyBooked(gymClass._id);
                  const availableSeats = getAvailableSeats(gymClass);
                  const isFull = availableSeats <= 0;
                  const isBooking = bookingId === gymClass._id;

                  return (
                    <div
                      key={gymClass._id}
                      className="flex flex-col rounded-2xl border border-border bg-surface p-5 transition hover:border-primary/40"
                    >
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                          {gymClass.category}
                        </span>

                        <span
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            alreadyBooked
                              ? "bg-emerald-500/10 text-emerald-400"
                              : isFull
                                ? "bg-red-500/10 text-red-400"
                                : "bg-emerald-500/10 text-emerald-400"
                          }`}
                        >
                          {alreadyBooked
                            ? "Booked"
                            : isFull
                              ? "Full"
                              : "Available"}
                        </span>
                      </div>

                      <h2 className="text-xl font-bold">
                        {gymClass.name}
                      </h2>

                      <p className="mt-2 min-h-12 text-sm leading-6 text-muted">
                        {gymClass.description ||
                          "Join this scheduled gym class and train with your gym community."}
                      </p>

                      <div className="my-5 space-y-3 border-y border-border py-5 text-sm">
                        <div className="flex items-center gap-3 text-muted">
                          <FiUser className="shrink-0 text-primary" />
                          <span>
                            {getTrainerName(gymClass.trainer)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-muted">
                          <FiCalendar className="shrink-0 text-primary" />
                          <span>
                            {formatClassDate(gymClass.date)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-muted">
                          <FiClock className="shrink-0 text-primary" />
                          <span>
                            {gymClass.startTime} · {gymClass.duration} minutes
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-muted">
                          <FiUsers className="shrink-0 text-primary" />
                          <span>
                            {availableSeats} of {gymClass.capacity} seats available
                          </span>
                        </div>
                      </div>

                      <div className="mt-auto">
                        <button
                          type="button"
                          onClick={() => void handleBooking(gymClass._id)}
                          disabled={
                            alreadyBooked ||
                            isFull ||
                            isBooking
                          }
                          className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isBooking
                            ? "Booking..."
                            : alreadyBooked
                              ? "Already Booked"
                              : isFull
                                ? "Class Full"
                                : "Book This Class"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}