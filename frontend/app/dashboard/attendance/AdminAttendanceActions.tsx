
"use client";

import { useState } from "react";

import {
  generateGymQR,
  createManualAttendance,
} from "@/services/attendanceService";

export default function AdminAttendanceActions() {
  const [qrToken, setQrToken] = useState("");
  const [qrExpiry, setQrExpiry] = useState("");
  const [qrLoading, setQrLoading] = useState(false);

  const [memberId, setMemberId] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [reason, setReason] = useState("");

  const [manualLoading, setManualLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleGenerateQR = async () => {
    setQrLoading(true);
    setError("");
    setMessage("");
    setQrToken("");

    try {
      const response = await generateGymQR();

      setQrToken(response.data.token);
      setQrExpiry(response.data.expiresAt);
      setMessage("QR token generated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate QR token."
      );
    } finally {
      setQrLoading(false);
    }
  };

  const handleManualAttendance = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setManualLoading(true);
    setError("");
    setMessage("");

    try {
      await createManualAttendance({
        memberId: memberId.trim(),
        attendanceDate,
        reason: reason.trim() || undefined,
      });

      setMessage("Manual attendance created successfully.");
      setMemberId("");
      setReason("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create manual attendance."
      );
    } finally {
      setManualLoading(false);
    }
  };

  return (
    <section className="mb-6 grid gap-6 lg:grid-cols-2">

      {/* QR GENERATION */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-xl font-bold">
          Gym QR Code
        </h2>

        <p className="mt-2 text-sm text-muted">
          Generate a temporary QR attendance token.
        </p>

        <button
          type="button"
          onClick={handleGenerateQR}
          disabled={qrLoading}
          className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {qrLoading ? "Generating..." : "Generate QR Token"}
        </button>

        {qrToken && (
          <div className="mt-5 rounded-xl border border-border bg-background p-4">
            <p className="text-sm font-semibold">
              Generated Token
            </p>

            <p className="mt-2 break-all text-sm text-muted">
              {qrToken}
            </p>

            <p className="mt-3 text-xs text-muted">
              Expires: {new Date(qrExpiry).toLocaleString()}
            </p>

            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(qrToken)}
              className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-primary"
            >
              Copy Token
            </button>
          </div>
        )}
      </div>

      {/* MANUAL ATTENDANCE */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-xl font-bold">
          Manual Check-In
        </h2>

        <p className="mt-2 text-sm text-muted">
          Create an attendance record for a member.
        </p>

        <form
          onSubmit={handleManualAttendance}
          className="mt-5 space-y-4"
        >
          <div>
            <label className="text-sm font-medium">
              Member ID
            </label>

            <input
              type="text"
              required
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
              placeholder="Enter member ObjectId"
              className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm font-medium">
              Attendance Date
            </label>

            <input
              type="date"
              required
              value={attendanceDate}
              onChange={(event) =>
                setAttendanceDate(event.target.value)
              }
              className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm font-medium">
              Reason (Optional)
            </label>

            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Enter reason for manual attendance"
              className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <button
            type="submit"
            disabled={manualLoading}
            className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {manualLoading ? "Creating..." : "Create Attendance"}
          </button>
        </form>
      </div>

      {message && (
        <p className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-600 lg:col-span-2">
          {message}
        </p>
      )}

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500 lg:col-span-2">
          {error}
        </p>
      )}

    </section>
  );
}
