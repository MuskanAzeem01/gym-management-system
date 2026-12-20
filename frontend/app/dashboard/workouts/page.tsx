"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

function getPlan(value: WorkoutPlan | string): WorkoutPlan | null {
  return typeof value === "string" ? null : value;
}

function getExercise(value: Exercise | string): Exercise | null {
  return typeof value === "string" ? null : value;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MemberWorkoutsPage() {
  const router = useRouter();

  const [workouts, setWorkouts] = useState<WorkoutAssignment[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);

  // Starts as true because data loads as soon as the page mounts.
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

  // Fetches workouts and logs (used after saving a workout log).
  const fetchData = useCallback(async () => {
    try {
      const [workoutResponse, logResponse] = await Promise.all([
        getMyWorkouts(),
        getMyWorkoutLogs(),
      ]);

      setWorkouts(workoutResponse.workouts);
      setLogs(logResponse.logs);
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

  // Used after saving a workout log.
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    await fetchData();
  }, [fetchData]);

  // Initial load when the page mounts.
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

    if (!Number.isInteger(sets) || sets < 1 ||
        !Number.isInteger(reps) || reps < 1) {
      setError("Sets and reps must be positive whole numbers.");
      return;
    }

    if (
      (weight !== undefined && (!Number.isFinite(weight) || weight < 0)) ||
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
      setSelectedAssignment(null);
      setSelectedExercise("");
      setSetsCompleted("3");
      setRepsCompleted("10");
      setWeightUsed("");
      setDurationMinutes("");
      setNotes("");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save workout log."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="mt-4 text-sm text-muted">Loading your workouts...</p>
        </div>
      </main>
    );
  }

  const activeWorkouts = workouts.filter(
    (item) => item.status === "active"
  );

  return (
    <main className="min-h-screen bg-background px-4 py-7 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
          <div>
            <p className="text-xs font-black tracking-[0.2em] text-primary">
              GYMFLOW
            </p>
            <h1 className="mt-2 text-2xl font-black">My Workouts</h1>
            <p className="mt-1 text-sm text-muted">
              View your assigned plans and track your progress.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary"
          >
            ← Dashboard
          </Link>
        </header>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="mt-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
            {success}
          </p>
        )}

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-muted">Total Assignments</p>
            <p className="mt-2 text-3xl font-black">{workouts.length}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-muted">Active Plans</p>
            <p className="mt-2 text-3xl font-black text-primary">
              {activeWorkouts.length}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-muted">Workout Logs</p>
            <p className="mt-2 text-3xl font-black text-teal-400">
              {logs.length}
            </p>
          </div>
        </section>

        <section className="mt-9">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Training schedule
            </p>
            <h2 className="mt-2 text-xl font-bold">Assigned Workout Plans</h2>
          </div>

          {workouts.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-10 text-center">
              <p className="text-4xl">🏋️</p>
              <h3 className="mt-4 text-lg font-bold">No workouts assigned</h3>
              <p className="mt-2 text-sm text-muted">
                Your assigned workout plans will appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {workouts.map((assignment) => {
                const plan = getPlan(assignment.workoutPlan);

                return (
                  <article
                    key={assignment._id}
                    className="rounded-2xl border border-border bg-surface p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold">
                          {plan?.name || "Workout Plan"}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                          {plan?.description || "No description available."}
                        </p>
                      </div>

                      <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                        assignment.status === "active"
                          ? "bg-green-500/10 text-green-400"
                          : assignment.status === "completed"
                            ? "bg-teal-500/10 text-teal-400"
                            : "bg-red-500/10 text-red-400"
                      }`}>
                        {assignment.status}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-background p-3">
                        <p className="text-xs text-muted">Difficulty</p>
                        <p className="mt-1 font-semibold">
                          {plan?.difficulty || "N/A"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-background p-3">
                        <p className="text-xs text-muted">Duration</p>
                        <p className="mt-1 font-semibold">
                          {plan?.durationWeeks ?? "N/A"} weeks
                        </p>
                      </div>
                      <div className="rounded-xl bg-background p-3">
                        <p className="text-xs text-muted">Start Date</p>
                        <p className="mt-1 font-semibold">
                          {formatDate(assignment.startDate)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-background p-3">
                        <p className="text-xs text-muted">End Date</p>
                        <p className="mt-1 font-semibold">
                          {assignment.endDate
                            ? formatDate(assignment.endDate)
                            : "Not specified"}
                        </p>
                      </div>
                    </div>

                    {assignment.notes && (
                      <p className="mt-4 text-sm text-muted">
                        Note: {assignment.notes}
                      </p>
                    )}

                    <div className="mt-5 border-t border-border pt-4">
                      <h4 className="font-bold">Exercises</h4>

                      {!plan?.exercises?.length ? (
                        <p className="mt-3 text-sm text-muted">
                          Exercise details are unavailable.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-3">
                          {plan.exercises.map((item, index) => {
                            const exercise = getExercise(item.exercise);

                            return (
                              <div
                                key={`${assignment._id}-${index}`}
                                className="rounded-xl border border-border bg-background p-4"
                              >
                                <div className="flex flex-wrap justify-between gap-2">
                                  <p className="font-semibold">
                                    {exercise?.name || "Exercise"}
                                  </p>
                                  <span className="text-xs text-primary">
                                    {exercise?.muscleGroup || ""}
                                  </span>
                                </div>

                                <p className="mt-2 text-sm text-muted">
                                  {item.sets} sets × {item.reps} reps
                                  {" · "}
                                  {item.restSeconds ?? 60}s rest
                                </p>

                                {exercise?.description && (
                                  <p className="mt-2 text-sm text-muted">
                                    {exercise.description}
                                  </p>
                                )}

                                {exercise?.instructions?.length ? (
                                  <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-muted">
                                    {exercise.instructions.map((instruction, i) => (
                                      <li key={i}>{instruction}</li>
                                    ))}
                                  </ul>
                                ) : null}

                                {item.notes && (
                                  <p className="mt-2 text-xs text-primary">
                                    Plan note: {item.notes}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {assignment.status === "active" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAssignment(assignment);
                          setSelectedExercise("");
                          setError("");
                          setSuccess("");
                        }}
                        className="mt-5 w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:brightness-110"
                      >
                        Log This Workout
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {selectedAssignment && (
          <section className="mt-9 rounded-2xl border border-primary/30 bg-surface p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  Workout tracker
                </p>
                <h2 className="mt-2 text-xl font-bold">Log Completed Exercise</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAssignment(null)}
                className="rounded-lg border border-border px-3 py-2 text-sm text-muted hover:text-foreground"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleLogWorkout} className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold sm:col-span-2">
                Exercise
                <select
                  required
                  value={selectedExercise}
                  onChange={(event) => setSelectedExercise(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground"
                >
                  <option value="">Select exercise</option>
                  {getPlan(selectedAssignment.workoutPlan)?.exercises.map(
                    (item, index) => {
                      const exercise = getExercise(item.exercise);
                      return exercise ? (
                        <option key={`${exercise._id}-${index}`} value={exercise._id}>
                          {exercise.name}
                        </option>
                      ) : null;
                    }
                  )}
                </select>
              </label>

              <label className="text-sm font-semibold">
                Sets Completed
                <input
                  type="number"
                  min="1"
                  required
                  value={setsCompleted}
                  onChange={(event) => setSetsCompleted(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3"
                />
              </label>

              <label className="text-sm font-semibold">
                Reps Completed
                <input
                  type="number"
                  min="1"
                  required
                  value={repsCompleted}
                  onChange={(event) => setRepsCompleted(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3"
                />
              </label>

              <label className="text-sm font-semibold">
                Weight Used (optional)
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={weightUsed}
                  onChange={(event) => setWeightUsed(event.target.value)}
                  placeholder="e.g. 10"
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3"
                />
              </label>

              <label className="text-sm font-semibold">
                Duration in Minutes (optional)
                <input
                  type="number"
                  min="1"
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(event.target.value)}
                  placeholder="e.g. 30"
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3"
                />
              </label>

              <label className="text-sm font-semibold sm:col-span-2">
                Notes (optional)
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Add your workout notes..."
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3"
                />
              </label>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50 sm:col-span-2"
              >
                {saving ? "Saving..." : "Save Workout Log"}
              </button>
            </form>
          </section>
        )}

        <section className="mt-10">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-400">
              Your activity
            </p>
            <h2 className="mt-2 text-xl font-bold">Workout History</h2>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-8 text-center">
              <p className="text-sm text-muted">
                No workout logs yet. Your completed exercise records will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="border-b border-border bg-background text-muted">
                  <tr>
                    <th className="p-4">Exercise</th>
                    <th className="p-4">Sets</th>
                    <th className="p-4">Reps</th>
                    <th className="p-4">Weight</th>
                    <th className="p-4">Duration</th>
                    <th className="p-4">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
                    const exercise = getExercise(log.exercise);

                    return (
                      <tr key={log._id} className="border-b border-border last:border-0">
                        <td className="p-4 font-semibold">
                          {exercise?.name || "Exercise"}
                        </td>
                        <td className="p-4">{log.setsCompleted}</td>
                        <td className="p-4">{log.repsCompleted}</td>
                        <td className="p-4">
                          {log.weightUsed !== undefined
                            ? `${log.weightUsed}`
                            : "—"}
                        </td>
                        <td className="p-4">
                          {log.durationMinutes !== undefined
                            ? `${log.durationMinutes} min`
                            : "—"}
                        </td>
                        <td className="p-4 text-muted">
                          {formatDate(log.workoutDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs text-muted">
          © {new Date().getFullYear()} GYMFLOW. Member Portal.
        </footer>
      </div>
    </main>
  );
}