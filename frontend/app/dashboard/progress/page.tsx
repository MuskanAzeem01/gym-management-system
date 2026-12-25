
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { ApiError } from "@/services/api";
import { getMyProfile } from "@/services/authService";

import {
  createMyProgress,
  getMyProgressHistory,
  getMyProgressStatistics,
} from "@/services/progressService";

import type {
  BodyMeasurements,
  ProgressRecord,
  ProgressStatistics,
} from "@/services/progressService";

// =====================================
// CONSTANTS
// =====================================

const measurementFields: {
  key: keyof BodyMeasurements;
  label: string;
}[] = [
  { key: "chest", label: "Chest" },
  { key: "waist", label: "Waist" },
  { key: "hips", label: "Hips" },
  { key: "leftArm", label: "Left Arm" },
  { key: "rightArm", label: "Right Arm" },
  { key: "leftThigh", label: "Left Thigh" },
  { key: "rightThigh", label: "Right Thigh" },
  { key: "neck", label: "Neck" },
];

const getTodayDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Important: No Date() call during initial render.
// This prevents Next.js prerendering errors.
const createEmptyForm = () => ({
  weight: "",
  bodyFatPercentage: "",
  recordedAt: "",
  notes: "",
  measurements: {
    chest: "",
    waist: "",
    hips: "",
    leftArm: "",
    rightArm: "",
    leftThigh: "",
    rightThigh: "",
    neck: "",
  },
});

const formatDate = (date: string) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatNumber = (value: number | null | undefined) => {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "--";
  }

  return Number.isInteger(value) ? String(value) : value.toFixed(1);
};

// =====================================
// PAGE
// =====================================

export default function ProgressPage() {
  const router = useRouter();

  const [history, setHistory] = useState<ProgressRecord[]>([]);
  const [statistics, setStatistics] = useState<ProgressStatistics | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [todayDate, setTodayDate] = useState("");
  const [form, setForm] = useState(createEmptyForm);

  // =====================================
  // CLIENT-SIDE DATE INITIALIZATION
  // =====================================

  useEffect(() => {
    const today = getTodayDate();

    setTodayDate(today);

    setForm((previous) => ({
      ...previous,
      recordedAt: today,
    }));
  }, []);

  // =====================================
  // LOAD PROGRESS
  // =====================================

  const loadProgress = useCallback(async () => {
    setError("");

    try {
      const [historyResponse, statisticsResponse] = await Promise.all([
        getMyProgressHistory(),
        getMyProgressStatistics(),
      ]);

      setHistory(historyResponse.history || []);
      setStatistics(statisticsResponse.statistics);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error ? err.message : "Unable to load progress."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // =====================================
  // VERIFY MEMBER AND INITIALIZE
  // =====================================

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const response = await getMyProfile();

        if (!active) return;

        if (response.user.role !== "member") {
          router.replace(
            response.user.role === "trainer"
              ? "/trainer"
              : "/admin/dashboard"
          );
          return;
        }

        await loadProgress();
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error ? err.message : "Unable to load progress."
        );

        setLoading(false);
      }
    };

    initialize();

    return () => {
      active = false;
    };
  }, [router, loadProgress]);

  // =====================================
  // CLOSE MODAL WITH ESCAPE
  // =====================================

  useEffect(() => {
    if (!showForm) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        setShowForm(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showForm, saving]);

  // =====================================
  // CHART DATA
  // =====================================

  const chartRecords = useMemo(
    () =>
      [...history]
        .filter(
          (record) =>
            typeof record.weight === "number" &&
            Number.isFinite(record.weight) &&
            !Number.isNaN(new Date(record.recordedAt).getTime())
        )
        .sort(
          (a, b) =>
            new Date(a.recordedAt).getTime() -
            new Date(b.recordedAt).getTime()
        ),
    [history]
  );

  const chartPoints = useMemo(() => {
    if (chartRecords.length === 0) return [];

    const weights = chartRecords.map((record) => record.weight as number);

    const minWeight = Math.min(...weights);
    const maxWeight = Math.max(...weights);
    const range = maxWeight - minWeight || 2;
    const padding = range * 0.25;

    const lowerBound = minWeight - padding;
    const upperBound = maxWeight + padding;
    const chartRange = upperBound - lowerBound || 1;

    return chartRecords.map((record, index) => {
      const x =
        chartRecords.length === 1
          ? 320
          : 45 + (index / (chartRecords.length - 1)) * 550;

      const y =
        190 -
        (((record.weight as number) - lowerBound) / chartRange) * 145;

      return { x, y, record };
    });
  }, [chartRecords]);

  const linePath = chartPoints
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
    })
    .join(" ");

  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x} 205 L ${chartPoints[0].x} 205 Z`
      : "";

  // =====================================
  // STATISTICS
  // =====================================

  const currentWeight = statistics?.weight.current;
  const weightChange = statistics?.weight.change;
  const totalRecords = statistics?.totalRecords ?? 0;

  const latestMeasurements =
    statistics?.latestMeasurements?.bodyMeasurements;

  const latestBodyFat = statistics?.latestProgress?.bodyFatPercentage;

  // =====================================
  // MODAL HANDLERS
  // =====================================

  const handleOpenForm = () => {
    setError("");
    setSuccess("");

    setForm((previous) => ({
      ...previous,
      recordedAt: previous.recordedAt || todayDate,
    }));

    setShowForm(true);
  };

  const handleCloseForm = () => {
    if (saving) return;

    setShowForm(false);
    setError("");
  };

  // =====================================
  // SUBMIT PROGRESS
  // =====================================

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    const bodyMeasurements: BodyMeasurements = {};

    measurementFields.forEach(({ key }) => {
      const value = form.measurements[key];

      if (value.trim() !== "") {
        bodyMeasurements[key] = Number(value);
      }
    });

    const hasMeasurements = Object.keys(bodyMeasurements).length > 0;

    if (
      !form.weight.trim() &&
      !form.bodyFatPercentage.trim() &&
      !hasMeasurements
    ) {
      setError("Please enter at least one progress value.");
      return;
    }

    const numericValues = [
      ...(form.weight.trim() ? [Number(form.weight)] : []),
      ...(form.bodyFatPercentage.trim()
        ? [Number(form.bodyFatPercentage)]
        : []),
      ...Object.values(bodyMeasurements),
    ];

    if (
      numericValues.some(
        (value) => !Number.isFinite(value) || value <= 0
      )
    ) {
      setError("Please enter valid positive numbers.");
      return;
    }

    if (
      form.weight.trim() &&
      (Number(form.weight) < 1 || Number(form.weight) > 500)
    ) {
      setError("Weight must be between 1 and 500 kg.");
      return;
    }

    if (
      form.bodyFatPercentage.trim() &&
      Number(form.bodyFatPercentage) > 100
    ) {
      setError("Body fat percentage cannot exceed 100.");
      return;
    }

    if (!form.recordedAt) {
      setError("Please select a record date.");
      return;
    }

    if (todayDate && form.recordedAt > todayDate) {
      setError("Record date cannot be in the future.");
      return;
    }

    const payload = {
      ...(form.weight.trim() && { weight: Number(form.weight) }),
      ...(form.bodyFatPercentage.trim() && {
        bodyFatPercentage: Number(form.bodyFatPercentage),
      }),
      ...(hasMeasurements && { bodyMeasurements }),
      recordedAt: new Date(`${form.recordedAt}T12:00:00`).toISOString(),
      notes: form.notes.trim(),
    };

    setSaving(true);

    try {
      await createMyProgress(payload);

      setForm({
        ...createEmptyForm(),
        recordedAt: todayDate,
      });

      setShowForm(false);
      setSuccess("Your progress record has been saved successfully.");

      await loadProgress();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error ? err.message : "Unable to save progress."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary" />

          <p className="mt-4 text-sm font-medium text-muted">
            Preparing your progress dashboard...
          </p>
        </div>
      </main>
    );
  }

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <main className="min-h-screen overflow-hidden bg-background px-4 py-7 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_12px_#f36b21]" />

              <p className="text-xs font-black tracking-[0.28em] text-primary">
                GYMFLOW / FITNESS TRACKER
              </p>
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              My Progress
            </h1>

            <p className="mt-2 max-w-xl text-sm text-muted">
              Every workout, every measurement, every small improvement
              brings you closer to your goal.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary"
          >
            ← Dashboard
          </Link>
        </header>

        {/* HERO BANNER */}

        <section className="relative mb-7 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[#f36b21]/20 via-surface to-surface p-6 shadow-xl sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
                <span>✦</span>
                YOUR FITNESS JOURNEY
              </span>

              <h2 className="mt-4 text-2xl font-black leading-tight sm:text-3xl">
                Progress takes time.
                <span className="block text-primary">
                  Keep showing up.
                </span>
              </h2>

              <p className="mt-3 text-sm leading-6 text-muted">
                Keep your measurements updated and see how far you have come.
                Your progress is personal — make every record count.
              </p>

              <button
                type="button"
                onClick={handleOpenForm}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
              >
                <span className="text-lg">＋</span>
                Add Progress
              </button>
            </div>

            <div className="relative flex min-w-[180px] items-center justify-center">
              <div className="flex h-36 w-36 items-center justify-center rounded-full border border-primary/30 bg-background/50 shadow-[0_0_50px_rgba(243,107,33,0.12)]">
                <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-2 border-dashed border-primary/50">
                  <span className="text-4xl">🏆</span>

                  <span className="mt-1 text-[10px] font-black tracking-widest text-primary">
                    KEEP GOING
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEEDBACK */}

        {error && !showForm && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400"
          >
            <span className="text-lg">✓</span>
            {success}
          </div>
        )}

        {/* STAT CARDS */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {/* CURRENT WEIGHT */}

          <div className="group relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/15 to-surface p-5 transition hover:-translate-y-1 hover:border-primary/50">
            <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-primary/10 blur-2xl transition group-hover:bg-primary/20" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Current Weight
                </p>

                <p className="mt-3 text-3xl font-black">
                  {formatNumber(currentWeight)}

                  <span className="ml-1 text-sm font-semibold text-muted">
                    {currentWeight !== null && currentWeight !== undefined
                      ? "kg"
                      : ""}
                  </span>
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-2xl">
                ⚖️
              </div>
            </div>

            <p className="relative mt-4 text-xs text-muted">
              Latest recorded body weight
            </p>
          </div>

          {/* WEIGHT CHANGE */}

          <div className="group relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-surface p-5 transition hover:-translate-y-1 hover:border-emerald-500/40">
            <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-emerald-500/10 blur-2xl" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Weight Change
                </p>

                <p
                  className={`mt-3 text-3xl font-black ${
                    weightChange === null || weightChange === undefined
                      ? ""
                      : weightChange < 0
                        ? "text-emerald-400"
                        : weightChange > 0
                          ? "text-primary"
                          : "text-foreground"
                  }`}
                >
                  {weightChange !== null && weightChange !== undefined
                    ? `${weightChange > 0 ? "+" : ""}${formatNumber(weightChange)}`
                    : "--"}

                  {weightChange !== null && weightChange !== undefined && (
                    <span className="ml-1 text-sm font-semibold">kg</span>
                  )}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-2xl">
                📉
              </div>
            </div>

            <p className="relative mt-4 text-xs text-muted">
              Change from first to latest weight
            </p>
          </div>

          {/* TOTAL RECORDS */}

          <div className="group relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-surface p-5 transition hover:-translate-y-1 hover:border-blue-500/40">
            <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-blue-500/10 blur-2xl" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Total Records
                </p>

                <p className="mt-3 text-3xl font-black">
                  {totalRecords}
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-2xl">
                📅
              </div>
            </div>

            <p className="relative mt-4 text-xs text-muted">
              Progress entries saved
            </p>
          </div>

          {/* BODY FAT */}

          <div className="group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 to-surface p-5 transition hover:-translate-y-1 hover:border-purple-500/40">
            <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-purple-500/10 blur-2xl" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Body Fat
                </p>

                <p className="mt-3 text-3xl font-black">
                  {formatNumber(latestBodyFat)}

                  <span className="ml-1 text-sm font-semibold text-muted">
                    {latestBodyFat !== null && latestBodyFat !== undefined
                      ? "%"
                      : ""}
                  </span>
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/15 text-2xl">
                💪
              </div>
            </div>

            <p className="relative mt-4 text-xs text-muted">
              Latest recorded body fat
            </p>
          </div>
        </section>

        {/* WEIGHT CHART */}

        <section className="mt-7 overflow-hidden rounded-3xl border border-border bg-surface shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-5 sm:px-7">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-primary" />

                <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  Performance Analytics
                </p>
              </div>

              <h2 className="mt-2 text-xl font-black">
                Weight Progress
              </h2>

              <p className="mt-1 text-sm text-muted">
                Your weight journey over time
              </p>
            </div>

            <div className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Data points
              </p>

              <p className="mt-0.5 text-lg font-black text-primary">
                {chartRecords.length}
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-7">
            {chartPoints.length === 0 ? (
              <div className="flex min-h-[230px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/40 px-5 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-3xl">
                  📈
                </div>

                <h3 className="mt-4 text-base font-bold">
                  Your chart is waiting
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                  Add your first weight record and your progress trend will
                  appear here.
                </p>

                <button
                  type="button"
                  onClick={handleOpenForm}
                  className="mt-4 rounded-lg border border-primary/40 px-4 py-2 text-sm font-bold text-primary transition hover:bg-primary hover:text-white"
                >
                  + Add First Record
                </button>
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">Latest weight</p>

                    <p className="text-2xl font-black">
                      {formatNumber(currentWeight)}

                      <span className="ml-1 text-sm font-semibold text-muted">
                        kg
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    Weight trend
                  </div>
                </div>

                <div className="w-full overflow-hidden rounded-2xl bg-background/40 p-2 sm:p-4">
                  <svg
                    viewBox="0 0 640 235"
                    role="img"
                    aria-label="Weight progress chart"
                    className="h-auto max-h-[250px] w-full"
                  >
                    <defs>
                      <linearGradient
                        id="weightAreaGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#f36b21"
                          stopOpacity="0.35"
                        />

                        <stop
                          offset="100%"
                          stopColor="#f36b21"
                          stopOpacity="0.01"
                        />
                      </linearGradient>

                      <linearGradient
                        id="weightLineGradient"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                      >
                        <stop offset="0%" stopColor="#fb923c" />
                        <stop offset="100%" stopColor="#f36b21" />
                      </linearGradient>
                    </defs>

                    {[45, 95, 145, 205].map((y) => (
                      <line
                        key={y}
                        x1="30"
                        y1={y}
                        x2="610"
                        y2={y}
                        stroke="currentColor"
                        opacity="0.10"
                        strokeDasharray="5 6"
                      />
                    ))}

                    {chartPoints.length > 1 && (
                      <path
                        d={areaPath}
                        fill="url(#weightAreaGradient)"
                      />
                    )}

                    {chartPoints.length > 1 && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="url(#weightLineGradient)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {chartPoints.map((point, index) => (
                      <g key={point.record._id}>
                        {index === chartPoints.length - 1 && (
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r="13"
                            fill="#f36b21"
                            opacity="0.15"
                          />
                        )}

                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={index === chartPoints.length - 1 ? 6 : 4}
                          fill="#f36b21"
                          stroke="#fff"
                          strokeWidth="2"
                        />

                        <text
                          x={point.x}
                          y={point.y - 15}
                          fill="currentColor"
                          fontSize="11"
                          fontWeight="700"
                          textAnchor="middle"
                        >
                          {formatNumber(point.record.weight as number)}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    First record: {formatDate(chartRecords[0].recordedAt)}
                  </span>

                  <span>
                    Latest record:{" "}
                    {formatDate(
                      chartRecords[chartRecords.length - 1].recordedAt
                    )}
                  </span>
                </div>
              </>
            )}
          </div>
        </section>

        {/* LATEST MEASUREMENTS */}

        <section className="mt-7 rounded-3xl border border-border bg-surface p-5 shadow-lg sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Body Overview
              </p>

              <h2 className="mt-2 text-xl font-black">
                Latest Measurements
              </h2>

              <p className="mt-1 text-sm text-muted">
                Your most recently recorded body measurements
              </p>
            </div>

            <span className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-bold text-primary">
              CM / CENTIMETRES
            </span>
          </div>

          {latestMeasurements &&
          Object.values(latestMeasurements).some(
            (value) => typeof value === "number"
          ) ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {measurementFields.map(({ key, label }, index) => {
                const value = latestMeasurements[key];

                return (
                  <div
                    key={key}
                    className="rounded-2xl border border-border bg-background/50 p-4 transition hover:border-primary/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-muted">
                        {label}
                      </p>

                      <span className="text-sm text-primary">
                        {["◈", "◇", "◎", "↗", "↖", "△", "▽", "○"][index]}
                      </span>
                    </div>

                    <p className="mt-3 text-2xl font-black">
                      {formatNumber(value)}

                      <span className="ml-1 text-xs font-semibold text-muted">
                        cm
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-background/40 p-8 text-center">
              <span className="text-3xl">📏</span>

              <p className="mt-3 font-bold">
                No measurements recorded yet
              </p>

              <p className="mt-1 text-sm text-muted">
                Add your body measurements to see them here.
              </p>

              <button
                type="button"
                onClick={handleOpenForm}
                className="mt-4 text-sm font-bold text-primary hover:underline"
              >
                Add Measurements →
              </button>
            </div>
          )}
        </section>

        {/* PROGRESS HISTORY */}

        <section className="mt-7 overflow-hidden rounded-3xl border border-border bg-surface shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Your Records
              </p>

              <h2 className="mt-2 text-xl font-black">
                Progress History
              </h2>

              <p className="mt-1 text-sm text-muted">
                Every saved record, all in one place.
              </p>
            </div>

            <button
              type="button"
              onClick={loadProgress}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary"
            >
              ↻ Refresh
            </button>
          </div>

          {history.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-3xl">
                🏁
              </div>

              <h3 className="mt-4 font-bold">
                Your journey starts here
              </h3>

              <p className="mt-2 text-sm text-muted">
                Your saved progress records will appear here.
              </p>

              <button
                type="button"
                onClick={handleOpenForm}
                className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
              >
                + Add Your First Progress
              </button>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-background/80 text-[11px] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-6 py-4">Record Date</th>
                      <th className="px-6 py-4">Weight</th>
                      <th className="px-6 py-4">Body Fat</th>
                      <th className="px-6 py-4">Measurements</th>
                      <th className="px-6 py-4">Notes</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((record) => {
                      const measurements = record.bodyMeasurements
                        ? Object.entries(record.bodyMeasurements).filter(
                            ([, value]) => typeof value === "number"
                          )
                        : [];

                      return (
                        <tr
                          key={record._id}
                          className="border-t border-border transition hover:bg-background/60"
                        >
                          <td className="whitespace-nowrap px-6 py-5 font-semibold">
                            {formatDate(record.recordedAt)}
                          </td>

                          <td className="px-6 py-5">
                            {record.weight !== undefined ? (
                              <span className="rounded-lg bg-primary/10 px-2.5 py-1.5 font-bold text-primary">
                                {record.weight} kg
                              </span>
                            ) : (
                              "--"
                            )}
                          </td>

                          <td className="px-6 py-5">
                            {record.bodyFatPercentage !== undefined
                              ? `${record.bodyFatPercentage}%`
                              : "--"}
                          </td>

                          <td className="max-w-[230px] px-6 py-5 text-muted">
                            {measurements.length > 0
                              ? measurements
                                  .map(([key, value]) => {
                                    const label =
                                      measurementFields.find(
                                        (field) => field.key === key
                                      )?.label || key;

                                    return `${label}: ${value} cm`;
                                  })
                                  .join(" · ")
                              : "--"}
                          </td>

                          <td className="max-w-[180px] px-6 py-5 text-muted">
                            {record.notes || "--"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE HISTORY CARDS */}

              <div className="space-y-3 p-4 md:hidden">
                {history.map((record) => {
                  const measurements = record.bodyMeasurements
                    ? Object.entries(record.bodyMeasurements).filter(
                        ([, value]) => typeof value === "number"
                      )
                    : [];

                  return (
                    <div
                      key={record._id}
                      className="rounded-2xl border border-border bg-background/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-bold">
                          {formatDate(record.recordedAt)}
                        </p>

                        <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                          Progress Record
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted">Weight</p>

                          <p className="mt-1 font-bold">
                            {record.weight !== undefined
                              ? `${record.weight} kg`
                              : "--"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-muted">Body Fat</p>

                          <p className="mt-1 font-bold">
                            {record.bodyFatPercentage !== undefined
                              ? `${record.bodyFatPercentage}%`
                              : "--"}
                          </p>
                        </div>
                      </div>

                      {measurements.length > 0 && (
                        <div className="mt-4 border-t border-border pt-3">
                          <p className="mb-2 text-xs font-semibold text-muted">
                            Measurements
                          </p>

                          <div className="flex flex-wrap gap-2">
                            {measurements.map(([key, value]) => {
                              const label =
                                measurementFields.find(
                                  (field) => field.key === key
                                )?.label || key;

                              return (
                                <span
                                  key={key}
                                  className="rounded-lg border border-border px-2 py-1 text-xs"
                                >
                                  {label}: {value} cm
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {record.notes && (
                        <p className="mt-3 border-t border-border pt-3 text-sm text-muted">
                          {record.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="border-t border-border bg-background/40 px-5 py-4 text-xs text-muted sm:px-7">
            <span className="mr-2 text-primary">●</span>
            Progress records are append-only. Previous records are preserved
            and cannot be edited or deleted.
          </div>
        </section>
      </div>

      {/* =====================================
          ADD PROGRESS MODAL
      ===================================== */}

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              handleCloseForm();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="progress-modal-title"
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-primary/20 bg-surface shadow-2xl shadow-black/40"
          >
            {/* MODAL HEADER */}

            <div className="relative flex items-center justify-between gap-4 overflow-hidden border-b border-border bg-gradient-to-r from-primary/15 to-transparent px-5 py-5 sm:px-7">
              <div className="pointer-events-none absolute -right-8 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />

              <div className="relative">
                <p className="text-[10px] font-black tracking-[0.22em] text-primary">
                  GYMFLOW / NEW ENTRY
                </p>

                <h2
                  id="progress-modal-title"
                  className="mt-1 text-xl font-black sm:text-2xl"
                >
                  Add Progress Record
                </h2>

                <p className="mt-1 text-xs text-muted">
                  Record your latest fitness results.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseForm}
                disabled={saving}
                aria-label="Close progress form"
                className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-lg transition hover:border-primary hover:text-primary disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {/* MODAL FORM */}

            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="space-y-7 overflow-y-auto p-5 sm:p-7">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
                  >
                    {error}
                  </div>
                )}

                {/* BASIC INFORMATION */}

                <section>
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      ⚖
                    </div>

                    <div>
                      <h3 className="font-bold">Basic Information</h3>

                      <p className="text-xs text-muted">
                        Enter at least one value.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-semibold text-muted">
                        Weight (kg)
                      </label>

                      <input
                        type="number"
                        min="1"
                        max="500"
                        step="0.1"
                        value={form.weight}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            weight: event.target.value,
                          })
                        }
                        placeholder="e.g. 72.5"
                        className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-semibold text-muted">
                        Body Fat (%)
                      </label>

                      <input
                        type="number"
                        min="0.1"
                        max="100"
                        step="0.1"
                        value={form.bodyFatPercentage}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            bodyFatPercentage: event.target.value,
                          })
                        }
                        placeholder="e.g. 18.5"
                        className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-sm font-semibold text-muted">
                        Record Date
                      </label>

                      <input
                        type="date"
                        max={todayDate || undefined}
                        value={form.recordedAt}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            recordedAt: event.target.value,
                          })
                        }
                        required
                        className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>
                  </div>
                </section>

                {/* BODY MEASUREMENTS */}

                <section className="border-t border-border pt-6">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                      📏
                    </div>

                    <div>
                      <h3 className="font-bold">Body Measurements</h3>

                      <p className="text-xs text-muted">
                        All values are in centimetres (cm). Optional fields.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {measurementFields.map(({ key, label }) => (
                      <div key={key}>
                        <label className="text-xs font-semibold text-muted">
                          {label}
                        </label>

                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          value={form.measurements[key]}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              measurements: {
                                ...form.measurements,
                                [key]: event.target.value,
                              },
                            })
                          }
                          placeholder="cm"
                          className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none transition placeholder:text-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* NOTES */}

                <section className="border-t border-border pt-6">
                  <label className="text-sm font-semibold text-muted">
                    Notes (optional)
                  </label>

                  <textarea
                    rows={3}
                    maxLength={500}
                    value={form.notes}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        notes: event.target.value,
                      })
                    }
                    placeholder="How are you feeling? Any progress worth remembering?"
                    className="mt-2 w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />

                  <p className="mt-1 text-right text-xs text-muted">
                    {form.notes.length}/500
                  </p>
                </section>
              </div>

              {/* MODAL FOOTER */}

              <div className="flex flex-col-reverse gap-3 border-t border-border bg-background/40 p-4 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  disabled={saving}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-bold transition hover:border-primary hover:text-primary disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !todayDate}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-primary/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving Progress..." : "✓ Save Progress"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
