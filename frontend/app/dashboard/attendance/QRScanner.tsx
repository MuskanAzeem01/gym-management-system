
"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  FiCamera,
  FiCheckCircle,
  FiShield,
  FiZap,
  FiRefreshCw,
  FiStopCircle,
  FiAlertCircle,
  FiInfo,
} from "react-icons/fi";

import {
  Html5Qrcode,
  Html5QrcodeScannerState,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";

import {
  getMyAttendanceHistory,
  qrCheckIn,
  qrCheckOut,
} from "@/services/attendanceService";

type ScannerStatus =
  | "idle"
  | "starting"
  | "scanning"
  | "processing"
  | "success"
  | "error";

export default function QRScanner() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  const startingRef = useRef(false);

  const reduceMotion = useReducedMotion();

  const [status, setStatus] = useState<ScannerStatus>("idle");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const scanning = status === "scanning";
  const loading = status === "starting" || status === "processing";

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

  const stopScanner = async (updateStatus = true) => {
    const scanner = scannerRef.current;

    if (!scanner) {
      if (updateStatus) {
        setStatus("idle");
      }
      return;
    }

    try {
      if (scanner.getState() === Html5QrcodeScannerState.SCANNING) {
        await scanner.stop();
      }
    } catch (err) {
      console.error("Scanner stop error:", err);
    } finally {
      if (scannerRef.current === scanner) {
        scannerRef.current = null;
      }

      if (updateStatus) {
        setStatus("idle");
      }
    }
  };

  const handleScan = async (token: string) => {
    if (processingRef.current) return;

    processingRef.current = true;

    setStatus("processing");
    setError("");
    setMessage("QR code detected! Verifying your attendance...");

    await stopScanner(false);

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
        setStatus("success");
        return;
      }

      if (
        todayAttendance?.status === "PRESENT" &&
        !todayAttendance.checkOutAt
      ) {
        const response = await qrCheckOut(token);

        setMessage(response.message || "Check-out successful!");
      } else {
        const response = await qrCheckIn(token);

        setMessage(response.message || "Check-in successful!");
      }

      setStatus("success");
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Unable to process QR attendance.";

      setError(errorMessage);
      setMessage("");
      setStatus("error");
    } finally {
      processingRef.current = false;
    }
  };

  const startScanner = async () => {
    if (
      processingRef.current ||
      startingRef.current ||
      scannerRef.current
    ) {
      return;
    }

    startingRef.current = true;

    setError("");
    setMessage("Requesting camera access...");
    setStatus("starting");

    try {
      const scanner = new Html5Qrcode("attendance-qr-reader", {
        verbose: false,
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
      });

      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 20,

          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const minEdge = Math.min(
              viewfinderWidth,
              viewfinderHeight
            );

            const qrboxSize = Math.floor(minEdge * 0.75);

            return {
              width: qrboxSize,
              height: qrboxSize,
            };
          },

          aspectRatio: 1,
        },
        (decodedText) => {
          void handleScan(decodedText);
        },
        () => {
          // Normal frames without a QR code are ignored.
        }
      );

      setStatus("scanning");
      setMessage(
        "Camera is active. Place the QR code inside the orange scanning frame."
      );
    } catch (err) {
      const scanner = scannerRef.current;

      if (scanner) {
        try {
          if (
            scanner.getState() === Html5QrcodeScannerState.SCANNING
          ) {
            await scanner.stop();
          }
        } catch (stopError) {
          console.error("Camera cleanup error:", stopError);
        }
      }

      scannerRef.current = null;
      setStatus("error");

      setError(
        err instanceof Error
          ? err.message
          : "Unable to access camera. Please allow camera permission."
      );

      setMessage("");
    } finally {
      startingRef.current = false;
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

  const statusConfig = {
    idle: {
      label: "Ready to scan",
      description: "Start your camera to begin attendance verification.",
      color: "bg-slate-400",
      text: "text-muted",
      border: "border-border",
      background: "bg-surface/70",
      icon: FiCamera,
    },
    starting: {
      label: "Starting camera",
      description: "Please allow camera access. This may take a moment.",
      color: "bg-yellow-400",
      text: "text-yellow-400",
      border: "border-yellow-500/20",
      background: "bg-yellow-500/5",
      icon: FiCamera,
    },
    scanning: {
      label: "Camera is scanning",
      description:
        "Keep the complete QR code visible inside the orange frame.",
      color: "bg-emerald-400",
      text: "text-emerald-400",
      border: "border-emerald-500/20",
      background: "bg-emerald-500/5",
      icon: FiZap,
    },
    processing: {
      label: "Verifying attendance",
      description: "Your QR code is being verified. Please wait.",
      color: "bg-yellow-400",
      text: "text-yellow-400",
      border: "border-yellow-500/20",
      background: "bg-yellow-500/5",
      icon: FiRefreshCw,
    },
    success: {
      label: "Verification complete",
      description: "Your attendance verification has been completed.",
      color: "bg-emerald-400",
      text: "text-emerald-400",
      border: "border-emerald-500/20",
      background: "bg-emerald-500/5",
      icon: FiCheckCircle,
    },
    error: {
      label: "Scanner needs attention",
      description: "Please check the message below and try again.",
      color: "bg-red-400",
      text: "text-red-400",
      border: "border-red-500/20",
      background: "bg-red-500/5",
      icon: FiAlertCircle,
    },
  };

  const currentStatus = statusConfig[status];
  const StatusIcon = currentStatus.icon;

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <div className="rounded-2xl border border-primary/15 bg-primary/[0.04] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FiShield size={19} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-foreground">
              How to scan
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Follow these simple steps to mark your attendance.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            "Open the live QR code on the admin screen.",
            "Start the camera scanner below.",
            "Show your QR code in front of the camera.",
            "Keep the complete QR visible and wait for verification.",
          ].map((instruction, index) => (
            <div
              key={instruction}
              className="flex items-start gap-3 rounded-xl border border-border/70 bg-surface/60 p-3"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-extrabold text-primary">
                0{index + 1}
              </span>

              <p className="text-xs leading-5 text-muted">
                {instruction}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Camera heading */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-foreground">
            Live Camera
          </h3>
          <p className="mt-1 text-xs text-muted">
            Position your QR code within the scanner view.
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <FiCamera size={19} />
        </div>
      </div>

      {/* Camera preview */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-[#080B10] p-2 shadow-inner sm:p-3">
        <div className="relative min-h-[280px] overflow-hidden rounded-xl bg-[#0D1118] sm:min-h-[360px]">
          <div
            id="attendance-qr-reader"
            className="min-h-[280px] w-full sm:min-h-[360px]"
          />

          {/* Animated scanning frame */}
          {scanning && (
            <div className="pointer-events-none absolute inset-4 z-10 sm:inset-8">
              <div className="absolute left-0 top-0 h-10 w-10 rounded-tl-xl border-l-[3px] border-t-[3px] border-primary shadow-[0_0_15px_rgba(244,119,56,0.6)]" />

              <div className="absolute right-0 top-0 h-10 w-10 rounded-tr-xl border-r-[3px] border-t-[3px] border-primary shadow-[0_0_15px_rgba(244,119,56,0.6)]" />

              <div className="absolute bottom-0 left-0 h-10 w-10 rounded-bl-xl border-b-[3px] border-l-[3px] border-primary shadow-[0_0_15px_rgba(244,119,56,0.6)]" />

              <div className="absolute bottom-0 right-0 h-10 w-10 rounded-br-xl border-b-[3px] border-r-[3px] border-primary shadow-[0_0_15px_rgba(244,119,56,0.6)]" />

              <motion.div
                className="absolute left-3 right-3 h-[2px] bg-primary shadow-[0_0_14px_3px_rgba(244,119,56,0.35)]"
                initial={{ top: "8%", opacity: 0.8 }}
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : {
                        top: ["8%", "92%", "8%"],
                        opacity: [0.8, 1, 0.8],
                      }
                }
                transition={{
                  duration: 2.5,
                  repeat: reduceMotion ? 0 : Infinity,
                  ease: "easeInOut",
                }}
              />
            </div>
          )}

          {/* Idle placeholder */}
          {!scanning && !loading && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#0D1118]/80 px-5 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                <FiCamera size={27} />
              </div>

              <p className="text-sm font-bold text-white">
                Camera preview
              </p>

              <p className="mt-2 max-w-xs text-xs leading-5 text-slate-400">
                Start the camera to activate your QR attendance scanner.
              </p>
            </div>
          )}

          {/* Starting overlay */}
          {status === "starting" && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/75">
              <FiRefreshCw
                className="animate-spin text-primary"
                size={30}
              />
              <p className="mt-4 text-sm font-semibold text-white">
                Connecting to camera...
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Please wait
              </p>
            </div>
          )}

          {/* Processing overlay */}
          {status === "processing" && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/75">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                <FiRefreshCw className="animate-spin" size={27} />
              </div>

              <p className="mt-4 text-sm font-bold text-white">
                Verifying your QR code
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Please do not close this page.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            GYMFLOW CAMERA
          </span>

          <span className="flex items-center gap-2 text-[10px] font-semibold text-slate-400">
            <span
              className={`h-2 w-2 rounded-full ${
                scanning
                  ? "animate-pulse bg-emerald-400"
                  : loading
                    ? "animate-pulse bg-yellow-400"
                    : "bg-slate-500"
              }`}
            />
            {scanning ? "LIVE" : loading ? "WORKING" : "STANDBY"}
          </span>
        </div>
      </div>

      {/* Status card */}
      <div
        className={`rounded-2xl border p-4 transition-colors duration-300 ${currentStatus.border} ${currentStatus.background}`}
      >
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 ${currentStatus.text}`}>
            <StatusIcon size={20} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-foreground">
                {currentStatus.label}
              </p>

              {scanning && (
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                  Active
                </span>
              )}
            </div>

            <p className="mt-1 text-xs leading-5 text-muted">
              {currentStatus.description}
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid gap-3 sm:grid-cols-2">
        {!scanning && !loading && (
          <button
            type="button"
            onClick={() => void startScanner()}
            className="group flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-[0_8px_25px_rgba(244,119,56,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_12px_30px_rgba(244,119,56,0.25)] active:translate-y-0"
          >
            {status === "success" ? (
              <FiRefreshCw size={17} />
            ) : (
              <FiCamera size={17} />
            )}

            {status === "success"
              ? "Scan Again"
              : status === "error"
                ? "Try Again"
                : "Start Camera Scanner"}
          </button>
        )}

        {scanning && (
          <button
            type="button"
            onClick={() => {
              void stopScanner();
              setMessage("Scanner stopped. You can restart it anytime.");
              setError("");
            }}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-foreground transition-all duration-300 hover:border-primary hover:text-primary"
          >
            <FiStopCircle size={17} />
            Stop Scanner
          </button>
        )}

        {loading && (
          <div className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-5 py-3 text-sm font-semibold text-primary">
            <FiRefreshCw className="animate-spin" size={17} />
            {status === "starting" ? "Starting camera..." : "Processing..."}
          </div>
        )}

        <div className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface/60 px-4 py-3 text-xs font-medium text-muted">
          <FiShield className="shrink-0 text-primary" size={15} />
          Secure QR verification
        </div>
      </div>

      {/* Result message */}
      {message && (
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            status === "success"
              ? "border-emerald-500/20 bg-emerald-500/5"
              : "border-primary/20 bg-primary/5"
          }`}
        >
          {status === "success" ? (
            <FiCheckCircle
              className="mt-0.5 shrink-0 text-emerald-400"
              size={18}
            />
          ) : (
            <FiInfo
              className="mt-0.5 shrink-0 text-primary"
              size={18}
            />
          )}

          <p
            className={`text-sm leading-6 ${
              status === "success"
                ? "text-emerald-400"
                : "text-foreground"
            }`}
          >
            {message}
          </p>
        </motion.div>
      )}

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-red-500/20 bg-red-500/5 p-4"
        >
          <div className="flex items-center gap-2">
            <FiAlertCircle className="text-red-400" size={18} />
            <p className="text-sm font-bold text-red-400">
              Scanner unsuccessful
            </p>
          </div>

          <p className="mt-2 text-sm leading-6 text-red-300">
            {error}
          </p>

          <p className="mt-3 text-xs leading-5 text-muted">
            Check camera permission and make sure the admin is displaying
            a valid QR code. If the QR code has expired, ask the admin to
            generate a fresh one.
          </p>
        </motion.div>
      )}

      {/* Footer tip */}
      <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-surface/40 p-4">
        <FiZap className="mt-0.5 shrink-0 text-primary" size={16} />

        <p className="text-xs leading-5 text-muted">
          <span className="font-bold text-foreground">Pro tip:</span>{" "}
          Keep your QR code bright, clear and free from screen glare.
          Keep it inside the central orange scanning frame for faster
          detection.
        </p>
      </div>
    </div>
  );
}
