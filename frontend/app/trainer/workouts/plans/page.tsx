"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
    createWorkoutPlan,
    getWorkoutPlans,
    getExercises,
    updateWorkoutPlan,
    deleteWorkoutPlan,
    type Exercise,
    type WorkoutPlan,
    type WorkoutDifficulty,
} from "@/services/workoutService";

const difficulties: WorkoutDifficulty[] = [
    "Beginner",
    "Intermediate",
    "Advanced",
];

interface PlanExerciseForm {
    exercise: string;
    sets: number;
    reps: number;
    restSeconds: number;
    notes: string;
}

const emptyExercise: PlanExerciseForm = {
    exercise: "",
    sets: 3,
    reps: 12,
    restSeconds: 60,
    notes: "",
};

const initialForm = {
    name: "",
    description: "",
    durationWeeks: 4,
    difficulty: "Beginner" as WorkoutDifficulty,
};

export default function WorkoutPlansPage() {
    const [plans, setPlans] = useState<WorkoutPlan[]>([]);
    const [exercises, setExercises] = useState<Exercise[]>([]);

    // Starts as true because data loads as soon as the page mounts.
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const [form, setForm] = useState(initialForm);
    const [planExercises, setPlanExercises] = useState<PlanExerciseForm[]>([
        { ...emptyExercise },
    ]);

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);

    const inputClass =
        "w-full rounded-xl border border-[#363d47] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738] disabled:cursor-not-allowed disabled:opacity-50";

    const labelClass = "mb-2 block text-sm font-medium text-gray-300";

    // Fetches plans and exercises (used by the buttons and after saving).
    const fetchData = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        try {
            const [planResult, exerciseResult] = await Promise.allSettled([
                getWorkoutPlans(),
                getExercises(),
            ]);

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            const errors: string[] = [];

            if (planResult.status === "fulfilled") {
                setPlans(planResult.value.plans || []);
            } else {
                errors.push("Unable to load workout plans.");
            }

            if (exerciseResult.status === "fulfilled") {
                setExercises(
                    (exerciseResult.value.exercises || []).filter(
                        (exercise) => exercise.isActive
                    )
                );
            } else {
                errors.push("Unable to load available exercises.");
            }

            if (errors.length > 0) {
                setError(errors.join(" "));
            }
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load workout data."
            );
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, []);

    // Used by the buttons and after saving / deactivating a plan.
    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        await fetchData();
    }, [fetchData]);

    // Initial load when the page mounts.
    useEffect(() => {
        mountedRef.current = true;

        const requestId = ++requestIdRef.current;

        const loadInitialData = async () => {
            try {
                const [planResult, exerciseResult] = await Promise.allSettled([
                    getWorkoutPlans(),
                    getExercises(),
                ]);

                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                const errors: string[] = [];

                if (planResult.status === "fulfilled") {
                    setPlans(planResult.value.plans || []);
                } else {
                    errors.push("Unable to load workout plans.");
                }

                if (exerciseResult.status === "fulfilled") {
                    setExercises(
                        (exerciseResult.value.exercises || []).filter(
                            (exercise) => exercise.isActive
                        )
                    );
                } else {
                    errors.push("Unable to load available exercises.");
                }

                if (errors.length > 0) {
                    setError(errors.join(" "));
                }
            } catch (err) {
                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load workout data."
                );
            } finally {
                if (mountedRef.current && requestId === requestIdRef.current) {
                    setLoading(false);
                }
            }
        };

        void loadInitialData();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, []);

    function resetForm() {
        if (saving) return;

        setForm(initialForm);
        setPlanExercises([{ ...emptyExercise }]);
        setEditingId(null);
        setShowForm(false);
        setError("");
    }

    function addExercise() {
        if (saving || deactivatingId || exercises.length === 0) return;

        setPlanExercises((previous) => [
            ...previous,
            { ...emptyExercise },
        ]);
    }

    function removeExercise(index: number) {
        if (saving || deactivatingId) return;

        setPlanExercises((previous) =>
            previous.filter((_, i) => i !== index)
        );
    }

    function updatePlanExercise(
        index: number,
        field: keyof PlanExerciseForm,
        value: string | number
    ) {
        if (saving || deactivatingId) return;

        setPlanExercises((previous) =>
            previous.map((item, i) =>
                i === index ? { ...item, [field]: value } : item
            )
        );
    }

    function openEditForm(plan: WorkoutPlan) {
        if (saving || deactivatingId) return;

        const existingExercises = plan.exercises.map((item) => ({
            exercise:
                typeof item.exercise === "string"
                    ? item.exercise
                    : item.exercise._id,
            sets: item.sets,
            reps: item.reps,
            restSeconds: item.restSeconds ?? 60,
            notes: item.notes || "",
        }));

        setForm({
            name: plan.name,
            description: plan.description || "",
            durationWeeks: plan.durationWeeks,
            difficulty: plan.difficulty,
        });

        setPlanExercises(
            existingExercises.length > 0
                ? existingExercises
                : [{ ...emptyExercise }]
        );

        setEditingId(plan._id);
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (saving || loading || deactivatingId) return;

        setError("");
        setSuccess("");

        if (!form.name.trim()) {
            setError("Workout plan name is required.");
            return;
        }

        if (form.name.trim().length > 100) {
            setError("Plan name cannot exceed 100 characters.");
            return;
        }

        if (form.description.length > 1000) {
            setError("Description cannot exceed 1000 characters.");
            return;
        }

        if (
            !Number.isInteger(form.durationWeeks) ||
            form.durationWeeks < 1 ||
            form.durationWeeks > 52
        ) {
            setError("Duration must be between 1 and 52 whole weeks.");
            return;
        }

        if (!difficulties.includes(form.difficulty)) {
            setError("Please select a valid difficulty.");
            return;
        }

        if (planExercises.length === 0) {
            setError("Add at least one exercise.");
            return;
        }

        const invalidExercise = planExercises.some((item) =>
            !item.exercise ||
            !exercises.some((exercise) =>
                exercise._id === item.exercise && exercise.isActive
            ) ||
            !Number.isInteger(item.sets) ||
            item.sets < 1 ||
            item.sets > 100 ||
            !Number.isInteger(item.reps) ||
            item.reps < 1 ||
            item.reps > 1000 ||
            !Number.isInteger(item.restSeconds) ||
            item.restSeconds < 0 ||
            item.restSeconds > 3600
        );

        if (invalidExercise) {
            setError(
                "Check exercise availability, sets (1–100), reps (1–1000) and rest time (0–3600 seconds)."
            );
            return;
        }

        const selectedIds = planExercises.map((item) => item.exercise);

        if (new Set(selectedIds).size !== selectedIds.length) {
            setError("An exercise cannot be added twice to the same plan.");
            return;
        }

        const currentEditingId = editingId;

        try {
            setSaving(true);

            const payload = {
                name: form.name.trim(),
                description: form.description.trim(),
                durationWeeks: form.durationWeeks,
                difficulty: form.difficulty,
                exercises: planExercises.map((item) => ({
                    exercise: item.exercise,
                    sets: item.sets,
                    reps: item.reps,
                    restSeconds: item.restSeconds,
                    notes: item.notes.trim(),
                })),
            };

            if (currentEditingId) {
                await updateWorkoutPlan(currentEditingId, payload);
                setSuccess("Workout plan updated successfully.");
            } else {
                await createWorkoutPlan(payload);
                setSuccess("Workout plan created successfully.");
            }

            setForm(initialForm);
            setPlanExercises([{ ...emptyExercise }]);
            setEditingId(null);
            setShowForm(false);

            await loadData();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save workout plan."
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDeactivate(id: string) {
        if (deactivatingId || saving || loading || showForm) return;

        const confirmed = window.confirm(
            "Are you sure you want to deactivate this workout plan? It will no longer be available for new assignments."
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");
            setDeactivatingId(id);

            await deleteWorkoutPlan(id);

            setSuccess("Workout plan deactivated successfully.");
            await loadData();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to deactivate workout plan."
            );
        } finally {
            setDeactivatingId(null);
        }
    }

    function getExerciseName(exercise: Exercise | string) {
        if (typeof exercise === "string") {
            return (
                exercises.find((item) => item._id === exercise)?.name ||
                "Exercise"
            );
        }

        return exercise?.name || "Exercise";
    }

    return (
        <div className="text-foreground">
            <div className="mx-auto max-w-7xl">

                {/* PAGE ACTION */}
                <div className="mb-8 flex justify-end">
                    <button
                        type="button"
                        disabled={loading || saving || deactivatingId !== null}
                        onClick={() => {
                            setForm(initialForm);
                            setPlanExercises([{ ...emptyExercise }]);
                            setEditingId(null);
                            setShowForm(true);
                            setError("");
                            setSuccess("");
                        }}
                        className="rounded-xl bg-[#f47738] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#df642b] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        + Create Workout Plan
                    </button>
                </div>

                {/* ALERTS */}
                {error && (
                    <div
                        role="alert"
                        className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                    >
                        <p>{error}</p>

                        {!showForm && (
                            <button
                                type="button"
                                onClick={loadData}
                                disabled={loading || saving || deactivatingId !== null}
                                className="font-bold underline disabled:opacity-50"
                            >
                                Retry
                            </button>
                        )}
                    </div>
                )}

                {success && (
                    <div
                        role="status"
                        className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300"
                    >
                        {success}
                    </div>
                )}

                {/* FORM */}
                {showForm && (
                    <section className="mb-8 rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-semibold">
                                    {editingId ? "Edit Workout Plan" : "Create Workout Plan"}
                                </h2>

                                <p className="mt-1 text-sm text-gray-400">
                                    Configure plan details and exercises.
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={saving}
                                onClick={resetForm}
                                className="rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-[#363d47] hover:text-white disabled:opacity-50"
                            >
                                Close
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <fieldset disabled={saving || deactivatingId !== null}>
                                <div className="grid gap-5 md:grid-cols-2">
                                    <div>
                                        <label className={labelClass}>
                                            Plan Name *
                                        </label>

                                        <input
                                            className={inputClass}
                                            value={form.name}
                                            onChange={(e) =>
                                                setForm({ ...form, name: e.target.value })
                                            }
                                            placeholder="e.g. Beginner Strength Program"
                                            maxLength={100}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Duration (Weeks) *
                                        </label>

                                        <input
                                            type="number"
                                            min="1"
                                            max="52"
                                            step="1"
                                            className={inputClass}
                                            value={form.durationWeeks}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    durationWeeks: Number(e.target.value),
                                                })
                                            }
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Difficulty
                                        </label>

                                        <select
                                            className={inputClass}
                                            value={form.difficulty}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    difficulty: e.target.value as WorkoutDifficulty,
                                                })
                                            }
                                        >
                                            {difficulties.map((level) => (
                                                <option key={level} value={level}>
                                                    {level}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Description
                                        </label>

                                        <input
                                            className={inputClass}
                                            value={form.description}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    description: e.target.value,
                                                })
                                            }
                                            placeholder="Describe this workout plan"
                                            maxLength={1000}
                                        />
                                    </div>
                                </div>

                                {/* EXERCISES */}
                                <div className="mt-8 border-t border-[#363d47] pt-6">
                                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h3 className="text-lg font-semibold">
                                                Plan Exercises
                                            </h3>

                                            <p className="mt-1 text-sm text-gray-400">
                                                Add exercises with their sets and reps.
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={addExercise}
                                            disabled={exercises.length === 0}
                                            className="rounded-lg border border-[#f47738]/40 px-4 py-2 text-sm font-medium text-[#f47738] transition hover:bg-[#f47738]/10 disabled:opacity-40"
                                        >
                                            + Add Exercise
                                        </button>
                                    </div>

                                    {exercises.length === 0 && (
                                        <p className="mb-4 rounded-xl bg-[#1b2027] p-4 text-sm text-amber-300">
                                            No active exercises available. Ask Admin to add exercises in the Exercise Library.
                                        </p>
                                    )}

                                    <div className="space-y-4">
                                        {planExercises.map((item, index) => (
                                            <div
                                                key={index}
                                                className="rounded-xl border border-[#363d47] bg-[#1b2027] p-4"
                                            >
                                                <div className="mb-4 flex items-center justify-between">
                                                    <h4 className="font-medium">
                                                        Exercise {index + 1}
                                                    </h4>

                                                    {planExercises.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeExercise(index)}
                                                            className="text-sm text-red-400 hover:text-red-300"
                                                        >
                                                            Remove
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                                    <div className="sm:col-span-2 lg:col-span-4">
                                                        <label className={labelClass}>
                                                            Select Exercise *
                                                        </label>

                                                        <select
                                                            className={inputClass}
                                                            value={item.exercise}
                                                            onChange={(e) =>
                                                                updatePlanExercise(
                                                                    index,
                                                                    "exercise",
                                                                    e.target.value
                                                                )
                                                            }
                                                            required
                                                        >
                                                            <option value="">
                                                                Choose an exercise
                                                            </option>

                                                            {exercises.map((exercise) => (
                                                                <option
                                                                    key={exercise._id}
                                                                    value={exercise._id}
                                                                >
                                                                    {exercise.name} — {exercise.muscleGroup}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>

                                                    <div>
                                                        <label className={labelClass}>Sets *</label>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            max="100"
                                                            step="1"
                                                            className={inputClass}
                                                            value={item.sets}
                                                            onChange={(e) =>
                                                                updatePlanExercise(index, "sets", Number(e.target.value))
                                                            }
                                                            required
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className={labelClass}>Reps *</label>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            max="1000"
                                                            step="1"
                                                            className={inputClass}
                                                            value={item.reps}
                                                            onChange={(e) =>
                                                                updatePlanExercise(index, "reps", Number(e.target.value))
                                                            }
                                                            required
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className={labelClass}>Rest (Seconds)</label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="3600"
                                                            step="1"
                                                            className={inputClass}
                                                            value={item.restSeconds}
                                                            onChange={(e) =>
                                                                updatePlanExercise(index, "restSeconds", Number(e.target.value))
                                                            }
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className={labelClass}>Notes</label>
                                                        <input
                                                            className={inputClass}
                                                            value={item.notes}
                                                            onChange={(e) =>
                                                                updatePlanExercise(index, "notes", e.target.value)
                                                            }
                                                            placeholder="Optional"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </fieldset>

                            <div className="mt-7 flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    disabled={
                                        saving ||
                                        loading ||
                                        exercises.length === 0 ||
                                        deactivatingId !== null
                                    }
                                    className="rounded-xl bg-[#f47738] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#df642b] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Plan"
                                            : "Create Plan"}
                                </button>

                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={resetForm}
                                    className="rounded-xl border border-[#363d47] px-6 py-3 text-sm font-medium text-gray-300 transition hover:bg-[#363d47] disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {/* STATISTICS */}
                <div className="mb-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            My Workout Plans
                        </p>

                        <p className="mt-2 text-3xl font-bold">
                            {loading && plans.length === 0 ? "..." : plans.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Available Exercises
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#f47738]">
                            {loading && exercises.length === 0 ? "..." : exercises.length}
                        </p>
                    </div>
                </div>

                {/* PLANS LIST */}
                <section className="overflow-hidden rounded-2xl border border-[#363d47] bg-[#252b33]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#363d47] px-5 py-5">
                        <div>
                            <h2 className="text-lg font-semibold">
                                My Workout Plans
                            </h2>

                            <p className="mt-1 text-sm text-gray-400">
                                Manage your existing workout routines.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={loadData}
                            disabled={loading || saving || deactivatingId !== null}
                            className="rounded-lg border border-[#363d47] px-4 py-2 text-sm text-gray-300 transition hover:bg-[#363d47] disabled:opacity-50"
                        >
                            {loading ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>

                    {loading && plans.length === 0 ? (
                        <div className="px-5 py-16 text-center text-gray-400">
                            Loading workout plans...
                        </div>
                    ) : plans.length === 0 ? (
                        <div className="px-5 py-16 text-center">
                            <p className="text-lg font-medium text-gray-300">
                                No workout plans found
                            </p>

                            <p className="mt-2 text-sm text-gray-500">
                                Create your first workout plan to get started.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
                            {plans.map((plan) => (
                                <article
                                    key={plan._id}
                                    className="rounded-xl border border-[#363d47] bg-[#1b2027] p-5 transition hover:border-[#f47738]/50"
                                >
                                    <div className="mb-4 flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="text-lg font-semibold">
                                                {plan.name}
                                            </h3>

                                            <p className="mt-1 text-sm text-[#f47738]">
                                                {plan.durationWeeks} weeks
                                            </p>
                                        </div>

                                        <span className="rounded-full bg-[#f47738]/15 px-3 py-1 text-xs font-medium text-[#f47738]">
                                            {plan.difficulty}
                                        </span>
                                    </div>

                                    <p className="mb-5 min-h-10 text-sm text-gray-400">
                                        {plan.description || "No description provided."}
                                    </p>

                                    <div className="mb-5">
                                        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Exercises ({plan.exercises.length})
                                        </p>

                                        <div className="space-y-2">
                                            {plan.exercises.map((item, index) => (
                                                <div
                                                    key={`${plan._id}-${index}`}
                                                    className="flex items-center justify-between gap-3 rounded-lg bg-[#252b33] px-3 py-2"
                                                >
                                                    <span className="text-sm text-gray-300">
                                                        {getExerciseName(item.exercise)}
                                                    </span>

                                                    <span className="shrink-0 text-xs text-gray-500">
                                                        {item.sets} × {item.reps}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex gap-3 border-t border-[#363d47] pt-4">
                                        <button
                                            type="button"
                                            disabled={
                                                saving ||
                                                deactivatingId !== null ||
                                                showForm
                                            }
                                            onClick={() => openEditForm(plan)}
                                            className="flex-1 rounded-lg border border-[#363d47] px-3 py-2 text-sm font-medium text-gray-300 transition hover:border-[#f47738] hover:text-[#f47738] disabled:opacity-50"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            disabled={
                                                saving ||
                                                deactivatingId !== null ||
                                                showForm ||
                                                loading
                                            }
                                            onClick={() => handleDeactivate(plan._id)}
                                            className="flex-1 rounded-lg border border-red-500/20 px-3 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {deactivatingId === plan._id
                                                ? "Deactivating..."
                                                : "Deactivate"}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}