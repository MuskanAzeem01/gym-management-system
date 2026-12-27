"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FiActivity,
  FiArrowLeft,
  FiArrowUpRight,
  FiAward,
  FiBarChart2,
  FiCalendar,
  FiCheckCircle,
  FiClipboard,
  FiClock,
  FiEdit3,
  FiInfo,
  FiPlus,
  FiRefreshCw,
  FiSave,
  FiTarget,
  FiTrendingUp,
  FiX,
} from "react-icons/fi";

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

const getTodayDate = () => {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

const formatDate = (date: string) => {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Invalid date";

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatNumber = (value: number | null | undefined) => {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(value)
  ) {
    return "--";
  }

  return Number.isInteger(value) ? String(value) : value.toFixed(1);
};

// =====================================
// SMALL COMPONENTS
// =====================================

function SectionHeading({
  eyebrow,
  title,
  description,
  icon,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
        {icon}
      </div>

      <div>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">
          {eyebrow}
        </p>

        <h2 className="mt-1 text-xl font-black tracking-tight">
          {title}
        </h2>

        <p className="mt-1 text-sm text-muted">
          {description}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  unit,
  description,
  icon,
  accent,
}: {
  label: string;
  value: string | number;
  unit?: string;
  description: string;
  icon: ReactNode;
  accent: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-lg shadow-black/5"
    >
      <div
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-current blur-3xl opacity-5 transition-opacity group-hover:opacity-15 ${accent}`}
      />

      <div className="relative flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          {label}
        </p>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl bg-background text-xl ${accent}`}
        >
          {icon}
        </div>
      </div>

      <div className="relative mt-5 flex items-baseline gap-1.5">
        <span className="text-3xl font-black tracking-tight">
          {value}
        </span>

        {unit && (
          <span className="text-sm font-semibold text-muted">
            {unit}
          </span>
        )}
      </div>

      <p className="relative mt-2 text-xs text-muted">
        {description}
      </p>
    </motion.div>
  );
}

// =====================================
// PAGE
// =====================================

export default function ProgressPage() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const [history, setHistory] = useState<ProgressRecord[]>([]);
  const [statistics, setStatistics] =
    useState<ProgressStatistics | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [todayDate, setTodayDate] = useState("");
  const [form, setForm] = useState(createEmptyForm);

  const transition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.35 };

  // =====================================
  // DATE INITIALIZATION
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
      const [historyResponse, statisticsResponse] =
        await Promise.all([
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
        err instanceof Error
          ? err.message
          : "Unable to load progress."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // =====================================
  // VERIFY MEMBER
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
          err instanceof Error
            ? err.message
            : "Unable to load progress."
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
  // ESCAPE HANDLER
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

    const weights = chartRecords.map(
      (record) => record.weight as number
    );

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
        (((record.weight as number) - lowerBound) / chartRange) *
          145;

      return { x, y, record };
    });
  }, [chartRecords]);

  const linePath = chartPoints
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${
          chartPoints[chartPoints.length - 1].x
        } 205 L ${chartPoints[0].x} 205 Z`
      : "";

  // =====================================
  // STATISTICS
  // =====================================

  const currentWeight = statistics?.weight.current;
  const weightChange = statistics?.weight.change;
  const totalRecords = statistics?.totalRecords ?? 0;

  const latestMeasurements =
    statistics?.latestMeasurements?.bodyMeasurements;

  const latestBodyFat =
    statistics?.latestProgress?.bodyFatPercentage;

  // =====================================
  // FORM HANDLERS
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

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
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

    const hasMeasurements =
      Object.keys(bodyMeasurements).length > 0;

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
      ...(form.weight.trim() && {
        weight: Number(form.weight),
      }),
      ...(form.bodyFatPercentage.trim() && {
        bodyFatPercentage: Number(form.bodyFatPercentage),
      }),
      ...(hasMeasurements && {
        bodyMeasurements,
      }),
      recordedAt: new Date(
        `${form.recordedAt}T12:00:00`
      ).toISOString(),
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
      setSuccess(
        "Your progress record has been saved successfully."
      );

      await loadProgress();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save progress."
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
          <div className="relative mx-auto h-14 w-14">
            <div className="absolute inset-0 rounded-full border-4 border-border" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-primary" />

            <FiActivity
              className="absolute inset-0 m-auto text-primary"
              size={19}
            />
          </div>

          <p className="mt-5 text-sm font-semibold text-muted">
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
    <main className="min-h-screen overflow-hidden bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}

        <motion.header
          initial={reducedMotion ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transition}
          className="mb-8 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_12px_#f47738]" />

              <p className="text-[10px] font-black tracking-[0.25em] text-primary">
                GYMFLOW / FITNESS TRACKER
              </p>
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              My Progress
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Review your saved records, activity history and personal
              milestones.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold transition hover:border-primary hover:text-primary"
          >
            <FiArrowLeft />
            Dashboard
          </Link>
        </motion.header>

        {/* HERO */}

        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.05 }}
          className="relative mb-7 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-[#f47738]/15 via-surface to-surface p-6 shadow-xl sm:p-8"
        >
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-[10px] font-black tracking-widest text-primary">
                <FiActivity />
                YOUR FITNESS JOURNEY
              </span>

              <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">
                Your journey.
                <span className="block text-primary">
                  Your records. Your pace.
                </span>
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-7 text-muted">
                Keep your records organized, review previous entries and
                maintain a consistent overview of your fitness journey.
              </p>

              <button
                type="button"
                onClick={handleOpenForm}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
              >
                <FiPlus size={18} />
                Add Progress Record
              </button>
            </div>

            <div className="relative flex items-center justify-center md:pr-8">
              <div className="flex h-40 w-40 items-center justify-center rounded-full border border-primary/30 bg-background/40 shadow-[0_0_65px_rgba(244,119,56,0.13)]">
                <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full border-2 border-dashed border-primary/40">
                  <FiAward size={40} className="text-primary" />

                  <span className="mt-3 text-[10px] font-black tracking-[0.2em] text-primary">
                    KEEP GOING
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* FEEDBACK */}

        <AnimatePresence>
          {error && !showForm && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
            >
              <FiInfo className="mt-0.5 shrink-0" />
              {error}
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role="status"
              className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-400"
            >
              <FiCheckCircle size={19} />
              {success}
            </motion.div>
          )}
        </AnimatePresence>

        {/* STATISTICS */}

        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.1 }}
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            label="Current Weight"
            value={formatNumber(currentWeight)}
            unit={
              currentWeight !== null && currentWeight !== undefined
                ? "kg"
                : undefined
            }
            description="Latest recorded value"
            icon={<FiActivity />}
            accent="text-primary"
          />

          <StatCard
            label="Weight Change"
            value={
              weightChange !== null && weightChange !== undefined
                ? `${weightChange > 0 ? "+" : ""}${formatNumber(
                    weightChange
                  )}`
                : "--"
            }
            unit={
              weightChange !== null && weightChange !== undefined
                ? "kg"
                : undefined
            }
            description="Change between first and latest record"
            icon={<FiTrendingUp />}
            accent="text-emerald-400"
          />

          <StatCard
            label="Total Records"
            value={totalRecords}
            description="Saved progress entries"
            icon={<FiClipboard />}
            accent="text-blue-400"
          />

          <StatCard
            label="Body Fat"
            value={formatNumber(latestBodyFat)}
            unit={
              latestBodyFat !== null && latestBodyFat !== undefined
                ? "%"
                : undefined
            }
            description="Latest recorded value"
            icon={<FiTarget />}
            accent="text-purple-400"
          />
        </motion.section>

        {/* CHART */}

        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.15 }}
          className="mt-7 overflow-hidden rounded-3xl border border-border bg-surface shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-5 sm:px-7">
            <SectionHeading
              eyebrow="Performance Analytics"
              title="Weight Progress"
              description="Review your recorded values over time."
              icon={<FiBarChart2 size={21} />}
            />

            <div className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Data points
              </p>

              <p className="mt-0.5 text-xl font-black text-primary">
                {chartRecords.length}
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-7">
            {chartPoints.length === 0 ? (
              <div className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/40 px-5 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <FiBarChart2 size={30} />
                </div>

                <h3 className="mt-4 text-base font-bold">
                  No chart data available
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                  Saved records containing a weight value will appear in
                  this chart.
                </p>

                <button
                  type="button"
                  onClick={handleOpenForm}
                  className="mt-5 rounded-xl border border-primary/40 px-4 py-2.5 text-sm font-bold text-primary transition hover:bg-primary hover:text-white"
                >
                  <FiPlus className="mr-2 inline" />
                  Add Record
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-muted">
                      Latest recorded value
                    </p>

                    <p className="mt-1 text-2xl font-black">
                      {formatNumber(currentWeight)}
                      <span className="ml-1 text-sm font-semibold text-muted">
                        kg
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-2 text-xs font-bold text-primary">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    Weight trend
                  </div>
                </div>

                <div className="w-full overflow-hidden rounded-2xl border border-border bg-background/50 p-2 sm:p-4">
                  <svg
                    viewBox="0 0 640 235"
                    role="img"
                    aria-label="Weight progress chart"
                    className="h-auto max-h-[280px] w-full"
                  >
                    <defs>
                      <linearGradient
                        id="progressAreaGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#f47738"
                          stopOpacity="0.32"
                        />
                        <stop
                          offset="100%"
                          stopColor="#f47738"
                          stopOpacity="0.01"
                        />
                      </linearGradient>

                      <linearGradient
                        id="progressLineGradient"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                      >
                        <stop offset="0%" stopColor="#fb923c" />
                        <stop offset="100%" stopColor="#f47738" />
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
                        fill="url(#progressAreaGradient)"
                      />
                    )}

                    {chartPoints.length > 1 && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="url(#progressLineGradient)"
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
                            fill="#f47738"
                            opacity="0.15"
                          />
                        )}

                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={
                            index === chartPoints.length - 1 ? 6 : 4
                          }
                          fill="#f47738"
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

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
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
        </motion.section>

        {/* MEASUREMENTS */}

        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.2 }}
          className="mt-7 rounded-3xl border border-border bg-surface p-5 shadow-lg sm:p-7"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <SectionHeading
              eyebrow="Body Overview"
              title="Latest Measurements"
              description="Your most recently recorded measurements."
              icon={<FiActivity size={21} />}
            />

            <span className="rounded-xl border border-primary/20 bg-primary/10 px-3 py-2 text-[10px] font-black tracking-wider text-primary">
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
                  <motion.div
                    key={key}
                    whileHover={{ y: -3 }}
                    className="rounded-2xl border border-border bg-background/50 p-4 transition hover:border-primary/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-muted">
                        {label}
                      </p>

                      <span className="text-sm text-primary">
                        {
                          ["◈", "◇", "◎", "↗", "↖", "△", "▽", "○"][
                            index
                          ]
                        }
                      </span>
                    </div>

                    <p className="mt-3 text-2xl font-black">
                      {formatNumber(value)}
                      <span className="ml-1 text-xs font-semibold text-muted">
                        cm
                      </span>
                    </p>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-background/40 p-8 text-center">
              <FiActivity className="mx-auto text-3xl text-primary" />

              <p className="mt-3 font-bold">
                No measurements recorded yet
              </p>

              <p className="mt-1 text-sm text-muted">
                Saved measurements will appear here.
              </p>

              <button
                type="button"
                onClick={handleOpenForm}
                className="mt-4 text-sm font-bold text-primary hover:underline"
              >
                Add Measurements <FiArrowUpRight className="inline" />
              </button>
            </div>
          )}
        </motion.section>

        {/* HISTORY */}

        <motion.section
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.25 }}
          className="mt-7 overflow-hidden rounded-3xl border border-border bg-surface shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-5 sm:p-7">
            <SectionHeading
              eyebrow="Your Records"
              title="Progress History"
              description="Your saved records in one place."
              icon={<FiCalendar size={21} />}
            />

            <button
              type="button"
              onClick={loadProgress}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-bold transition hover:border-primary hover:text-primary"
            >
              <FiRefreshCw />
              Refresh
            </button>
          </div>

          {history.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <FiClock size={30} />
              </div>

              <h3 className="mt-4 font-bold">No records yet</h3>

              <p className="mt-2 text-sm text-muted">
                Your saved progress records will appear here.
              </p>

              <button
                type="button"
                onClick={handleOpenForm}
                className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
              >
                <FiPlus className="mr-2 inline" />
                Add First Record
              </button>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-background/80 text-[10px] uppercase tracking-wider text-muted">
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
                        ? Object.entries(
                            record.bodyMeasurements
                          ).filter(
                            ([, value]) => typeof value === "number"
                          )
                        : [];

                      return (
                        <tr
                          key={record._id}
                          className="border-t border-border transition hover:bg-background/50"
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

                          <td className="max-w-[250px] px-6 py-5 text-xs leading-6 text-muted">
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

                          <td className="max-w-[180px] px-6 py-5 text-xs text-muted">
                            {record.notes || "--"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS */}

              <div className="space-y-3 p-4 md:hidden">
                {history.map((record) => {
                  const measurements = record.bodyMeasurements
                    ? Object.entries(
                        record.bodyMeasurements
                      ).filter(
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

                        <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
                          PROGRESS RECORD
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-4">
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

          <div className="border-t border-border bg-background/40 px-5 py-4 text-xs leading-5 text-muted sm:px-7">
            <FiInfo className="mr-2 inline text-primary" />
            Progress records are append-only. Previous records are
            preserved and cannot be edited or deleted.
          </div>
        </motion.section>
      </div>

      {/* ADD PROGRESS MODAL */}

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !saving
              ) {
                handleCloseForm();
              }
            }}
          >
            <motion.div
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, y: 25, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="progress-modal-title"
              className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-primary/20 bg-surface shadow-2xl shadow-black/50"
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
                    Enter the information you want to record.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseForm}
                  disabled={saving}
                  aria-label="Close progress form"
                  className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-lg transition hover:border-primary hover:text-primary disabled:opacity-50"
                >
                  <FiX />
                </button>
              </div>

              {/* FORM */}

              <form
                onSubmit={handleSubmit}
                className="flex min-h-0 flex-1 flex-col"
              >
                <div className="space-y-7 overflow-y-auto p-5 sm:p-7">
                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
                    >
                      <FiInfo className="mt-0.5 shrink-0" />
                      {error}
                    </div>
                  )}

                  {/* BASIC INFORMATION */}

                  <section>
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <FiActivity size={19} />
                      </div>

                      <div>
                        <h3 className="font-bold">
                          Basic Information
                        </h3>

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
                            setForm((previous) => ({
                              ...previous,
                              weight: event.target.value,
                            }))
                          }
                          placeholder="Enter value"
                          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10"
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
                            setForm((previous) => ({
                              ...previous,
                              bodyFatPercentage: event.target.value,
                            }))
                          }
                          placeholder="Enter value"
                          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10"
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
                            setForm((previous) => ({
                              ...previous,
                              recordedAt: event.target.value,
                            }))
                          }
                          required
                          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />
                      </div>
                    </div>
                  </section>

                  {/* MEASUREMENTS */}

                  <section className="border-t border-border pt-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                        <FiActivity size={19} />
                      </div>

                      <div>
                        <h3 className="font-bold">
                          Body Measurements
                        </h3>

                        <p className="text-xs text-muted">
                          Values in centimetres (cm). All fields are
                          optional.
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
                              setForm((previous) => ({
                                ...previous,
                                measurements: {
                                  ...previous.measurements,
                                  [key]: event.target.value,
                                },
                              }))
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
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                        <FiEdit3 size={18} />
                      </div>

                      <div>
                        <h3 className="font-bold">Personal Notes</h3>

                        <p className="text-xs text-muted">
                          Add optional notes to this record.
                        </p>
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      maxLength={500}
                      value={form.notes}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          notes: event.target.value,
                        }))
                      }
                      placeholder="Write your notes here..."
                      className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/10"
                    />

                    <p className="mt-1 text-right text-xs text-muted">
                      {form.notes.length}/500
                    </p>
                  </section>
                </div>

                {/* FOOTER */}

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
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-primary/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Saving Progress...
                      </>
                    ) : (
                      <>
                        <FiSave />
                        Save Progress
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}