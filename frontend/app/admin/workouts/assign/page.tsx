
"use client";

import { FormEvent, useEffect, useState } from "react";
import {
    assignWorkout,
    getWorkoutPlans,
    type WorkoutPlan,
} from "@/services/workoutService";
import {
    getAllMembers,
    type AdminMember,
} from "@/services/adminService";

const initialForm = {
    member: "",
    workoutPlan: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    notes: "",
};

export default function AssignWorkoutPage() {
    const [members, setMembers] = useState<AdminMember[]>([]);
    const [plans, setPlans] = useState<WorkoutPlan[]>([]);

    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const inputClass =
        "w-full rounded-xl border border-[#363d47] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738]";

    const labelClass =
        "mb-2 block text-sm font-medium text-gray-300";

    useEffect(() => {
        let isMounted = true;

        async function fetchData() {
            try {
                setError("");

                const [membersResponse, plansResponse] = await Promise.all([
                    getAllMembers({
                        status: "active",
                        page: 1,
                        limit: 100,
                    }),
                    getWorkoutPlans(),
                ]);

                if (!isMounted) return;

                setMembers(
                    (membersResponse.members || []).filter(
                        (member) => member.isActive
                    )
                );

                setPlans(plansResponse.plans || []);
            } catch (err) {
                if (!isMounted) return;

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load members and workout plans."
                );
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        fetchData();

        return () => {
            isMounted = false;
        };
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!form.member || !form.workoutPlan) {
            setError("Please select a member and workout plan.");
            return;
        }

        if (form.endDate && form.endDate < form.startDate) {
            setError("End date cannot be earlier than start date.");
            return;
        }

        try {
            setSaving(true);

            await assignWorkout({
                member: form.member,
                workoutPlan: form.workoutPlan,
                startDate: form.startDate,
                ...(form.endDate
                    ? { endDate: form.endDate }
                    : {}),
                notes: form.notes.trim(),
            });

            setSuccess("Workout assigned successfully!");
            setForm(initialForm);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to assign workout."
            );
        } finally {
            setSaving(false);
        }
    }

    const selectedPlan = plans.find(
        (plan) => plan._id === form.workoutPlan
    );

    return (
        <main className="min-h-screen bg-[#15191f] px-4 py-8 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <div className="mb-8">
                    <p className="mb-2 text-sm font-medium text-[#f47738]">
                        GYMFLOW / ADMIN
                    </p>

                    <h1 className="text-3xl font-bold">
                        Assign Workouts
                    </h1>

                    <p className="mt-2 text-sm text-gray-400">
                        Assign personalized workout plans to your members.
                    </p>
                </div>

                {/* Navigation */}
                <div className="mb-8 flex flex-wrap gap-3 border-b border-[#363d47] pb-4">
                    <a
                        href="/admin/workouts"
                        className="rounded-lg px-4 py-2 text-sm text-gray-400 transition hover:bg-[#252b33] hover:text-white"
                    >
                        Exercise Library
                    </a>

                    <a
                        href="/admin/workouts/plans"
                        className="rounded-lg px-4 py-2 text-sm text-gray-400 transition hover:bg-[#252b33] hover:text-white"
                    >
                        Workout Plans
                    </a>

                    <span className="rounded-lg bg-[#f47738]/15 px-4 py-2 text-sm font-semibold text-[#f47738]">
                        Assign Workouts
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

                {loading ? (
                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] px-5 py-16 text-center text-gray-400">
                        Loading members and workout plans...
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">

                        {/* Assignment Form */}
                        <section className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
                            <div className="mb-7">
                                <h2 className="text-xl font-semibold">
                                    New Workout Assignment
                                </h2>

                                <p className="mt-1 text-sm text-gray-400">
                                    Select a member and assign a workout plan.
                                </p>
                            </div>

                            {members.length === 0 || plans.length === 0 ? (
                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300">
                                    {members.length === 0 && (
                                        <p>
                                            No active members are available.
                                        </p>
                                    )}

                                    {plans.length === 0 && (
                                        <p>
                                            No workout plans are available. Create a workout plan first.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit}>
                                    <div className="space-y-5">

                                        {/* Member */}
                                        <div>
                                            <label className={labelClass}>
                                                Select Member *
                                            </label>

                                            <select
                                                className={inputClass}
                                                value={form.member}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        member: e.target.value,
                                                    })
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Choose a member
                                                </option>

                                                {members.map((member) => (
                                                    <option
                                                        key={member._id || member.id}
                                                        value={member._id || member.id}
                                                    >
                                                        {member.name} — {member.email}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Workout Plan */}
                                        <div>
                                            <label className={labelClass}>
                                                Select Workout Plan *
                                            </label>

                                            <select
                                                className={inputClass}
                                                value={form.workoutPlan}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        workoutPlan: e.target.value,
                                                    })
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Choose a workout plan
                                                </option>

                                                {plans.map((plan) => (
                                                    <option
                                                        key={plan._id}
                                                        value={plan._id}
                                                    >
                                                        {plan.name} — {plan.difficulty}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Dates */}
                                        <div className="grid gap-5 sm:grid-cols-2">
                                            <div>
                                                <label className={labelClass}>
                                                    Start Date *
                                                </label>

                                                <input
                                                    type="date"
                                                    className={inputClass}
                                                    value={form.startDate}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            startDate: e.target.value,
                                                        })
                                                    }
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className={labelClass}>
                                                    End Date
                                                </label>

                                                <input
                                                    type="date"
                                                    min={form.startDate}
                                                    className={inputClass}
                                                    value={form.endDate}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            endDate: e.target.value,
                                                        })
                                                    }
                                                />

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Optional
                                                </p>
                                            </div>
                                        </div>

                                        {/* Notes */}
                                        <div>
                                            <label className={labelClass}>
                                                Additional Notes
                                            </label>

                                            <textarea
                                                rows={4}
                                                maxLength={1000}
                                                className={inputClass}
                                                value={form.notes}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        notes: e.target.value,
                                                    })
                                                }
                                                placeholder="Add instructions or notes for this member..."
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="mt-7 w-full rounded-xl bg-[#f47738] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#df642b] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {saving
                                            ? "Assigning Workout..."
                                            : "Assign Workout"}
                                    </button>
                                </form>
                            )}
                        </section>

                        {/* Selected Plan Preview */}
                        <aside className="h-fit rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-6">
                            <h2 className="text-lg font-semibold">
                                Workout Plan Preview
                            </h2>

                            <p className="mt-1 text-sm text-gray-400">
                                Selected plan details.
                            </p>

                            {!selectedPlan ? (
                                <div className="mt-6 rounded-xl bg-[#1b2027] p-5 text-center">
                                    <p className="text-sm text-gray-500">
                                        Select a workout plan to see its details here.
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-6">
                                    <h3 className="text-xl font-semibold text-[#f47738]">
                                        {selectedPlan.name}
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-gray-400">
                                        {selectedPlan.description ||
                                            "No description provided."}
                                    </p>

                                    <div className="my-5 grid grid-cols-2 gap-3">
                                        <div className="rounded-xl bg-[#1b2027] p-3">
                                            <p className="text-xs text-gray-500">
                                                Duration
                                            </p>

                                            <p className="mt-1 font-semibold">
                                                {selectedPlan.durationWeeks} Weeks
                                            </p>
                                        </div>

                                        <div className="rounded-xl bg-[#1b2027] p-3">
                                            <p className="text-xs text-gray-500">
                                                Difficulty
                                            </p>

                                            <p className="mt-1 font-semibold">
                                                {selectedPlan.difficulty}
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Included Exercises
                                        </p>

                                        <div className="space-y-2">
                                            {selectedPlan.exercises.map(
                                                (item, index) => (
                                                    <div
                                                        key={index}
                                                        className="rounded-xl bg-[#1b2027] p-3"
                                                    >
                                                        <p className="text-sm font-medium text-gray-200">
                                                            {typeof item.exercise === "string"
                                                                ? "Exercise"
                                                                : item.exercise.name}
                                                        </p>

                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {item.sets} sets × {item.reps} reps
                                                            {" · "}
                                                            {item.restSeconds ?? 60}s rest
                                                        </p>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </aside>
                    </div>
                )}

                {/* Summary */}
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Active Members
                        </p>

                        <p className="mt-2 text-3xl font-bold">
                            {members.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Available Workout Plans
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#f47738]">
                            {plans.length}
                        </p>
                    </div>
                </div>

            </div>
        </main>
    );
}
