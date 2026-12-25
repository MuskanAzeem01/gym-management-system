
"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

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

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [attendanceDate, setAttendanceDate] = useState("");
  const [status, setStatus] = useState<AttendanceStatus | "">("");
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);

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

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-7xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-widest text-primary">
              GYMFLOW
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Attendance Management
            </h1>

            <p className="mt-2 text-sm text-muted">
              {user?.role === "admin"
                ? "Manage gym attendance records."
                : "View your attendance history."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleBackToDashboard}
            className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary"
          >
            Back to Dashboard
          </button>
        </header>

        {user?.role === "admin" && (
          <AdminAttendanceActions />
        )}

        {user?.role === "admin" && (
          <section className="mb-6 rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-4 text-lg font-bold">
              Filter Attendance
            </h2>

            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="text-sm text-muted">
                  Attendance Date
                </label>

                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(event) =>
                    setAttendanceDate(event.target.value)
                  }
                  className="mt-2 rounded-xl border border-border bg-background px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="text-sm text-muted">
                  Status
                </label>

                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as AttendanceStatus | "")
                  }
                  className="mt-2 rounded-xl border border-border bg-background px-4 py-3 text-sm"
                >
                  <option value="">All Statuses</option>
                  <option value="PRESENT">Present</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="AUTO_CLOSED">Auto Closed</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleFilter}
                className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white transition hover:brightness-110"
              >
                Apply Filters
              </button>
            </div>
          </section>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-6">
            <h2 className="text-xl font-bold">
              Attendance Records
            </h2>

            <button
              type="button"
              onClick={refreshRecords}
              disabled={loading || !user}
              className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-primary disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-muted">
              Loading attendance records...
            </div>
          ) : records.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted">
              No attendance records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-background text-muted">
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
                  {records.map((record) => (
                    <tr
                      key={record._id}
                      className="border-b border-border last:border-0"
                    >
                      {user?.role === "admin" && (
                        <td className="px-6 py-4 font-medium">
                          {getMemberName(record.member)}
                        </td>
                      )}

                      <td className="px-6 py-4">
                        {record.attendanceDate}
                      </td>

                      <td className="px-6 py-4">
                        {formatDate(record.checkInAt)}
                      </td>

                      <td className="px-6 py-4">
                        {record.checkOutAt
                          ? formatDate(record.checkOutAt)
                          : "Not checked out"}
                      </td>

                      <td className="px-6 py-4">
                        {record.checkInMethod}
                      </td>

                      <td className="px-6 py-4">
                        {record.status}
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
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedAuditId(
                                  selectedAuditId === record._id
                                    ? null
                                    : record._id
                                )
                              }
                              className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-primary hover:text-primary"
                            >
                              {selectedAuditId === record._id
                                ? "Hide Audit"
                                : "View Audit"}
                            </button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}

                  {user?.role === "admin" &&
                    selectedAuditId &&
                    records.some((record) => record._id === selectedAuditId) && (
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
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
