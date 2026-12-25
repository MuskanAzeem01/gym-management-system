
"use client";

import { useState } from "react";

import {
  manualCheckoutAttendance,
  deleteAttendance,
} from "@/services/attendanceService";

interface Props {
  attendanceId: string;
  status: "PRESENT" | "COMPLETED" | "AUTO_CLOSED";
  onUpdated: () => void;
}

export default function AttendanceRecordActions({
  attendanceId,
  status,
  onUpdated,
}: Props) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleCheckout = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      await manualCheckoutAttendance(attendanceId, {
        reason: reason.trim() || undefined,
      });

      setMessage("Manual checkout completed successfully.");
      setReason("");
      onUpdated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete manual checkout."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    const trimmedReason = reason.trim();

    if (!trimmedReason) {
      setError("Please enter a reason before deleting attendance.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this attendance record?"
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await deleteAttendance(attendanceId, trimmedReason);

      setMessage("Attendance record deleted successfully.");
      onUpdated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete attendance."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-w-64 space-y-3">
      <input
        type="text"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={300}
        placeholder="Reason (required for delete)"
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
      />

      <div className="flex flex-wrap gap-2">
        {status === "PRESENT" && (
          <button
            type="button"
            onClick={handleCheckout}
            disabled={loading}
            className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Manual Checkout
          </button>
        )}

        <button
          type="button"
          onClick={handleDelete}
          disabled={loading}
          className="rounded-lg border border-red-500 px-3 py-2 text-xs font-semibold text-red-500 disabled:opacity-50"
        >
          Delete
        </button>
      </div>

      {loading && (
        <p className="text-xs text-muted">Please wait...</p>
      )}

      {message && (
        <p className="text-xs text-green-600">{message}</p>
      )}

      {error && (
        <p className="text-xs text-red-500">{error}</p>
      )}
    </div>
  );
}
