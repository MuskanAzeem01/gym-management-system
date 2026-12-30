"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FiActivity,
  FiPlus,
  FiTrash2,
  FiUsers,
  FiBookOpen,
  FiRefreshCw,
  FiCheckCircle,
} from "react-icons/fi";

import {
  assignWorkout,
  createWorkoutPlan,
  getExercises,
  getMyAssignedMembers,
  getWorkoutPlans,
  type Exercise,
  type TrainerAssignedMember,
  type WorkoutPlan,
  type WorkoutDifficulty,
} from "@/services/workoutService";

const difficulties: WorkoutDifficulty[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
];

interface PlanExercise {
  exercise: string;
  sets: number;
  reps: number;
  restSeconds: number;
  notes: string;
}

const emptyExercise: PlanExercise = {
  exercise: "",
  sets: 3,
  reps: 10,
  restSeconds: 60,
  notes: "",
};

export default function TrainerWorkoutsPage() {
  const router = useRouter();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [members, setMembers] = useState<TrainerAssignedMember[]>([]);
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);

  const [loading, setLoading] = useState(true);
  const [savingPlan, setSavingPlan] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [planName, setPlanName] = useState("");
  const [description, setDescription] = useState("");
  const [durationWeeks, setDurationWeeks] = useState("4");
  const [difficulty, setDifficulty] =
    useState<WorkoutDifficulty>("Beginner");
  const [planExercises, setPlanExercises] =
    useState<PlanExercise[]>([{ ...emptyExercise }]);

  const [selectedPlan, setSelectedPlan] = useState("");
  const [selectedMember, setSelectedMember] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [exerciseResponse, memberResponse, planResponse] =
        await Promise.all([
          getExercises(),
          getMyAssignedMembers(),
          getWorkoutPlans(),
        ]);

      setExercises(exerciseResponse.exercises || []);
      setMembers(memberResponse.members || []);
      setPlans(planResponse.plans || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load workout management data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  let cancelled = false;

  const fetchInitialData = async () => {
    try {
      const [
        exerciseResponse,
        memberResponse,
        planResponse,
      ] = await Promise.all([
        getExercises(),
        getMyAssignedMembers(),
        getWorkoutPlans(),
      ]);

      if (!cancelled) {
        setExercises(exerciseResponse.exercises || []);
        setMembers(memberResponse.members || []);
        setPlans(planResponse.plans || []);
      }
    } catch (err) {
      if (!cancelled) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load workout management data."
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  void fetchInitialData();

  return () => {
    cancelled = true;
  };
}, []);

  const updatePlanExercise = (
    index: number,
    field: keyof PlanExercise,
    value: string | number
  ) => {
    setPlanExercises((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const addExerciseRow = () => {
    setPlanExercises((current) => [
      ...current,
      { ...emptyExercise },
    ]);
  };

  const removeExerciseRow = (index: number) => {
    setPlanExercises((current) =>
      current.length === 1
        ? current
        : current.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  const resetPlanForm = () => {
    setPlanName("");
    setDescription("");
    setDurationWeeks("4");
    setDifficulty("Beginner");
    setPlanExercises([{ ...emptyExercise }]);
  };

  const handleCreatePlan = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!planName.trim()) {
      setError("Workout plan name is required.");
      return;
    }

    const duration = Number(durationWeeks);

    if (!Number.isInteger(duration) || duration < 1) {
      setError("Duration must be at least one week.");
      return;
    }

    if (
      planExercises.some(
        (item) =>
          !item.exercise ||
          !Number.isInteger(item.sets) ||
          item.sets < 1 ||
          !Number.isInteger(item.reps) ||
          item.reps < 1 ||
          !Number.isInteger(item.restSeconds) ||
          item.restSeconds < 0
      )
    ) {
      setError("Please complete all exercise details correctly.");
      return;
    }

    const uniqueExercises = new Set(
      planExercises.map((item) => item.exercise)
    );

    if (uniqueExercises.size !== planExercises.length) {
      setError("An exercise can only be added once to a plan.");
      return;
    }

    try {
      setSavingPlan(true);

      await createWorkoutPlan({
        name: planName.trim(),
        description: description.trim(),
        durationWeeks: duration,
        difficulty,
        exercises: planExercises.map((item) => ({
          exercise: item.exercise,
          sets: item.sets,
          reps: item.reps,
          restSeconds: item.restSeconds,
          notes: item.notes.trim(),
        })),
      });

      setSuccess("Workout plan created successfully.");
      resetPlanForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create workout plan."
      );
    } finally {
      setSavingPlan(false);
    }
  };

  const handleAssignWorkout = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedPlan || !selectedMember) {
      setError("Please select a workout plan and member.");
      return;
    }

    try {
      setAssigning(true);

      await assignWorkout({
        member: selectedMember,
        workoutPlan: selectedPlan,
        notes: assignmentNotes.trim(),
      });

      setSuccess("Workout assigned successfully. The member will be notified.");
      setSelectedPlan("");
      setSelectedMember("");
      setAssignmentNotes("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to assign workout."
      );
    } finally {
      setAssigning(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#363d47] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738]";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-300";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#15191f] text-white">
        <div className="text-center">
          <FiRefreshCw className="mx-auto animate-spin text-3xl text-[#f47738]" />
          <p className="mt-4 text-sm text-gray-400">
            Loading workout management...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#15191f] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-medium text-[#f47738]">
              GYMFLOW / TRAINER
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Workout Management
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Build workout plans using the gym exercise library and assign them to your members.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/trainer")}
            className="rounded-xl border border-[#363d47] px-5 py-3 text-sm font-semibold text-gray-300 transition hover:border-[#f47738] hover:text-white"
          >
            Back to Dashboard
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
          >
            <FiCheckCircle />
            {success}
          </div>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
            <FiBookOpen className="mb-3 text-2xl text-[#f47738]" />
            <p className="text-2xl font-bold">{exercises.length}</p>
            <p className="mt-1 text-sm text-gray-400">Available exercises</p>
          </div>

          <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
            <FiUsers className="mb-3 text-2xl text-[#f47738]" />
            <p className="text-2xl font-bold">{members.length}</p>
            <p className="mt-1 text-sm text-gray-400">Assigned members</p>
          </div>

          <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
            <FiActivity className="mb-3 text-2xl text-[#f47738]" />
            <p className="text-2xl font-bold">{plans.length}</p>
            <p className="mt-1 text-sm text-gray-400">Your workout plans</p>
          </div>
        </div>

        <section className="mb-8 rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="text-xl font-bold">Create Workout Plan</h2>
            <p className="mt-1 text-sm text-gray-400">
              Select exercises from the admin-managed exercise library.
            </p>
          </div>

          {exercises.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#4a515c] p-5 text-sm text-gray-400">
              No active exercises are available. Please contact Admin to add exercises to the library.
            </p>
          ) : (
            <form onSubmit={handleCreatePlan} className="space-y-6">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Plan name</label>
                  <input
                    className={inputClass}
                    value={planName}
                    onChange={(event) => setPlanName(event.target.value)}
                    placeholder="e.g. Strength Training"
                    maxLength={100}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>Duration (weeks)</label>
                  <input
                    className={inputClass}
                    type="number"
                    min="1"
                    step="1"
                    value={durationWeeks}
                    onChange={(event) => setDurationWeeks(event.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>Difficulty</label>
                  <select
                    className={inputClass}
                    value={difficulty}
                    onChange={(event) =>
                      setDifficulty(event.target.value as WorkoutDifficulty)
                    }
                  >
                    {difficulties.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Description</label>
                  <input
                    className={inputClass}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Short plan description"
                    maxLength={1000}
                  />
                </div>
              </div>

              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold">Plan Exercises</h3>
                  <button
                    type="button"
                    onClick={addExerciseRow}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#f47738]/40 bg-[#f47738]/10 px-3 py-2 text-xs font-semibold text-[#f47738] hover:bg-[#f47738]/20"
                  >
                    <FiPlus />
                    Add Exercise
                  </button>
                </div>

                <div className="space-y-4">
                  {planExercises.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-[#363d47] bg-[#1b2027] p-4"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <p className="text-sm font-semibold text-white">
                          Exercise {index + 1}
                        </p>

                        <button
                          type="button"
                          disabled={planExercises.length === 1}
                          onClick={() => removeExerciseRow(index)}
                          aria-label={`Remove exercise ${index + 1}`}
                          className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <FiTrash2 />
                        </button>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <div className="lg:col-span-2">
                          <label className={labelClass}>Exercise</label>
                          <select
                            className={inputClass}
                            value={item.exercise}
                            onChange={(event) =>
                              updatePlanExercise(index, "exercise", event.target.value)
                            }
                            required
                          >
                            <option value="">Select exercise</option>
                            {exercises.map((exercise) => (
                              <option key={exercise._id} value={exercise._id}>
                                {exercise.name} — {exercise.muscleGroup}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className={labelClass}>Sets</label>
                          <input
                            className={inputClass}
                            type="number"
                            min="1"
                            step="1"
                            value={item.sets}
                            onChange={(event) =>
                              updatePlanExercise(index, "sets", Number(event.target.value))
                            }
                            required
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Reps</label>
                          <input
                            className={inputClass}
                            type="number"
                            min="1"
                            step="1"
                            value={item.reps}
                            onChange={(event) =>
                              updatePlanExercise(index, "reps", Number(event.target.value))
                            }
                            required
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Rest (seconds)</label>
                          <input
                            className={inputClass}
                            type="number"
                            min="0"
                            step="1"
                            value={item.restSeconds}
                            onChange={(event) =>
                              updatePlanExercise(index, "restSeconds", Number(event.target.value))
                            }
                          />
                        </div>

                        <div className="lg:col-span-3">
                          <label className={labelClass}>Exercise notes</label>
                          <input
                            className={inputClass}
                            value={item.notes}
                            onChange={(event) =>
                              updatePlanExercise(index, "notes", event.target.value)
                            }
                            placeholder="Optional instructions for the member"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPlan}
                className="rounded-xl bg-[#f47738] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#df642b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingPlan ? "Creating Plan..." : "Create Workout Plan"}
              </button>
            </form>
          )}
        </section>

        <section className="mb-8 rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="text-xl font-bold">Assign Workout to Member</h2>
            <p className="mt-1 text-sm text-gray-400">
              Assign one of your workout plans to a member assigned to you by Admin.
            </p>
          </div>

          <form onSubmit={handleAssignWorkout} className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass}>Workout plan</label>
              <select
                className={inputClass}
                value={selectedPlan}
                onChange={(event) => setSelectedPlan(event.target.value)}
                required
              >
                <option value="">Select workout plan</option>
                {plans.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.name} ({plan.difficulty})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Member</label>
              <select
                className={inputClass}
                value={selectedMember}
                onChange={(event) => setSelectedMember(event.target.value)}
                required
              >
                <option value="">Select member</option>
                {members.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.name} — {member.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Assignment notes</label>
              <textarea
                className={inputClass}
                rows={3}
                value={assignmentNotes}
                onChange={(event) => setAssignmentNotes(event.target.value)}
                placeholder="Optional instructions for this member"
                maxLength={500}
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={
                  assigning ||
                  plans.length === 0 ||
                  members.length === 0
                }
                className="rounded-xl bg-[#f47738] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#df642b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {assigning ? "Assigning..." : "Assign Workout"}
              </button>

              {members.length === 0 && (
                <p className="mt-3 text-xs text-amber-400">
                  No active members are currently assigned to you by Admin.
                </p>
              )}

              {plans.length === 0 && (
                <p className="mt-3 text-xs text-amber-400">
                  Create a workout plan before assigning it.
                </p>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
          <h2 className="mb-5 text-xl font-bold">Your Workout Plans</h2>

          {plans.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#4a515c] p-5 text-sm text-gray-400">
              You have not created any workout plans yet.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {plans.map((plan) => (
                <article
                  key={plan._id}
                  className="rounded-xl border border-[#363d47] bg-[#1b2027] p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold">{plan.name}</h3>
                      <p className="mt-1 text-xs text-gray-400">
                        {plan.durationWeeks} weeks · {plan.difficulty}
                      </p>
                    </div>

                    <span className="rounded-lg bg-[#f47738]/10 px-2.5 py-1 text-xs font-semibold text-[#f47738]">
                      {plan.exercises.length} exercises
                    </span>
                  </div>

                  {plan.description && (
                    <p className="mt-3 text-sm text-gray-400">
                      {plan.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-2">
                    {plan.exercises.map((item, index) => {
                      const exercise =
                        typeof item.exercise === "string"
                          ? null
                          : item.exercise;

                      return (
                        <div
                          key={`${plan._id}-${index}`}
                          className="flex items-center justify-between gap-3 border-t border-[#363d47] pt-2 text-xs"
                        >
                          <span className="text-gray-300">
                            {exercise?.name || "Exercise"}
                          </span>
                          <span className="shrink-0 text-gray-500">
                            {item.sets} sets × {item.reps} reps
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
