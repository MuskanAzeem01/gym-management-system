
"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
    createExercise,
    getExercises,
    updateExercise,
    deleteExercise,
    type Exercise,
    type MuscleGroup,
    type WorkoutDifficulty,
} from "@/services/workoutService";

const muscleGroups: MuscleGroup[] = [
    "Chest",
    "Back",
    "Shoulders",
    "Arms",
    "Legs",
    "Core",
    "Cardio",
    "Full Body",
];

const difficulties: WorkoutDifficulty[] = [
    "Beginner",
    "Intermediate",
    "Advanced",
];

const initialForm = {
    name: "",
    description: "",
    muscleGroup: "Chest" as MuscleGroup,
    equipment: "",
    difficulty: "Beginner" as WorkoutDifficulty,
    instructions: "",
};

export default function WorkoutsPage() {
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [muscleFilter, setMuscleFilter] = useState("");
    const [difficultyFilter, setDifficultyFilter] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState(initialForm);

    const loadExercises = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getExercises({
                muscleGroup: muscleFilter as MuscleGroup | "",
                difficulty: difficultyFilter as WorkoutDifficulty | "",
            });

            setExercises(response.exercises || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load exercises."
            );
        } finally {
            setLoading(false);
        }
    }, [muscleFilter, difficultyFilter]);

    // Initial loading and filter-based fetching
    useEffect(() => {
        let isMounted = true;

        async function fetchExercises() {
            try {
                setError("");

                const response = await getExercises({
                    muscleGroup: muscleFilter as MuscleGroup | "",
                    difficulty: difficultyFilter as WorkoutDifficulty | "",
                });

                if (isMounted) {
                    setExercises(response.exercises || []);
                }
            } catch (err) {
                if (isMounted) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load exercises."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchExercises();

        return () => {
            isMounted = false;
        };
    }, [muscleFilter, difficultyFilter]);

    function resetForm() {
        setForm(initialForm);
        setEditingId(null);
        setShowForm(false);
    }

    function openEditForm(exercise: Exercise) {
        setForm({
            name: exercise.name,
            description: exercise.description || "",
            muscleGroup: exercise.muscleGroup,
            equipment: exercise.equipment?.join(", ") || "",
            difficulty: exercise.difficulty,
            instructions: exercise.instructions?.join("\n") || "",
        });

        setEditingId(exercise._id);
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!form.name.trim()) {
            setError("Exercise name is required.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                name: form.name.trim(),
                description: form.description.trim(),
                muscleGroup: form.muscleGroup,
                equipment: form.equipment
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
                difficulty: form.difficulty,
                instructions: form.instructions
                    .split("\n")
                    .map((item) => item.trim())
                    .filter(Boolean),
            };

            if (editingId) {
                await updateExercise(editingId, payload);
                setSuccess("Exercise updated successfully.");
            } else {
                await createExercise(payload);
                setSuccess("Exercise created successfully.");
            }

            resetForm();
            await loadExercises();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save exercise."
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDeactivate(id: string) {
        const confirmed = window.confirm(
            "Are you sure you want to deactivate this exercise?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await deleteExercise(id);

            setSuccess("Exercise deactivated successfully.");
            await loadExercises();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to deactivate exercise."
            );
        }
    }

    const filteredExercises = exercises.filter((exercise) => {
        const searchText = search.trim().toLowerCase();

        return (
            !searchText ||
            exercise.name.toLowerCase().includes(searchText) ||
            exercise.description?.toLowerCase().includes(searchText)
        );
    });

    const inputClass =
        "w-full rounded-xl border border-[#363d47] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738]";

    const labelClass =
        "mb-2 block text-sm font-medium text-gray-300";

    return (
        <main className="min-h-screen bg-[#15191f] px-4 py-8 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <p className="mb-2 text-sm font-medium text-[#f47738]">
                            GYMFLOW / ADMIN
                        </p>

                        <h1 className="text-3xl font-bold tracking-tight">
                            Workout Management
                        </h1>

                        <p className="mt-2 text-sm text-gray-400">
                            Manage your exercise library and workout
                            routines.
                        </p>
                    </div>

                    <button
                        onClick={() => {
                            setForm(initialForm);
                            setEditingId(null);
                            setShowForm(true);
                            setError("");
                            setSuccess("");
                        }}
                        className="rounded-xl bg-[#f47738] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#df642b]"
                    >
                        + Add Exercise
                    </button>
                </div>

                {/* Section */}
                <div className="mb-6 flex flex-wrap gap-3 border-b border-[#363d47] pb-4">
                    <span className="rounded-lg bg-[#f47738]/15 px-4 py-2 text-sm font-semibold text-[#f47738]">
                        Exercise Library
                    </span>

                    <span className="rounded-lg px-4 py-2 text-sm text-gray-500">
                        Workout Plans — Coming next
                    </span>

                    <span className="rounded-lg px-4 py-2 text-sm text-gray-500">
                        Assign Workouts — Coming next
                    </span>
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

                {/* Exercise Form */}
                {showForm && (
                    <section className="mb-8 rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-semibold">
                                    {editingId
                                        ? "Edit Exercise"
                                        : "Create Exercise"}
                                </h2>

                                <p className="mt-1 text-sm text-gray-400">
                                    Enter the exercise details below.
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
                                        Exercise Name *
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
                                        placeholder="e.g. Bench Press"
                                        required
                                        maxLength={100}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Muscle Group *
                                    </label>

                                    <select
                                        className={inputClass}
                                        value={form.muscleGroup}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                muscleGroup: e.target.value as MuscleGroup,
                                            })
                                        }
                                    >
                                        {muscleGroups.map((group) => (
                                            <option key={group} value={group}>
                                                {group}
                                            </option>
                                        ))}
                                    </select>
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
                                        Equipment
                                    </label>

                                    <input
                                        className={inputClass}
                                        value={form.equipment}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                equipment: e.target.value,
                                            })
                                        }
                                        placeholder="Dumbbell, Bench, Barbell"
                                    />

                                    <p className="mt-1 text-xs text-gray-500">
                                        Separate multiple items with commas.
                                    </p>
                                </div>

                                <div className="md:col-span-2">
                                    <label className={labelClass}>
                                        Description
                                    </label>

                                    <textarea
                                        className={inputClass}
                                        rows={3}
                                        maxLength={1000}
                                        value={form.description}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                description: e.target.value,
                                            })
                                        }
                                        placeholder="Describe this exercise..."
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className={labelClass}>
                                        Instructions
                                    </label>

                                    <textarea
                                        className={inputClass}
                                        rows={4}
                                        value={form.instructions}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                instructions: e.target.value,
                                            })
                                        }
                                        placeholder="Enter each instruction on a new line"
                                    />

                                    <p className="mt-1 text-xs text-gray-500">
                                        Each new line will become a separate instruction.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-xl bg-[#f47738] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#df642b] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Exercise"
                                            : "Create Exercise"}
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

                {/* Statistics */}
                <div className="mb-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Exercises Loaded
                        </p>

                        <p className="mt-2 text-3xl font-bold">
                            {exercises.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Matching Exercises
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#f47738]">
                            {filteredExercises.length}
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <section className="mb-6 rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                    <div className="grid gap-4 md:grid-cols-3">
                        <div>
                            <label className={labelClass}>
                                Search Exercises
                            </label>

                            <input
                                className={inputClass}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by exercise name..."
                            />
                        </div>

                        <div>
                            <label className={labelClass}>
                                Muscle Group
                            </label>

                            <select
                                className={inputClass}
                                value={muscleFilter}
                                onChange={(e) =>
                                    setMuscleFilter(e.target.value)
                                }
                            >
                                <option value="">All Muscle Groups</option>

                                {muscleGroups.map((group) => (
                                    <option key={group} value={group}>
                                        {group}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className={labelClass}>
                                Difficulty
                            </label>

                            <select
                                className={inputClass}
                                value={difficultyFilter}
                                onChange={(e) =>
                                    setDifficultyFilter(e.target.value)
                                }
                            >
                                <option value="">All Difficulties</option>

                                {difficulties.map((level) => (
                                    <option key={level} value={level}>
                                        {level}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </section>

                {/* Exercise List */}
                <section className="overflow-hidden rounded-2xl border border-[#363d47] bg-[#252b33]">
                    <div className="flex flex-col justify-between gap-2 border-b border-[#363d47] px-5 py-5 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-lg font-semibold">
                                Exercise Library
                            </h2>

                            <p className="mt-1 text-sm text-gray-400">
                                View and manage available exercises.
                            </p>
                        </div>

                        <button
                            onClick={loadExercises}
                            className="rounded-lg border border-[#363d47] px-4 py-2 text-sm text-gray-300 transition hover:bg-[#363d47]"
                        >
                            Refresh
                        </button>
                    </div>

                    {loading ? (
                        <div className="px-5 py-16 text-center text-gray-400">
                            Loading exercises...
                        </div>
                    ) : filteredExercises.length === 0 ? (
                        <div className="px-5 py-16 text-center">
                            <p className="text-lg font-medium text-gray-300">
                                No exercises found
                            </p>

                            <p className="mt-2 text-sm text-gray-500">
                                Add an exercise or change your filters.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
                            {filteredExercises.map((exercise) => (
                                <article
                                    key={exercise._id}
                                    className="rounded-xl border border-[#363d47] bg-[#1b2027] p-5 transition hover:border-[#f47738]/50"
                                >
                                    <div className="mb-4 flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="text-lg font-semibold">
                                                {exercise.name}
                                            </h3>

                                            <p className="mt-1 text-sm text-[#f47738]">
                                                {exercise.muscleGroup}
                                            </p>
                                        </div>

                                        <span className="rounded-full bg-[#f47738]/15 px-3 py-1 text-xs font-medium text-[#f47738]">
                                            {exercise.difficulty}
                                        </span>
                                    </div>

                                    <p className="mb-4 min-h-10 text-sm leading-6 text-gray-400">
                                        {exercise.description ||
                                            "No description provided."}
                                    </p>

                                    <div className="mb-4">
                                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Equipment
                                        </p>

                                        <div className="flex flex-wrap gap-2">
                                            {exercise.equipment?.length ? (
                                                exercise.equipment.map(
                                                    (item, index) => (
                                                        <span
                                                            key={`${item}-${index}`}
                                                            className="rounded-lg bg-[#252b33] px-2.5 py-1 text-xs text-gray-300"
                                                        >
                                                            {item}
                                                        </span>
                                                    )
                                                )
                                            ) : (
                                                <span className="text-xs text-gray-500">
                                                    No equipment listed
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {exercise.instructions?.length > 0 && (
                                        <div className="mb-5">
                                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                                Instructions
                                            </p>

                                            <ol className="list-inside list-decimal space-y-1 text-xs leading-5 text-gray-400">
                                                {exercise.instructions
                                                    .slice(0, 3)
                                                    .map((instruction, index) => (
                                                        <li key={index}>
                                                            {instruction}
                                                        </li>
                                                    ))}
                                            </ol>
                                        </div>
                                    )}

                                    <div className="flex gap-3 border-t border-[#363d47] pt-4">
                                        <button
                                            onClick={() =>
                                                openEditForm(exercise)
                                            }
                                            className="flex-1 rounded-lg border border-[#363d47] px-3 py-2 text-sm font-medium text-gray-300 transition hover:border-[#f47738] hover:text-[#f47738]"
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() =>
                                                handleDeactivate(exercise._id)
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
