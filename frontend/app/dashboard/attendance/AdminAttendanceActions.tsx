"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

import {
  generateGymQR,
  createManualAttendance,
} from "@/services/attendanceService";

export default function AdminAttendanceActions() {
  const [qrToken, setQrToken] = useState("");
  const [qrExpiry, setQrExpiry] = useState("");

  // Starts as true because the QR is requested as soon as the page mounts.
  const [qrLoading, setQrLoading] = useState(true);

  const [memberId, setMemberId] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [reason, setReason] = useState("");

  const [manualLoading, setManualLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Fetch a QR token (used by the "Generate New QR" button)
  const requestQR = useCallback(async () => {
    try {
      const response = await generateGymQR();

      setQrToken(response.data.token);
      setQrExpiry(response.data.expiresAt);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate QR token."
      );
    } finally {
      setQrLoading(false);
    }
  }, []);

  // Generate QR token (button click)
  const handleGenerateQR = useCallback(async () => {
    setQrLoading(true);
    setError("");

    await requestQR();
  }, [requestQR]);

  // Automatically generate and refresh QR
  useEffect(() => {
    let active = true;

    const loadQR = async () => {
      try {
        const response = await generateGymQR();
        if (!active) return;

        setQrToken(response.data.token);
        setQrExpiry(response.data.expiresAt);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to generate QR token."
        );
      } finally {
        if (active) setQrLoading(false);
      }
    };

    // First load (qrLoading is already true initially)
    void loadQR();

    // Auto-refresh every 55 seconds
    const interval = window.setInterval(() => {
      setQrLoading(true);
      setError("");
      void loadQR();
    }, 55000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  // Manual attendance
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
        <h2 className="text-xl font-bold">Gym QR Code</h2>

        <p className="mt-2 text-sm text-muted">
          Members can scan this QR code to mark their attendance.
        </p>

        <div className="mt-5 flex flex-col items-center rounded-xl border border-border bg-background p-5">

          {qrLoading && !qrToken ? (
            <p className="text-sm text-muted">
              Generating QR code...
            </p>
          ) : qrToken ? (
            <>
              <div className="rounded-xl bg-white p-4">
                <QRCodeSVG
                  value={qrToken}
                  size={220}
                  level="M"
                  marginSize={2}
                />
              </div>

              <p className="mt-4 text-sm font-semibold">
                Gym Attendance QR
              </p>

              <p className="mt-2 text-center text-xs text-muted">
                Expires: {new Date(qrExpiry).toLocaleTimeString()}
              </p>

              <p className="mt-2 text-xs text-green-500">
                Automatically refreshes every 55 seconds.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">
              QR code is not available.
            </p>
          )}

        </div>

        <button
          type="button"
          onClick={() => void handleGenerateQR()}
          disabled={qrLoading}
          className="mt-5 w-full rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {qrLoading ? "Generating..." : "Generate New QR"}
        </button>
      </div>

      {/* MANUAL ATTENDANCE */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-xl font-bold">Manual Check-In</h2>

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
              onChange={(event) => setAttendanceDate(event.target.value)}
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
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-500 lg:col-span-2">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500 lg:col-span-2">
          {error}
        </div>
      )}

    </section>
  );
}