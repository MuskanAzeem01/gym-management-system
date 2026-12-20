
"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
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
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const [form, setForm] = useState(initialForm);
    const [planExercises, setPlanExercises] = useState<PlanExerciseForm[]>([
        { ...emptyExercise },
    ]);

    const inputClass =
        "w-full rounded-xl border border-[#363d47] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738]";

    const labelClass =
        "mb-2 block text-sm font-medium text-gray-300";

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [planResponse, exerciseResponse] = await Promise.all([
                getWorkoutPlans(),
                getExercises(),
            ]);

            setPlans(planResponse.plans || []);
            setExercises(
                (exerciseResponse.exercises || []).filter(
                    (exercise) => exercise.isActive
                )
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load workout plans."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial data loading
    useEffect(() => {
        let isMounted = true;

        async function fetchData() {
            try {
                const [planResponse, exerciseResponse] = await Promise.all([
                    getWorkoutPlans(),
                    getExercises(),
                ]);

                if (!isMounted) return;

                setPlans(planResponse.plans || []);
                setExercises(
                    (exerciseResponse.exercises || []).filter(
                        (exercise) => exercise.isActive
                    )
                );
            } catch (err) {
                if (!isMounted) return;

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load workout plans."
                );
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        void fetchData();

        return () => {
            isMounted = false;
        };
    }, []);

    function resetForm() {
        setForm(initialForm);
        setPlanExercises([{ ...emptyExercise }]);
        setEditingId(null);
        setShowForm(false);
    }

    function addExercise() {
        setPlanExercises((previous) => [
            ...previous,
            { ...emptyExercise },
        ]);
    }

    function removeExercise(index: number) {
        setPlanExercises((previous) =>
            previous.filter((_, i) => i !== index)
        );
    }

    function updatePlanExercise(
        index: number,
        field: keyof PlanExerciseForm,
        value: string | number
    ) {
        setPlanExercises((previous) =>
            previous.map((item, i) =>
                i === index
                    ? { ...item, [field]: value }
                    : item
            )
        );
    }

    function openEditForm(plan: WorkoutPlan) {
        setForm({
            name: plan.name,
            description: plan.description || "",
            durationWeeks: plan.durationWeeks,
            difficulty: plan.difficulty,
        });

        setPlanExercises(
            plan.exercises.map((item) => ({
                exercise:
                    typeof item.exercise === "string"
                        ? item.exercise
                        : item.exercise._id,
                sets: item.sets,
                reps: item.reps,
                restSeconds: item.restSeconds ?? 60,
                notes: item.notes || "",
            }))
        );

        setEditingId(plan._id);
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!form.name.trim()) {
            setError("Workout plan name is required.");
            return;
        }

        if (planExercises.length === 0) {
            setError("Add at least one exercise.");
            return;
        }

        if (
            planExercises.some(
                (item) =>
                    !item.exercise ||
                    item.sets < 1 ||
                    item.reps < 1 ||
                    item.restSeconds < 0
            )
        ) {
            setError(
                "Select an exercise and enter valid sets, reps and rest time."
            );
            return;
        }

        const selectedIds = planExercises.map((item) => item.exercise);

        if (new Set(selectedIds).size !== selectedIds.length) {
            setError("An exercise cannot be added twice to the same plan.");
            return;
        }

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

            if (editingId) {
                await updateWorkoutPlan(editingId, payload);
                setSuccess("Workout plan updated successfully.");
            } else {
                await createWorkoutPlan(payload);
                setSuccess("Workout plan created successfully.");
            }

            resetForm();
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
        const confirmed = window.confirm(
            "Are you sure you want to deactivate this workout plan?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await deleteWorkoutPlan(id);

            setSuccess("Workout plan deactivated successfully.");
            await loadData();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to deactivate workout plan."
            );
        }
    }

    function getExerciseName(exercise: Exercise | string) {
        if (typeof exercise === "string") {
            return (
                exercises.find((item) => item._id === exercise)?.name ||
                "Exercise"
            );
        }

        return exercise.name;
    }

    return (
        <main className="min-h-screen bg-[#15191f] px-4 py-8 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <p className="mb-2 text-sm font-medium text-[#f47738]">
                            GYMFLOW / ADMIN
                        </p>

                        <h1 className="text-3xl font-bold">
                            Workout Plans
                        </h1>

                        <p className="mt-2 text-sm text-gray-400">
                            Create and manage structured workout routines.
                        </p>
                    </div>

                    <button
                        onClick={() => {
                            resetForm();
                            setShowForm(true);
                            setError("");
                            setSuccess("");
                        }}
                        className="rounded-xl bg-[#f47738] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#df642b]"
                    >
                        + Create Workout Plan
                    </button>
                </div>

                {/* Navigation */}
                <div className="mb-6 flex flex-wrap gap-3 border-b border-[#363d47] pb-4">
                    <a
                        href="/admin/workouts"
                        className="rounded-lg px-4 py-2 text-sm text-gray-400 transition hover:bg-[#252b33] hover:text-white"
                    >
                        Exercise Library
                    </a>

                    <span className="rounded-lg bg-[#f47738]/15 px-4 py-2 text-sm font-semibold text-[#f47738]">
                        Workout Plans
                    </span>

                    <a
                        href="/admin/workouts/assign"
                        className="rounded-lg px-4 py-2 text-sm text-gray-400 transition hover:bg-[#252b33] hover:text-white"
                    >
                        Assign Workouts
                    </a>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300">
                        {success}
                    </div>
                )}

                {/* Form */}
                {showForm && (
                    <section className="mb-8 rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-semibold">
                                    {editingId
                                        ? "Edit Workout Plan"
                                        : "Create Workout Plan"}
                                </h2>

                                <p className="mt-1 text-sm text-gray-400">
                                    Configure plan details and exercises.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-[#363d47] hover:text-white"
                            >
                                Close
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="grid gap-5 md:grid-cols-2">
                                <div>
                                    <label className={labelClass}>
                                        Plan Name *
                                    </label>

                                    <input
                                        className={inputClass}
                                        value={form.name}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                name: e.target.value,
                                            })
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
                                        className={inputClass}
                                        value={form.durationWeeks}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                durationWeeks: Number(
                                                    e.target.value
                                                ),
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
                                    />
                                </div>
                            </div>

                            {/* Exercises */}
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
                                        No active exercises available. Add exercises in the Exercise Library first.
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
                                                        onClick={() =>
                                                            removeExercise(index)
                                                        }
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
                                                    <label className={labelClass}>
                                                        Sets *
                                                    </label>

                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="100"
                                                        className={inputClass}
                                                        value={item.sets}
                                                        onChange={(e) =>
                                                            updatePlanExercise(
                                                                index,
                                                                "sets",
                                                                Number(e.target.value)
                                                            )
                                                        }
                                                        required
                                                    />
                                                </div>

                                                <div>
                                                    <label className={labelClass}>
                                                        Reps *
                                                    </label>

                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="1000"
                                                        className={inputClass}
                                                        value={item.reps}
                                                        onChange={(e) =>
                                                            updatePlanExercise(
                                                                index,
                                                                "reps",
                                                                Number(e.target.value)
                                                            )
                                                        }
                                                        required
                                                    />
                                                </div>

                                                <div>
                                                    <label className={labelClass}>
                                                        Rest (Seconds)
                                                    </label>

                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="3600"
                                                        className={inputClass}
                                                        value={item.restSeconds}
                                                        onChange={(e) =>
                                                            updatePlanExercise(
                                                                index,
                                                                "restSeconds",
                                                                Number(e.target.value)
                                                            )
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <label className={labelClass}>
                                                        Notes
                                                    </label>

                                                    <input
                                                        className={inputClass}
                                                        value={item.notes}
                                                        onChange={(e) =>
                                                            updatePlanExercise(
                                                                index,
                                                                "notes",
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder="Optional"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-7 flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    disabled={saving || exercises.length === 0}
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
                                    onClick={resetForm}
                                    className="rounded-xl border border-[#363d47] px-6 py-3 text-sm font-medium text-gray-300 transition hover:bg-[#363d47]"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {/* Plan Statistics */}
                <div className="mb-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Total Workout Plans
                        </p>

                        <p className="mt-2 text-3xl font-bold">
                            {plans.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Available Exercises
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#f47738]">
                            {exercises.length}
                        </p>
                    </div>
                </div>

                {/* Plans List */}
                <section className="overflow-hidden rounded-2xl border border-[#363d47] bg-[#252b33]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#363d47] px-5 py-5">
                        <div>
                            <h2 className="text-lg font-semibold">
                                All Workout Plans
                            </h2>

                            <p className="mt-1 text-sm text-gray-400">
                                Manage your existing workout routines.
                            </p>
                        </div>

                        <button
                            onClick={loadData}
                            className="rounded-lg border border-[#363d47] px-4 py-2 text-sm text-gray-300 transition hover:bg-[#363d47]"
                        >
                            Refresh
                        </button>
                    </div>

                    {loading ? (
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
                                        {plan.description ||
                                            "No description provided."}
                                    </p>

                                    <div className="mb-5">
                                        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Exercises ({plan.exercises.length})
                                        </p>

                                        <div className="space-y-2">
                                            {plan.exercises.map((item, index) => (
                                                <div
                                                    key={index}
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
                                            onClick={() => openEditForm(plan)}
                                            className="flex-1 rounded-lg border border-[#363d47] px-3 py-2 text-sm font-medium text-gray-300 transition hover:border-[#f47738] hover:text-[#f47738]"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() =>
                                                handleDeactivate(plan._id)
                                            }
                                            className="flex-1 rounded-lg border border-red-500/20 px-3 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
                                        >
                                            Deactivate
                                        </button>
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
