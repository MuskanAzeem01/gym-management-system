"use client";

import { useEffect, useRef, useState } from "react";
import {
  Html5Qrcode,
  Html5QrcodeScannerState,
} from "html5-qrcode";

import {
  getMyAttendanceHistory,
  qrCheckIn,
  qrCheckOut,
} from "@/services/attendanceService";

export default function QRScanner() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);

  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getKarachiDate = () => {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
  };

  const stopScanner = async () => {
    const scanner = scannerRef.current;

    if (!scanner) return;

    try {
      if (
        scanner.getState() === Html5QrcodeScannerState.SCANNING
      ) {
        await scanner.stop();
      }
    } catch (err) {
      console.error("Scanner stop error:", err);
    }

    scannerRef.current = null;
    setScanning(false);
  };

  const handleScan = async (token: string) => {
    if (processingRef.current) return;

    processingRef.current = true;
    setLoading(true);
    setError("");
    setMessage("QR detected! Processing your attendance...");

    await stopScanner();

    try {
      const today = getKarachiDate();

      const history = await getMyAttendanceHistory({
        fromDate: today,
        toDate: today,
        page: 1,
        limit: 10,
      });

      const todayAttendance = history.records.find((record) =>
        record.attendanceDate.startsWith(today)
      );

      if (
        todayAttendance?.status === "COMPLETED" ||
        todayAttendance?.status === "AUTO_CLOSED"
      ) {
        setMessage("Your attendance is already completed for today.");
        return;
      }

      if (
        todayAttendance?.status === "PRESENT" &&
        !todayAttendance.checkOutAt
      ) {
        const response = await qrCheckOut(token);

        setMessage(
          response.message || "Check-out successful!"
        );
      } else {
        const response = await qrCheckIn(token);

        setMessage(
          response.message || "Check-in successful!"
        );
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Unable to process QR attendance.";

      setError(errorMessage);
      setMessage("");
    } finally {
      setLoading(false);
      processingRef.current = false;
    }
  };

  const startScanner = async () => {
    if (processingRef.current) return;

    setError("");
    setMessage("Starting camera...");

    try {
      const scanner = new Html5Qrcode("attendance-qr-reader");

      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,

          // No qrbox restriction:
          // Scanner can detect QR anywhere in the camera frame.
        },
        (decodedText) => {
          void handleScan(decodedText);
        },
        () => {
          // Ignore normal frames where no QR is detected.
        }
      );

      setScanning(true);
      setMessage("Camera is active. Show the QR code in the camera view.");
    } catch (err) {
      scannerRef.current = null;
      setScanning(false);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to access camera. Please allow camera permission."
      );

      setMessage("");
    }
  };

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;

      if (scanner) {
        if (
          scanner.getState() === Html5QrcodeScannerState.SCANNING
        ) {
          void scanner.stop().catch(console.error);
        }

        scannerRef.current = null;
      }
    };
  }, []);

  return (
    <section className="mt-8 rounded-2xl border border-border bg-surface p-6 shadow-xl sm:p-7">
      <h2 className="text-xl font-bold">
        QR Attendance Scanner
      </h2>

      <p className="mt-2 text-sm text-muted">
        Scan the gym QR code to mark your attendance.
      </p>

      {/* Instructions */}
      <div className="mt-5 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
        <h3 className="font-semibold text-blue-500">
          How to scan the QR code
        </h3>

        <ol className="mt-3 space-y-2 text-sm text-muted">
          <li>1. Open the live QR code on the admin screen.</li>
          <li>2. Click Start Camera Scanner below.</li>
          <li>3. Show your phone&apos;s QR code in front of the laptop camera.</li>
          <li>4. Keep the complete QR visible and hold your phone steady.</li>
          <li>5. Wait for the success message. No extra button is needed.</li>
        </ol>

        <p className="mt-3 text-xs font-medium text-blue-500">
          Tip: Keep the QR code bright, clear and free from screen glare.
          You can place it anywhere inside the camera view.
        </p>
      </div>

      {/* Camera */}
      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-black">
        <div
          id="attendance-qr-reader"
          className="min-h-[250px] w-full"
        />
      </div>

      {/* Scanner status */}
      <div className="mt-4 rounded-xl border border-border p-4">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              loading
                ? "animate-pulse bg-yellow-500"
                : scanning
                  ? "animate-pulse bg-green-500"
                  : "bg-gray-400"
            }`}
          />

          <p className="text-sm font-semibold">
            {loading
              ? "Processing attendance"
              : scanning
                ? "Camera is scanning"
                : "Camera is not active"}
          </p>
        </div>

        <p className="mt-2 text-sm text-muted">
          {loading
            ? "Please wait. Do not close this page."
            : scanning
              ? "Move the QR code into the camera view. The scanner checks the entire visible frame."
              : "Start the camera to begin scanning."}
        </p>
      </div>

      {/* Controls */}
      {!scanning && !loading && (
        <button
          type="button"
          onClick={() => void startScanner()}
          className="mt-5 w-full rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
        >
          {error ? "Try Scanning Again" : "Start Camera Scanner"}
        </button>
      )}

      {scanning && (
        <button
          type="button"
          onClick={() => {
            void stopScanner();
            setMessage("Scanner stopped.");
          }}
          className="mt-5 w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold hover:border-primary"
        >
          Stop Scanner
        </button>
      )}

      {/* Success / status message */}
      {message && (
        <p className="mt-4 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-500">
          {message}
        </p>
      )}

      {/* Error message */}
      {error && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-sm font-semibold text-red-400">
            Scan unsuccessful
          </p>

          <p className="mt-1 text-sm text-red-400">
            {error}
          </p>

          <p className="mt-2 text-xs text-muted">
            If the QR code has expired, ask the admin to display a fresh QR code and try again.
          </p>
        </div>
      )}
    </section>
  );
}