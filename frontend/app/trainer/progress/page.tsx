
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  getMyAssignedMembers,
  type TrainerAssignedMember,
} from "@/services/workoutService";

import {
  getAssignedMemberProgressHistory,
  getAssignedMemberProgressStatistics,
  type ProgressRecord,
  type ProgressStatistics,
} from "@/services/progressService";

// =====================================
// MEASUREMENT CONFIGURATION
// =====================================

const measurementConfig: Record<
  string,
  { label: string; color: string; icon: string }
> = {
  chest: {
    label: "Chest",
    color: "from-orange-500/20 to-orange-500/5",
    icon: "◈",
  },
  waist: {
    label: "Waist",
    color: "from-pink-500/20 to-pink-500/5",
    icon: "◎",
  },
  hips: {
    label: "Hips",
    color: "from-purple-500/20 to-purple-500/5",
    icon: "◇",
  },
  leftArm: {
    label: "Left Arm",
    color: "from-blue-500/20 to-blue-500/5",
    icon: "↗",
  },
  rightArm: {
    label: "Right Arm",
    color: "from-cyan-500/20 to-cyan-500/5",
    icon: "↗",
  },
  leftThigh: {
    label: "Left Thigh",
    color: "from-green-500/20 to-green-500/5",
    icon: "⌁",
  },
  rightThigh: {
    label: "Right Thigh",
    color: "from-teal-500/20 to-teal-500/5",
    icon: "⌁",
  },
  neck: {
    label: "Neck",
    color: "from-yellow-500/20 to-yellow-500/5",
    icon: "○",
  },
};

const memberCardAccents = [
  "from-orange-500/20 to-pink-500/5",
  "from-blue-500/20 to-cyan-500/5",
  "from-purple-500/20 to-pink-500/5",
  "from-emerald-500/20 to-teal-500/5",
];

// =====================================
// DATE FORMATTER
// =====================================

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

// =====================================
// WEIGHT CHART
// =====================================

function WeightChart({ history }: { history: ProgressRecord[] }) {
  const records = useMemo(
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

  const chart = useMemo(() => {
    if (!records.length) return null;

    const weights = records.map((record) => record.weight as number);

    const min = Math.min(...weights);
    const max = Math.max(...weights);

    const range = max - min || Math.max(Math.abs(max) * 0.08, 1);

    const points = records.map((record, index) => {
      const x =
        records.length === 1
          ? 400
          : 48 + (index / (records.length - 1)) * 704;

      const weight = record.weight as number;

      const y =
        172 -
        ((weight - (min - range * 0.15)) / (range * 1.3)) * 130;

      return {
        x,
        y,
        weight,
        record,
      };
    });

    const line = points
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
      )
      .join(" ");

    const area = `${line} L ${
      points[points.length - 1].x
    } 190 L ${points[0].x} 190 Z`;

    return {
      points,
      line,
      area,
      min,
      max,
    };
  }, [records]);

  if (!chart) {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/50 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-3xl text-primary">
          ↗
        </div>

        <p className="font-bold">No Weight Data Yet</p>

        <p className="mt-1 text-sm text-muted">
          Weight records will create a visual trend here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Weight range
          </p>

          <p className="mt-1 text-lg font-black">
            {chart.min} – {chart.max}{" "}
            <span className="text-sm font-medium text-muted">kg</span>
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1.5 text-xs font-bold text-orange-400">
          <span className="h-2 w-2 rounded-full bg-orange-400" />
          Weight trend
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#171a24] via-[#191b27] to-[#20202b] p-3 sm:p-5">
        <svg
          viewBox="0 0 800 220"
          role="img"
          aria-label="Member weight progress chart"
          className="h-auto max-h-[245px] w-full overflow-visible"
        >
          <defs>
            <linearGradient
              id="weightAreaGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.38" />
              <stop offset="55%" stopColor="#f472b6" stopOpacity="0.13" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.01" />
            </linearGradient>

            <linearGradient
              id="weightLineGradient"
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="50%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>

            <filter
              id="weightGlow"
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feGaussianBlur stdDeviation="4" result="blur" />

              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {[40, 85, 130, 175].map((y) => (
            <line
              key={y}
              x1="35"
              y1={y}
              x2="765"
              y2={y}
              stroke="#ffffff"
              strokeOpacity="0.10"
              strokeDasharray="5 7"
            />
          ))}

          <path d={chart.area} fill="url(#weightAreaGradient)" />

          {chart.points.length > 1 && (
            <path
              d={chart.line}
              fill="none"
              stroke="url(#weightLineGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#weightGlow)"
            />
          )}

          {chart.points.map((point, index) => (
            <g key={point.record._id}>
              <circle
                cx={point.x}
                cy={point.y}
                r="10"
                fill="#fb923c"
                opacity="0.16"
              />

              <circle
                cx={point.x}
                cy={point.y}
                r="5"
                fill="#fff"
                stroke={index % 2 === 0 ? "#fb923c" : "#c084fc"}
                strokeWidth="3"
              />

              <text
                x={point.x}
                y={Math.max(point.y - 15, 17)}
                fill="#fff"
                fontSize="13"
                fontWeight="700"
                textAnchor="middle"
              >
                {point.weight}
              </text>
            </g>
          ))}

          <text x="35" y="210" fill="#a1a1aa" fontSize="11">
            {formatDate(records[0].recordedAt)}
          </text>

          <text
            x="765"
            y="210"
            fill="#a1a1aa"
            fontSize="11"
            textAnchor="end"
          >
            {formatDate(records[records.length - 1].recordedAt)}
          </text>
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted">
        {records.length} weight{" "}
        {records.length === 1 ? "record" : "records"} plotted in chronological
        order.
      </p>
    </div>
  );
}

// =====================================
// MAIN TRAINER PROGRESS PAGE
// =====================================

export default function TrainerProgressPage() {
  const [members, setMembers] = useState<TrainerAssignedMember[]>([]);

  const [selectedMember, setSelectedMember] =
    useState<TrainerAssignedMember | null>(null);

  const [history, setHistory] = useState<ProgressRecord[]>([]);

  const [statistics, setStatistics] =
    useState<ProgressStatistics | null>(null);

  const [loadingMembers, setLoadingMembers] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // Prevent older member requests from overwriting newer selections.
  const progressRequestId = useRef(0);

  // =====================================
  // LOAD ASSIGNED MEMBERS
  // =====================================

  const loadMembers = useCallback(async () => {
    setLoadingMembers(true);
    setError("");

    try {
      const response = await getMyAssignedMembers();

      setMembers(response.members || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load assigned members."
      );
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  // Invalidate pending requests when the page unmounts.
  useEffect(() => {
    return () => {
      progressRequestId.current += 1;
    };
  }, []);

  // =====================================
  // SELECT MEMBER AND LOAD PROGRESS
  // =====================================

  const selectMember = async (member: TrainerAssignedMember) => {
    const requestId = ++progressRequestId.current;

    setSelectedMember(member);
    setHistory([]);
    setStatistics(null);
    setError("");
    setLoadingProgress(true);

    try {
      const [historyResponse, statisticsResponse] = await Promise.all([
        getAssignedMemberProgressHistory(member._id),
        getAssignedMemberProgressStatistics(member._id),
      ]);

      // Ignore response if another member has been selected.
      if (requestId !== progressRequestId.current) {
        return;
      }

      setHistory(historyResponse.history || []);
      setStatistics(statisticsResponse.statistics);
    } catch (err) {
      if (requestId !== progressRequestId.current) {
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load member progress."
      );
    } finally {
      if (requestId === progressRequestId.current) {
        setLoadingProgress(false);
      }
    }
  };

  // =====================================
  // FILTER MEMBERS
  // =====================================

  const filteredMembers = members.filter((member) =>
    `${member.name || ""} ${member.email || ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  // =====================================
  // DERIVED DATA
  // =====================================

  const latestMeasurements =
    statistics?.latestMeasurements?.bodyMeasurements;

  const weightChange = statistics?.weight.change ?? null;
  const latestWeight = statistics?.weight.current ?? null;

  const formattedWeightChange =
    weightChange !== null
      ? `${weightChange > 0 ? "+" : ""}${weightChange} kg`
      : "--";

  // =====================================
  // UI
  // =====================================

  return (
    <div className="space-y-8 pb-10">
      {/* HERO HEADER */}
      <section className="relative overflow-hidden rounded-3xl border border-orange-500/20 bg-gradient-to-br from-[#24180f] via-[#211a24] to-[#171a27] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-28 right-1/3 h-56 w-56 rounded-full bg-purple-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/10 px-3 py-1.5 text-xs font-bold tracking-wider text-orange-300">
              <span className="h-2 w-2 rounded-full bg-orange-400" />
              TRAINER ANALYTICS
            </div>

            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Member <span className="text-orange-400">Progress</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">
              Understand performance, monitor fitness improvements and follow
              the journey of your assigned members.
            </p>
          </div>

          <button
            type="button"
            onClick={loadMembers}
            disabled={loadingMembers}
            className="relative rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:border-orange-400/50 hover:bg-orange-500/15 disabled:opacity-50"
          >
            {loadingMembers ? "Refreshing..." : "↻ Refresh Members"}
          </button>
        </div>

        <div className="relative mt-7 flex flex-wrap gap-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3">
            <p className="text-xs text-white/50">Assigned Members</p>

            <p className="mt-1 text-2xl font-black text-white">
              {members.length}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3">
            <p className="text-xs text-white/50">Access Level</p>

            <p className="mt-2 text-sm font-bold text-emerald-400">
              Read Only
            </p>
          </div>
        </div>
      </section>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >
          {error}
        </div>
      )}

      {/* ASSIGNED MEMBERS */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              Your Team
            </p>

            <h2 className="mt-1 text-2xl font-black">
              Assigned Members
            </h2>

            <p className="mt-1 text-sm text-muted">
              Choose a member to explore their fitness statistics.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
              ⌕
            </span>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search members..."
              aria-label="Search assigned members"
              className="w-full rounded-xl border border-border bg-surface py-3 pl-10 pr-4 text-sm outline-none transition focus:border-primary"
            />
          </div>
        </div>

        {loadingMembers ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary" />

            <p className="mt-4 text-sm text-muted">
              Loading your team...
            </p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
            <div className="text-4xl">♙</div>

            <h3 className="mt-3 font-bold">
              {members.length
                ? "No Matching Members"
                : "No Members Assigned"}
            </h3>

            <p className="mt-2 text-sm text-muted">
              {members.length
                ? "Try searching with another name or email."
                : "Your assigned members will appear here."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredMembers.map((member, index) => {
              const active = selectedMember?._id === member._id;

              const accent =
                memberCardAccents[index % memberCardAccents.length];

              return (
                <button
                  type="button"
                  key={member._id}
                  onClick={() => void selectMember(member)}
                  aria-pressed={active}
                  className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                    active
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/10"
                      : "border-border bg-surface hover:border-primary/50"
                  }`}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${accent} opacity-60`}
                  />

                  <div className="relative flex items-center gap-4">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-xl font-black text-primary ring-1 ring-white/10`}
                    >
                      {member.name?.charAt(0).toUpperCase() || "M"}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-bold">
                        {member.name}
                      </h3>

                      <p className="mt-1 truncate text-xs text-muted">
                        {member.email}
                      </p>
                    </div>

                    <span
                      className={`text-xl transition group-hover:translate-x-1 ${
                        active ? "text-primary" : "text-muted"
                      }`}
                    >
                      →
                    </span>
                  </div>

                  <div className="relative mt-5 flex items-center justify-between border-t border-border/70 pt-4">
                    <span className="text-xs font-semibold text-muted">
                      {active
                        ? "Currently Selected"
                        : "View Member Progress"}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                        active
                          ? "bg-primary text-white"
                          : "bg-background text-muted"
                      }`}
                    >
                      {active ? "ACTIVE" : "VIEW"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* SELECTED MEMBER PROGRESS */}
      {selectedMember && (
        <section className="space-y-6 border-t border-border pt-8">
          {/* MEMBER HEADER */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/30 to-purple-500/20 text-xl font-black text-primary ring-1 ring-primary/20">
                {selectedMember.name?.charAt(0).toUpperCase() || "M"}
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-primary">
                  Member Analytics
                </p>

                <h2 className="mt-1 text-2xl font-black">
                  {selectedMember.name}
                </h2>

                <p className="mt-1 text-xs text-muted">
                  {selectedMember.email}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Read Only Access
            </span>
          </div>

          {/* LOADING */}
          {loadingProgress ? (
            <div className="rounded-2xl border border-border bg-surface p-12 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary" />

              <p className="mt-4 text-sm text-muted">
                Preparing member analytics...
              </p>
            </div>
          ) : statistics ? (
            <>
              {/* STATISTICS CARDS */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {/* CURRENT WEIGHT */}
                <div className="relative overflow-hidden rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/15 to-orange-500/[0.02] p-5">
                  <div className="absolute -right-5 -top-6 h-24 w-24 rounded-full bg-orange-500/10 blur-2xl" />

                  <div className="relative flex items-center justify-between">
                    <p className="text-sm font-semibold text-muted">
                      Current Weight
                    </p>

                    <span className="text-2xl text-orange-400">
                      ⚖
                    </span>
                  </div>

                  <p className="relative mt-5 text-3xl font-black">
                    {latestWeight !== null
                      ? `${latestWeight} kg`
                      : "--"}
                  </p>

                  <p className="relative mt-2 text-xs text-muted">
                    Latest recorded weight
                  </p>
                </div>

                {/* WEIGHT CHANGE */}
                <div className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/15 to-purple-500/[0.02] p-5">
                  <div className="absolute -right-5 -top-6 h-24 w-24 rounded-full bg-purple-500/10 blur-2xl" />

                  <div className="relative flex items-center justify-between">
                    <p className="text-sm font-semibold text-muted">
                      Weight Change
                    </p>

                    <span className="text-2xl text-purple-400">
                      ↗
                    </span>
                  </div>

                  <p className="relative mt-5 text-3xl font-black text-purple-400">
                    {formattedWeightChange}
                  </p>

                  <p className="relative mt-2 text-xs text-muted">
                    First to latest weight
                  </p>
                </div>

                {/* TOTAL RECORDS */}
                <div className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/15 to-cyan-500/[0.02] p-5">
                  <div className="absolute -right-5 -top-6 h-24 w-24 rounded-full bg-cyan-500/10 blur-2xl" />

                  <div className="relative flex items-center justify-between">
                    <p className="text-sm font-semibold text-muted">
                      Total Records
                    </p>

                    <span className="text-2xl text-cyan-400">
                      ▤
                    </span>
                  </div>

                  <p className="relative mt-5 text-3xl font-black text-cyan-400">
                    {statistics.totalRecords}
                  </p>

                  <p className="relative mt-2 text-xs text-muted">
                    Saved progress entries
                  </p>
                </div>
              </div>

              {/* WEIGHT CHART */}
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-primary">
                      Performance Overview
                    </p>

                    <h3 className="mt-1 text-xl font-black">
                      Weight Journey
                    </h3>

                    <p className="mt-1 text-xs text-muted">
                      Visual overview of recorded weight over time.
                    </p>
                  </div>

                  <span className="rounded-lg bg-orange-500/10 px-3 py-2 text-xs font-bold text-orange-400">
                    FITNESS TREND
                  </span>
                </div>

                <WeightChart history={history} />
              </div>

              {/* BODY MEASUREMENTS */}
              <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-primary">
                      Body Analytics
                    </p>

                    <h3 className="mt-1 text-xl font-black">
                      Latest Measurements
                    </h3>
                  </div>

                  <span className="rounded-full bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-400">
                    Latest available record
                  </span>
                </div>

                {latestMeasurements &&
                Object.values(latestMeasurements).some(
                  (value) => typeof value === "number"
                ) ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {Object.entries(latestMeasurements).map(
                      ([key, value]) => {
                        const config = measurementConfig[key];

                        if (typeof value !== "number") return null;

                        return (
                          <div
                            key={key}
                            className={`rounded-2xl border border-border bg-gradient-to-br ${
                              config?.color ||
                              "from-primary/10 to-transparent"
                            } p-4 transition hover:-translate-y-1`}
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-semibold text-muted">
                                {config?.label || key}
                              </p>

                              <span className="text-lg text-primary">
                                {config?.icon || "◈"}
                              </span>
                            </div>

                            <p className="mt-4 text-2xl font-black">
                              {value}

                              <span className="ml-1 text-xs font-semibold text-muted">
                                cm
                              </span>
                            </p>
                          </div>
                        );
                      }
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-background p-8 text-center">
                    <p className="font-bold">
                      No Measurements Available
                    </p>

                    <p className="mt-2 text-sm text-muted">
                      This member has not recorded body measurements yet.
                    </p>
                  </div>
                )}
              </div>

              {/* PROGRESS HISTORY */}
              <div className="overflow-hidden rounded-2xl border border-border bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-primary">
                      Activity Records
                    </p>

                    <h3 className="mt-1 text-xl font-black">
                      Progress History
                    </h3>

                    <p className="mt-1 text-xs text-muted">
                      Complete history of this member&apos;s progress.
                    </p>
                  </div>

                  <span className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-bold text-primary">
                    {history.length} Records
                  </span>
                </div>

                {history.length === 0 ? (
                  <div className="p-10 text-center">
                    <p className="font-bold">
                      No Progress Records
                    </p>

                    <p className="mt-2 text-sm text-muted">
                      This member has not added any progress records yet.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-background text-[11px] uppercase tracking-wider text-muted">
                        <tr>
                          <th className="px-5 py-4">Date</th>
                          <th className="px-5 py-4">Weight</th>
                          <th className="px-5 py-4">Body Fat</th>
                          <th className="px-5 py-4">Measurements</th>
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
                              <td className="whitespace-nowrap px-5 py-4 font-semibold">
                                {formatDate(record.recordedAt)}
                              </td>

                              <td className="px-5 py-4">
                                {typeof record.weight === "number" ? (
                                  <span className="rounded-lg bg-orange-500/10 px-2.5 py-1.5 font-bold text-orange-400">
                                    {record.weight} kg
                                  </span>
                                ) : (
                                  "--"
                                )}
                              </td>

                              <td className="px-5 py-4">
                                {typeof record.bodyFatPercentage ===
                                "number" ? (
                                  <span className="rounded-lg bg-purple-500/10 px-2.5 py-1.5 font-bold text-purple-400">
                                    {record.bodyFatPercentage}%
                                  </span>
                                ) : (
                                  "--"
                                )}
                              </td>

                              <td className="max-w-[330px] px-5 py-4 text-xs leading-6 text-muted">
                                {measurements.length
                                  ? measurements
                                      .map(
                                        ([key, value]) =>
                                          `${
                                            measurementConfig[key]?.label ||
                                            key
                                          }: ${value} cm`
                                      )
                                      .join(" · ")
                                  : "--"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="border-t border-border bg-background/50 px-5 py-3">
                  <p className="text-xs text-muted">
                    <span className="mr-1 text-emerald-400">●</span>
                    Trainer access is read-only. Member records cannot be
                    modified from this page.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">
              No progress statistics available.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
