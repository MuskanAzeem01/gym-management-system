"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { ApiError } from "@/services/api";
import { getMyProfile } from "@/services/authService";

import {
  getMyAttendanceHistory,
  getAttendanceRecords,
} from "@/services/attendanceService";

import type {
  AttendanceRecord,
  AttendanceStatus,
} from "@/services/attendanceService";

import AdminAttendanceActions from "./AdminAttendanceActions";
import AttendanceRecordActions from "./AttendanceRecordActions";
import AttendanceAuditHistory from "./AttendanceAuditHistory";

import type { ProfileUser } from "@/types/auth";

export default function AttendancePage() {
  const router = useRouter();
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [attendanceDate, setAttendanceDate] = useState("");
  const [status, setStatus] = useState<AttendanceStatus | "">("");
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);

  const fadeUp = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 20 },
    visible: { opacity: 1, y: 0 },
  };

  const buttonMotion = {
    whileHover: shouldReduceMotion ? {} : { y: -2, scale: 1.02 },
    whileTap: shouldReduceMotion ? {} : { scale: 0.97 },
    transition: { duration: 0.2 },
  };

  const loadAttendance = useCallback(async (role: string) => {
    setLoading(true);
    setError("");

    try {
      const response =
        role === "admin"
          ? await getAttendanceRecords({
              attendanceDate: attendanceDate || undefined,
              status: status || undefined,
              page: 1,
              limit: 10,
            })
          : await getMyAttendanceHistory({
              page: 1,
              limit: 10,
            });

      setRecords(response.records || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load attendance records."
      );
    } finally {
      setLoading(false);
    }
  }, [attendanceDate, status, router]);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const response = await getMyProfile();

        if (!active) return;

        setUser(response.user);

        const attendanceResponse =
          response.user.role === "admin"
            ? await getAttendanceRecords({ page: 1, limit: 10 })
            : await getMyAttendanceHistory({ page: 1, limit: 10 });

        if (!active) return;

        setRecords(attendanceResponse.records || []);
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load attendance."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    initialize();

    return () => {
      active = false;
    };
  }, [router]);

  const refreshRecords = () => {
    if (user) {
      loadAttendance(user.role);
    }
  };

  const handleFilter = () => {
    if (user) {
      loadAttendance(user.role);
    }
  };

  const formatDate = (value: string) => {
    if (!value) return "-";
    return new Date(value).toLocaleString();
  };

  const getMemberName = (member: AttendanceRecord["member"]) => {
    if (typeof member === "string") return member;
    return member?.name || "Unknown member";
  };

  const handleBackToDashboard = () => {
    if (pathname.startsWith("/admin")) {
      router.push("/admin/dashboard");
    } else {
      router.push("/dashboard");
    }
  };

  const getStatusStyle = (recordStatus: AttendanceStatus) => {
    switch (recordStatus) {
      case "PRESENT":
        return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
      case "COMPLETED":
        return "border-teal-500/20 bg-teal-500/10 text-teal-400";
      case "AUTO_CLOSED":
        return "border-orange-500/20 bg-orange-500/10 text-orange-400";
      default:
        return "border-border bg-background text-muted";
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      {/* Ambient Background */}
      <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-primary/10 blur-[110px]" />
      <div className="pointer-events-none absolute -right-32 bottom-10 h-72 w-72 rounded-full bg-teal-500/5 blur-[110px]" />

      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: {
            transition: {
              staggerChildren: shouldReduceMotion ? 0 : 0.12,
            },
          },
        }}
        className="relative mx-auto max-w-7xl"
      >
        {/* Header */}
        <motion.header
          variants={fadeUp}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface/90 p-4 shadow-lg backdrop-blur-xl sm:p-5"
        >
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <motion.button
              {...buttonMotion}
              type="button"
              onClick={handleBackToDashboard}
              aria-label="Back to Dashboard"
              title="Back to Dashboard"
              className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background/60 text-muted transition-all duration-300 hover:border-primary hover:bg-primary/10 hover:text-primary"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-transform duration-300 group-hover:-translate-x-1"
              >
                <path d="M19 12H5" />
                <path d="m12 19-7-7 7-7" />
              </svg>
            </motion.button>

            <div className="min-w-0">
              <p className="text-xs font-extrabold tracking-[0.2em] text-primary">
                GYMFLOW
              </p>

              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Attendance Management
              </h1>

              <p className="mt-1 text-xs text-muted sm:text-sm">
                {user?.role === "admin"
                  ? "Manage gym attendance records."
                  : "View your attendance history."}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background/60 px-4 py-2.5 text-xs font-semibold capitalize text-muted">
            {user?.role || "Loading"} Portal
          </div>
        </motion.header>

        {/* Admin Actions */}
        {user?.role === "admin" && (
          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.5 }}
            className="mb-6"
          >
            <AdminAttendanceActions />
          </motion.div>
        )}

        {/* Admin Filters */}
        {user?.role === "admin" && (
          <motion.section
            variants={fadeUp}
            transition={{ duration: 0.5 }}
            className="mb-6 rounded-2xl border border-border bg-surface p-5 shadow-lg sm:p-6"
          >
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 21v-7" />
                  <path d="M4 10V3" />
                  <path d="M12 21v-9" />
                  <path d="M12 8V3" />
                  <path d="M20 21v-5" />
                  <path d="M20 12V3" />
                  <path d="M2 14h4" />
                  <path d="M10 8h4" />
                  <path d="M18 16h4" />
                </svg>
              </div>

              <div>
                <h2 className="text-lg font-bold">Filter Attendance</h2>
                <p className="text-xs text-muted">
                  Find records by date and status.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <div className="w-full sm:w-auto">
                <label
                  htmlFor="attendanceDate"
                  className="text-sm font-medium text-muted"
                >
                  Attendance Date
                </label>

                <input
                  id="attendanceDate"
                  type="date"
                  value={attendanceDate}
                  onChange={(event) =>
                    setAttendanceDate(event.target.value)
                  }
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 sm:w-auto"
                />
              </div>

              <div className="w-full sm:w-auto">
                <label
                  htmlFor="attendanceStatus"
                  className="text-sm font-medium text-muted"
                >
                  Status
                </label>

                <select
                  id="attendanceStatus"
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as AttendanceStatus | "")
                  }
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 sm:w-auto"
                >
                  <option value="">All Statuses</option>
                  <option value="PRESENT">Present</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="AUTO_CLOSED">Auto Closed</option>
                </select>
              </div>

              <motion.button
                {...buttonMotion}
                type="button"
                onClick={handleFilter}
                disabled={loading}
                className="w-full rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
              >
                Apply Filters
              </motion.button>
            </div>
          </motion.section>
        )}

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              role="alert"
              className="mb-6 overflow-hidden rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Attendance Records */}
        <motion.section
          variants={fadeUp}
          transition={{ duration: 0.6 }}
          className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-black/10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">
            <div>
              <h2 className="text-xl font-bold">Attendance Records</h2>
              <p className="mt-1 text-xs text-muted">
                {user?.role === "admin"
                  ? "Recent attendance activity across the gym."
                  : "Your recent attendance activity."}
              </p>
            </div>

            <motion.button
              {...buttonMotion}
              type="button"
              onClick={refreshRecords}
              disabled={loading || !user}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-muted transition hover:border-primary hover:text-primary disabled:opacity-50"
            >
              <motion.svg
                animate={
                  loading && !shouldReduceMotion ? { rotate: 360 } : {}
                }
                transition={{
                  duration: 1,
                  repeat: loading ? Infinity : 0,
                  ease: "linear",
                }}
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 7v5h-5" />
                <path d="M4 17v-5h5" />
                <path d="M5.64 9A8 8 0 0 1 19 7l1 5" />
                <path d="M4 12l1 5a8 8 0 0 0 13.36-2" />
              </motion.svg>

              Refresh
            </motion.button>
          </div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-12 text-center"
              >
                <motion.div
                  animate={shouldReduceMotion ? {} : { rotate: 360 }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="mx-auto h-9 w-9 rounded-full border-4 border-border border-t-primary"
                />

                <p className="mt-4 text-sm text-muted">
                  Loading attendance records...
                </p>
              </motion.div>
            ) : records.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-12 text-center"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="4" width="18" height="17" rx="2" />
                    <path d="M16 2v4" />
                    <path d="M8 2v4" />
                    <path d="M3 10h18" />
                    <path d="m9 15 2 2 4-4" />
                  </svg>
                </div>

                <h3 className="mt-4 font-bold">No Attendance Records</h3>
                <p className="mt-1 text-sm text-muted">
                  No attendance records found.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="records"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="border-b border-border bg-background/80 text-muted">
                    <tr>
                      {user?.role === "admin" && (
                        <th className="px-6 py-4 font-semibold">Member</th>
                      )}

                      <th className="px-6 py-4 font-semibold">Date</th>
                      <th className="px-6 py-4 font-semibold">Check In</th>
                      <th className="px-6 py-4 font-semibold">Check Out</th>
                      <th className="px-6 py-4 font-semibold">Method</th>
                      <th className="px-6 py-4 font-semibold">Status</th>

                      {user?.role === "admin" && (
                        <>
                          <th className="px-6 py-4 font-semibold">Actions</th>
                          <th className="px-6 py-4 font-semibold">Audit</th>
                        </>
                      )}
                    </tr>
                  </thead>

                  <tbody>
                    {records.map((record, index) => (
                      <motion.tr
                        key={record._id}
                        initial={{
                          opacity: 0,
                          y: shouldReduceMotion ? 0 : 12,
                        }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.35,
                          delay: shouldReduceMotion ? 0 : index * 0.06,
                        }}
                        className="border-b border-border transition-colors duration-200 last:border-0 hover:bg-background/60"
                      >
                        {user?.role === "admin" && (
                          <td className="px-6 py-4 font-medium">
                            {getMemberName(record.member)}
                          </td>
                        )}

                        <td className="px-6 py-4 text-muted">
                          {record.attendanceDate}
                        </td>

                        <td className="px-6 py-4">
                          {formatDate(record.checkInAt)}
                        </td>

                        <td className="px-6 py-4 text-muted">
                          {record.checkOutAt
                            ? formatDate(record.checkOutAt)
                            : "Not checked out"}
                        </td>

                        <td className="px-6 py-4">
                          <span className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold">
                            {record.checkInMethod}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-lg border px-2.5 py-1.5 text-xs font-bold ${getStatusStyle(record.status)}`}
                          >
                            {record.status.replace("_", " ")}
                          </span>
                        </td>

                        {user?.role === "admin" && (
                          <>
                            <td className="px-6 py-4">
                              <AttendanceRecordActions
                                attendanceId={record._id}
                                status={record.status}
                                onUpdated={refreshRecords}
                              />
                            </td>

                            <td className="px-6 py-4">
                              <motion.button
                                {...buttonMotion}
                                type="button"
                                onClick={() =>
                                  setSelectedAuditId(
                                    selectedAuditId === record._id
                                      ? null
                                      : record._id
                                  )
                                }
                                className="rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:border-primary hover:bg-primary/10 hover:text-primary"
                              >
                                {selectedAuditId === record._id
                                  ? "Hide Audit"
                                  : "View Audit"}
                              </motion.button>
                            </td>
                          </>
                        )}
                      </motion.tr>
                    ))}

                    {user?.role === "admin" &&
                      selectedAuditId &&
                      records.some(
                        (record) => record._id === selectedAuditId
                      ) && (
                        <tr>
                          <td
                            colSpan={8}
                            className="bg-background px-6 py-4"
                          >
                            <AttendanceAuditHistory
                              attendanceId={selectedAuditId}
                              onClose={() => setSelectedAuditId(null)}
                            />
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </motion.div>
    </main>
  );
}