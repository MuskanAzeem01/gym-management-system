
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  FiActivity,
  FiArrowLeft,
  FiArrowUpRight,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiEdit3,
  FiInfo,
  FiLayers,
  FiRefreshCw,
  FiTarget,
  FiTrendingUp,
  FiX,
  FiZap,
} from "react-icons/fi";

import { ApiError } from "@/services/api";
import {
  createWorkoutLog,
  getMyWorkouts,
  getMyWorkoutLogs,
  type WorkoutAssignment,
  type WorkoutLog,
  type WorkoutPlan,
  type Exercise,
} from "@/services/workoutService";

// ============================================
// HELPERS
// ============================================

function getPlan(value: WorkoutPlan | string): WorkoutPlan | null {
  return typeof value === "string" ? null : value;
}

function getExercise(value: Exercise | string): Exercise | null {
  return typeof value === "string" ? null : value;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status: string) {
  switch (status) {
    case "active":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
    case "completed":
      return "border-teal-500/20 bg-teal-500/10 text-teal-400";
    default:
      return "border-red-500/20 bg-red-500/10 text-red-400";
  }
}

const cardAnimation = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

// ============================================
// MAIN PAGE
// ============================================

export default function MemberWorkoutsPage() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [workouts, setWorkouts] = useState<WorkoutAssignment[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const [selectedAssignment, setSelectedAssignment] =
    useState<WorkoutAssignment | null>(null);

  const [selectedExercise, setSelectedExercise] = useState("");
  const [setsCompleted, setSetsCompleted] = useState("3");
  const [repsCompleted, setRepsCompleted] = useState("10");
  const [weightUsed, setWeightUsed] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [notes, setNotes] = useState("");

  const activeWorkouts = workouts.filter(
    (item) => item.status === "active"
  );

  // ============================================
  // DATA
  // ============================================

  const fetchData = useCallback(async () => {
    try {
      const [workoutResponse, logResponse] = await Promise.all([
        getMyWorkouts(),
        getMyWorkoutLogs(),
      ]);

      setWorkouts(workoutResponse.workouts);
      setLogs(logResponse.logs);
      setError("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your workouts."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    await fetchData();
  }, [fetchData]);

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const [workoutResponse, logResponse] = await Promise.all([
          getMyWorkouts(),
          getMyWorkoutLogs(),
        ]);

        if (!active) return;

        setWorkouts(workoutResponse.workouts);
        setLogs(logResponse.logs);
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your workouts."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadInitialData();

    return () => {
      active = false;
    };
  }, [router]);

  // ============================================
  // WORKOUT LOGGING
  // ============================================

  const resetLogForm = () => {
    setSelectedAssignment(null);
    setSelectedExercise("");
    setSetsCompleted("3");
    setRepsCompleted("10");
    setWeightUsed("");
    setDurationMinutes("");
    setNotes("");
  };

  const handleLogWorkout = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedAssignment || !selectedExercise) {
      setError("Please select an exercise.");
      return;
    }

    const sets = Number(setsCompleted);
    const reps = Number(repsCompleted);
    const weight = weightUsed === "" ? undefined : Number(weightUsed);
    const duration =
      durationMinutes === "" ? undefined : Number(durationMinutes);

    if (
      !Number.isInteger(sets) ||
      sets < 1 ||
      !Number.isInteger(reps) ||
      reps < 1
    ) {
      setError("Sets and reps must be positive whole numbers.");
      return;
    }

    if (
      (weight !== undefined &&
        (!Number.isFinite(weight) || weight < 0)) ||
      (duration !== undefined &&
        (!Number.isInteger(duration) || duration < 1))
    ) {
      setError("Please enter valid weight and duration values.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await createWorkoutLog({
        assignment: selectedAssignment._id,
        exercise: selectedExercise,
        setsCompleted: sets,
        repsCompleted: reps,
        ...(weight !== undefined ? { weightUsed: weight } : {}),
        ...(duration !== undefined ? { durationMinutes: duration } : {}),
        notes: notes.trim(),
      });

      setSuccess("Workout logged successfully!");
      resetLogForm();

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save workout log."
      );
    } finally {
      setSaving(false);
    }
  };

  const openLogForm = (assignment: WorkoutAssignment) => {
    setSelectedAssignment(assignment);
    setSelectedExercise("");
    setError("");
    setSuccess("");

    setTimeout(() => {
      document
        .getElementById("workout-log-form")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  // ============================================
  // LOADING
  // ============================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#15191f] text-white">
        <div className="text-center">
          <div className="relative mx-auto h-14 w-14">
            <div className="absolute inset-0 animate-ping rounded-full bg-[#f47738]/20" />
            <div className="absolute inset-1 animate-spin rounded-full border-2 border-[#363d47] border-t-[#f47738]" />
            <FiActivity className="absolute inset-0 m-auto text-xl text-[#f47738]" />
          </div>

          <p className="mt-5 text-sm font-medium text-gray-400">
            Preparing your workout space...
          </p>
        </div>
      </main>
    );
  }

  // ============================================
  // PAGE
  // ============================================

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#15191f] px-4 py-6 text-white sm:px-6 lg:px-8">
      {/* Background effects */}
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-[#f47738]/[0.07] blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 top-[550px] h-96 w-96 rounded-full bg-orange-500/[0.04] blur-[120px]" />

      <div className="relative mx-auto max-w-7xl">
        {/* HEADER */}
        <motion.header
          initial={shouldReduceMotion ? false : { opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2 rounded-xl border border-[#363d47] bg-[#252b33]/80 px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:border-[#f47738]/50 hover:text-[#f47738]"
            >
              <FiArrowLeft className="transition-transform group-hover:-translate-x-1" />
              Dashboard
            </Link>

            <div className="flex items-center gap-2 rounded-full border border-[#f47738]/20 bg-[#f47738]/[0.08] px-3 py-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#f47738]" />
              <span className="text-[10px] font-black tracking-[0.2em] text-[#f47738]">
                GYMFLOW MEMBER
              </span>
            </div>
          </div>

          <div className="mt-8 grid items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-[#f47738]">
                <FiZap />
                Your training space
              </p>

              <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                My <span className="text-[#f47738]">Workouts</span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
                Your assigned training plans, exercise details and workout
                history — all in one place.
              </p>
            </div>

            <div className="hidden h-32 w-32 items-center justify-center rounded-[2rem] border border-[#f47738]/20 bg-gradient-to-br from-[#f47738]/15 to-transparent lg:flex">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#f47738]/10">
                <FiActivity className="text-4xl text-[#f47738]" />
              </div>
            </div>
          </div>
        </motion.header>

        {/* FEEDBACK */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-2xl border border-red-500/25 bg-red-500/[0.08] p-4 text-sm text-red-300"
            >
              <FiInfo className="mt-0.5 shrink-0 text-lg" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="text-red-300/70 transition hover:text-red-200"
              >
                <FiX />
              </button>
            </motion.div>
          )}

          {success && (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role="status"
              className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.08] p-4 text-sm text-emerald-300"
            >
              <FiCheckCircle className="text-lg" />
              <span className="flex-1">{success}</span>
              <button
                type="button"
                onClick={() => setSuccess("")}
                aria-label="Dismiss success message"
                className="text-emerald-300/70 transition hover:text-emerald-200"
              >
                <FiX />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* STATS */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            {
              label: "Total Assignments",
              value: workouts.length,
              icon: FiLayers,
              detail: "All assigned plans",
              color: "text-blue-400",
              background: "bg-blue-400/10",
            },
            {
              label: "Active Plans",
              value: activeWorkouts.length,
              icon: FiTarget,
              detail: "Currently available",
              color: "text-[#f47738]",
              background: "bg-[#f47738]/10",
            },
            {
              label: "Workout Logs",
              value: logs.length,
              icon: FiTrendingUp,
              detail: "Recorded sessions",
              color: "text-teal-400",
              background: "bg-teal-400/10",
            },
          ].map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.label}
                variants={cardAnimation}
                initial="hidden"
                animate="visible"
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.45,
                  delay: shouldReduceMotion ? 0 : index * 0.08,
                }}
                className="group relative overflow-hidden rounded-2xl border border-[#363d47] bg-[#252b33]/80 p-5 transition duration-300 hover:-translate-y-1 hover:border-[#f47738]/30"
              >
                <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/[0.02] blur-2xl transition group-hover:bg-[#f47738]/[0.06]" />

                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-400">
                      {stat.label}
                    </p>

                    <p className="mt-3 text-3xl font-black tracking-tight">
                      {stat.value}
                    </p>

                    <p className="mt-2 text-xs text-gray-500">
                      {stat.detail}
                    </p>
                  </div>

                  <div className={`rounded-xl p-3 ${stat.background} ${stat.color}`}>
                    <Icon className="text-xl" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* ASSIGNED PLANS */}
        <section className="mt-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#f47738]">
                Training schedule
              </p>

              <h2 className="mt-2 text-2xl font-black">
                Assigned Workout Plans
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Explore the plans assigned to your account.
              </p>
            </div>

            <div className="rounded-xl border border-[#363d47] bg-[#252b33] px-3 py-2 text-xs font-semibold text-gray-400">
              {workouts.length} {workouts.length === 1 ? "PLAN" : "PLANS"}
            </div>
          </div>

          {workouts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#363d47] bg-[#252b33]/60 px-6 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f47738]/10">
                <FiActivity className="text-3xl text-[#f47738]" />
              </div>

              <h3 className="mt-5 text-lg font-bold">
                No workouts assigned yet
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                Your trainer&apos;s assigned workout plans will appear here
                when they become available.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 xl:grid-cols-2">
              {workouts.map((assignment, index) => {
                const plan = getPlan(assignment.workoutPlan);

                return (
                  <motion.article
                    key={assignment._id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      delay: shouldReduceMotion ? 0 : index * 0.06,
                    }}
                    className="group overflow-hidden rounded-3xl border border-[#363d47] bg-[#252b33]/90 transition duration-300 hover:border-[#f47738]/35"
                  >
                    {/* Plan heading */}
                    <div className="relative overflow-hidden border-b border-[#363d47] p-5 sm:p-6">
                      <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-[#f47738]/[0.06] blur-3xl transition group-hover:bg-[#f47738]/10" />

                      <div className="relative flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#f47738]">
                            <FiActivity />
                            Training plan
                          </div>

                          <h3 className="text-xl font-black">
                            {plan?.name || "Workout Plan"}
                          </h3>

                          <p className="mt-2 text-sm leading-6 text-gray-400">
                            {plan?.description || "No description available."}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold capitalize ${getStatusStyle(assignment.status)}`}
                        >
                          {assignment.status}
                        </span>
                      </div>

                      <div className="relative mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[#363d47] bg-[#15191f]/70 p-3">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <FiTarget className="text-[#f47738]" />
                            Difficulty
                          </div>

                          <p className="mt-2 text-sm font-bold capitalize text-gray-200">
                            {plan?.difficulty || "N/A"}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#363d47] bg-[#15191f]/70 p-3">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <FiCalendar className="text-[#f47738]" />
                            Plan duration
                          </div>

                          <p className="mt-2 text-sm font-bold text-gray-200">
                            {plan?.durationWeeks ?? "N/A"} weeks
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#363d47] bg-[#15191f]/70 p-3">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <FiCalendar className="text-emerald-400" />
                            Start date
                          </div>

                          <p className="mt-2 text-sm font-bold text-gray-200">
                            {formatDate(assignment.startDate)}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#363d47] bg-[#15191f]/70 p-3">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <FiCalendar className="text-teal-400" />
                            End date
                          </div>

                          <p className="mt-2 text-sm font-bold text-gray-200">
                            {assignment.endDate
                              ? formatDate(assignment.endDate)
                              : "Not specified"}
                          </p>
                        </div>
                      </div>

                      {assignment.notes && (
                        <div className="relative mt-4 flex gap-2 rounded-xl border border-[#f47738]/15 bg-[#f47738]/[0.06] p-3 text-sm text-gray-300">
                          <FiInfo className="mt-0.5 shrink-0 text-[#f47738]" />
                          <p>{assignment.notes}</p>
                        </div>
                      )}
                    </div>

                    {/* Exercises */}
                    <div className="p-5 sm:p-6">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h4 className="flex items-center gap-2 font-bold">
                          <FiActivity className="text-[#f47738]" />
                          Exercises
                        </h4>

                        <span className="rounded-lg bg-[#15191f] px-2.5 py-1 text-xs text-gray-400">
                          {plan?.exercises?.length || 0} exercises
                        </span>
                      </div>

                      {!plan?.exercises?.length ? (
                        <div className="rounded-xl border border-dashed border-[#363d47] bg-[#15191f]/60 p-5 text-center text-sm text-gray-500">
                          Exercise details are unavailable.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {plan.exercises.map((item, exerciseIndex) => {
                            const exercise = getExercise(item.exercise);

                            return (
                              <div
                                key={`${assignment._id}-${exerciseIndex}`}
                                className="rounded-2xl border border-[#363d47] bg-[#15191f]/70 p-4 transition hover:border-[#f47738]/25"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div>
                                    <p className="font-bold text-gray-100">
                                      {exercise?.name || "Exercise"}
                                    </p>

                                    {exercise?.muscleGroup && (
                                      <p className="mt-1 text-xs font-medium text-[#f47738]">
                                        {exercise.muscleGroup}
                                      </p>
                                    )}
                                  </div>

                                  <div className="rounded-lg bg-[#f47738]/10 px-3 py-1.5 text-xs font-bold text-[#f47738]">
                                    {item.sets} sets × {item.reps} reps
                                  </div>
                                </div>

                                <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                                  <FiClock />
                                  {item.restSeconds ?? 60}s rest
                                </div>

                                {exercise?.description && (
                                  <p className="mt-3 text-sm leading-6 text-gray-400">
                                    {exercise.description}
                                  </p>
                                )}

                                {exercise?.instructions?.length ? (
                                  <div className="mt-4 rounded-xl bg-[#252b33]/70 p-3">
                                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                      Instructions
                                    </p>

                                    <ul className="space-y-2">
                                      {exercise.instructions.map(
                                        (instruction, i) => (
                                          <li
                                            key={i}
                                            className="flex gap-2 text-xs leading-5 text-gray-400"
                                          >
                                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f47738]" />
                                            {instruction}
                                          </li>
                                        )
                                      )}
                                    </ul>
                                  </div>
                                ) : null}

                                {item.notes && (
                                  <p className="mt-3 border-t border-[#363d47] pt-3 text-xs text-[#f47738]">
                                    Plan note: {item.notes}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {assignment.status === "active" && (
                        <button
                          type="button"
                          onClick={() => openLogForm(assignment)}
                          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f47738] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#f47738]/10 transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0"
                        >
                          <FiEdit3 />
                          Log This Workout
                          <FiArrowUpRight />
                        </button>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* WORKOUT LOG FORM */}
        <AnimatePresence>
          {selectedAssignment && (
            <motion.section
              id="workout-log-form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              transition={{ duration: 0.3 }}
              className="mt-12 scroll-mt-8 overflow-hidden rounded-3xl border border-[#f47738]/30 bg-[#252b33] shadow-2xl shadow-black/20"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#363d47] bg-gradient-to-r from-[#f47738]/10 to-transparent p-5 sm:p-6">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#f47738]">
                    Workout tracker
                  </p>

                  <h2 className="mt-2 text-xl font-black">
                    Log Completed Exercise
                  </h2>

                  <p className="mt-1 text-sm text-gray-400">
                    {getPlan(selectedAssignment.workoutPlan)?.name ||
                      "Selected workout plan"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetLogForm}
                  className="flex items-center gap-2 rounded-xl border border-[#363d47] px-3 py-2 text-sm font-semibold text-gray-400 transition hover:border-red-400/30 hover:text-red-400"
                >
                  <FiX />
                  Cancel
                </button>
              </div>

              <form
                onSubmit={handleLogWorkout}
                className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7"
              >
                <label className="text-sm font-semibold sm:col-span-2">
                  <span className="mb-2 block text-gray-300">Exercise</span>

                  <select
                    required
                    value={selectedExercise}
                    onChange={(event) =>
                      setSelectedExercise(event.target.value)
                    }
                    className="w-full rounded-xl border border-[#363d47] bg-[#15191f] px-4 py-3.5 text-sm text-white outline-none transition focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/10"
                  >
                    <option value="">Select exercise</option>

                    {getPlan(selectedAssignment.workoutPlan)?.exercises.map(
                      (item, index) => {
                        const exercise = getExercise(item.exercise);

                        return exercise ? (
                          <option
                            key={`${exercise._id}-${index}`}
                            value={exercise._id}
                          >
                            {exercise.name}
                          </option>
                        ) : null;
                      }
                    )}
                  </select>
                </label>

                <label className="text-sm font-semibold">
                  <span className="mb-2 block text-gray-300">
                    Sets Completed
                  </span>

                  <input
                    type="number"
                    min="1"
                    required
                    value={setsCompleted}
                    onChange={(event) =>
                      setSetsCompleted(event.target.value)
                    }
                    className="w-full rounded-xl border border-[#363d47] bg-[#15191f] px-4 py-3.5 text-sm text-white outline-none transition focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/10"
                  />
                </label>

                <label className="text-sm font-semibold">
                  <span className="mb-2 block text-gray-300">
                    Reps Completed
                  </span>

                  <input
                    type="number"
                    min="1"
                    required
                    value={repsCompleted}
                    onChange={(event) =>
                      setRepsCompleted(event.target.value)
                    }
                    className="w-full rounded-xl border border-[#363d47] bg-[#15191f] px-4 py-3.5 text-sm text-white outline-none transition focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/10"
                  />
                </label>

                <label className="text-sm font-semibold">
                  <span className="mb-2 block text-gray-300">
                    Weight Used{" "}
                    <span className="text-gray-500">(optional)</span>
                  </span>

                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={weightUsed}
                    onChange={(event) => setWeightUsed(event.target.value)}
                    placeholder="Enter weight"
                    className="w-full rounded-xl border border-[#363d47] bg-[#15191f] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/10"
                  />
                </label>

                <label className="text-sm font-semibold">
                  <span className="mb-2 block text-gray-300">
                    Duration in Minutes{" "}
                    <span className="text-gray-500">(optional)</span>
                  </span>

                  <input
                    type="number"
                    min="1"
                    value={durationMinutes}
                    onChange={(event) =>
                      setDurationMinutes(event.target.value)
                    }
                    placeholder="Enter duration"
                    className="w-full rounded-xl border border-[#363d47] bg-[#15191f] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/10"
                  />
                </label>

                <label className="text-sm font-semibold sm:col-span-2">
                  <span className="mb-2 block text-gray-300">
                    Notes <span className="text-gray-500">(optional)</span>
                  </span>

                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Add notes about this workout..."
                    className="w-full resize-y rounded-xl border border-[#363d47] bg-[#15191f] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/10"
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#f47738] px-5 py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
                >
                  {saving ? (
                    <>
                      <FiRefreshCw className="animate-spin" />
                      Saving Workout...
                    </>
                  ) : (
                    <>
                      <FiCheckCircle />
                      Save Workout Log
                    </>
                  )}
                </button>
              </form>
            </motion.section>
          )}
        </AnimatePresence>

        {/* WORKOUT HISTORY */}
        <section className="mt-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-400">
                Your activity
              </p>

              <h2 className="mt-2 text-2xl font-black">
                Workout History
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Your previously recorded exercise sessions.
              </p>
            </div>

            <div className="rounded-xl border border-[#363d47] bg-[#252b33] px-3 py-2 text-xs font-semibold text-gray-400">
              {logs.length} RECORDS
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#363d47] bg-[#252b33]/60 px-6 py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-400/10">
                <FiTrendingUp className="text-2xl text-teal-400" />
              </div>

              <h3 className="mt-4 font-bold">No workout logs yet</h3>

              <p className="mt-2 text-sm text-gray-500">
                Your recorded exercise sessions will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#363d47] bg-[#252b33]/90">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-[#363d47] bg-[#15191f]/80 text-xs uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-bold">Exercise</th>
                      <th className="px-5 py-4 font-bold">Sets</th>
                      <th className="px-5 py-4 font-bold">Reps</th>
                      <th className="px-5 py-4 font-bold">Weight</th>
                      <th className="px-5 py-4 font-bold">Duration</th>
                      <th className="px-5 py-4 font-bold">Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {logs.map((log) => {
                      const exercise = getExercise(log.exercise);

                      return (
                        <tr
                          key={log._id}
                          className="border-b border-[#363d47]/70 transition last:border-0 hover:bg-white/[0.02]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f47738]/10 text-[#f47738]">
                                <FiActivity />
                              </div>

                              <span className="font-semibold text-gray-200">
                                {exercise?.name || "Exercise"}
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-gray-300">
                            {log.setsCompleted}
                          </td>

                          <td className="px-5 py-4 text-gray-300">
                            {log.repsCompleted}
                          </td>

                          <td className="px-5 py-4 text-gray-300">
                            {log.weightUsed !== undefined
                              ? log.weightUsed
                              : "—"}
                          </td>

                          <td className="px-5 py-4 text-gray-300">
                            {log.durationMinutes !== undefined
                              ? `${log.durationMinutes} min`
                              : "—"}
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-gray-400">
                            {formatDate(log.workoutDate)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="mt-12 border-t border-[#363d47] py-7 text-center">
          <p className="text-xs font-semibold tracking-wider text-gray-600">
            © {new Date().getFullYear()} GYMFLOW
          </p>

          <p className="mt-2 text-xs text-gray-600">
            Member Portal · Your training, organized.
          </p>
        </footer>
      </div>
    </main>
  );
}
