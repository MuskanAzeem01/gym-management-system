"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
    assignWorkout,
    getWorkoutPlans,
    getMyAssignedMembers,
    type WorkoutPlan,
    type TrainerAssignedMember,
} from "@/services/workoutService";

function getTodayLocal() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function createInitialForm() {
    return {
        workoutPlan: "",
        startDate: getTodayLocal(),
        endDate: "",
        notes: "",
    };
}

export default function AssignWorkoutPage() {
    const [members, setMembers] = useState<TrainerAssignedMember[]>([]);
    const [plans, setPlans] = useState<WorkoutPlan[]>([]);
    const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

    const [form, setForm] = useState(createInitialForm);

    // Starts as true because data loads as soon as the page mounts.
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const savingRef = useRef(false);

    const inputClass =
        "w-full rounded-xl border border-[#363d47] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738] disabled:cursor-not-allowed disabled:opacity-60";

    const labelClass = "mb-2 block text-sm font-medium text-gray-300";

    // Fetches members and plans (used by the Refresh / Retry buttons).
    const fetchData = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        try {
            const [membersResult, plansResult] = await Promise.allSettled([
                getMyAssignedMembers(),
                getWorkoutPlans(),
            ]);

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            const errors: string[] = [];

            if (membersResult.status === "fulfilled") {
                const activeMembers = (
                    membersResult.value.members || []
                ).filter((member) => member.isActive);

                setMembers(activeMembers);

                const validMemberIds = new Set(
                    activeMembers.map((member) => member._id)
                );

                setSelectedMembers((previous) =>
                    previous.filter((id) => validMemberIds.has(id))
                );
            } else {
                errors.push("Unable to load your assigned members.");
            }

            if (plansResult.status === "fulfilled") {
                const activePlans = (
                    plansResult.value.plans || []
                ).filter((plan) => plan.isActive);

                setPlans(activePlans);

                setForm((previous) => ({
                    ...previous,
                    workoutPlan: activePlans.some(
                        (plan) => plan._id === previous.workoutPlan
                    )
                        ? previous.workoutPlan
                        : "",
                }));
            } else {
                errors.push("Unable to load workout plans.");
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
                    : "Unable to load assignment data."
            );
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, []);

    // Used by the Refresh / Retry buttons.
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
                const [membersResult, plansResult] = await Promise.allSettled([
                    getMyAssignedMembers(),
                    getWorkoutPlans(),
                ]);

                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                const errors: string[] = [];

                if (membersResult.status === "fulfilled") {
                    const activeMembers = (
                        membersResult.value.members || []
                    ).filter((member) => member.isActive);

                    setMembers(activeMembers);

                    const validMemberIds = new Set(
                        activeMembers.map((member) => member._id)
                    );

                    setSelectedMembers((previous) =>
                        previous.filter((id) => validMemberIds.has(id))
                    );
                } else {
                    errors.push("Unable to load your assigned members.");
                }

                if (plansResult.status === "fulfilled") {
                    const activePlans = (
                        plansResult.value.plans || []
                    ).filter((plan) => plan.isActive);

                    setPlans(activePlans);

                    setForm((previous) => ({
                        ...previous,
                        workoutPlan: activePlans.some(
                            (plan) => plan._id === previous.workoutPlan
                        )
                            ? previous.workoutPlan
                            : "",
                    }));
                } else {
                    errors.push("Unable to load workout plans.");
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
                        : "Unable to load assignment data."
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

    function toggleMember(memberId: string) {
        if (saving) return;

        setSelectedMembers((previous) =>
            previous.includes(memberId)
                ? previous.filter((id) => id !== memberId)
                : [...previous, memberId]
        );
    }

    function toggleAllMembers() {
        if (saving) return;

        const allSelected =
            members.length > 0 &&
            members.every((member) =>
                selectedMembers.includes(member._id)
            );

        setSelectedMembers(
            allSelected ? [] : members.map((member) => member._id)
        );
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (savingRef.current || loading) return;

        setError("");
        setSuccess("");

        if (selectedMembers.length === 0) {
            setError("Please select at least one member.");
            return;
        }

        if (new Set(selectedMembers).size !== selectedMembers.length) {
            setError("Duplicate member selection is not allowed.");
            return;
        }

        const validMemberIds = new Set(
            members.map((member) => member._id)
        );

        if (!selectedMembers.every((id) => validMemberIds.has(id))) {
            setError("One or more selected members are no longer available.");
            return;
        }

        if (!plans.some((plan) => plan._id === form.workoutPlan)) {
            setError("Please select a valid workout plan.");
            return;
        }

        const validDate = (value: string) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

            const date = new Date(`${value}T00:00:00`);

            return (
                !Number.isNaN(date.getTime()) &&
                date.getFullYear() === Number(value.slice(0, 4)) &&
                date.getMonth() + 1 === Number(value.slice(5, 7)) &&
                date.getDate() === Number(value.slice(8, 10))
            );
        };

        if (!validDate(form.startDate)) {
            setError("Please select a valid start date.");
            return;
        }

        if (form.endDate && !validDate(form.endDate)) {
            setError("Please select a valid end date.");
            return;
        }

        if (form.endDate && form.endDate < form.startDate) {
            setError("End date cannot be earlier than start date.");
            return;
        }

        if (form.notes.length > 1000) {
            setError("Notes cannot exceed 1000 characters.");
            return;
        }

        const assignedCount = selectedMembers.length;

        try {
            savingRef.current = true;
            setSaving(true);

            await assignWorkout({
                members: [...selectedMembers],
                workoutPlan: form.workoutPlan,
                startDate: form.startDate,
                ...(form.endDate ? { endDate: form.endDate } : {}),
                notes: form.notes.trim(),
            });

            if (!mountedRef.current) return;

            setSuccess(
                `Workout assigned successfully to ${assignedCount} ${
                    assignedCount === 1 ? "member" : "members"
                }!`
            );

            setSelectedMembers([]);
            setForm(createInitialForm());
        } catch (err) {
            if (!mountedRef.current) return;

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to assign workout."
            );
        } finally {
            savingRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    }

    const selectedPlan = plans.find(
        (plan) => plan._id === form.workoutPlan
    );

    const allMembersSelected =
        members.length > 0 &&
        members.every((member) =>
            selectedMembers.includes(member._id)
        );

    return (
        <div className="text-foreground">
            <div className="mx-auto max-w-7xl">

                {/* PAGE ACTION */}
                <div className="mb-6 flex justify-end">
                    <button
                        type="button"
                        onClick={loadData}
                        disabled={loading || saving}
                        className="rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50"
                    >
                        {loading ? "Refreshing..." : "↻ Refresh"}
                    </button>
                </div>

                {/* ALERTS */}
                {error && (
                    <div
                        role="alert"
                        className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                    >
                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={loadData}
                            disabled={loading || saving}
                            className="font-semibold underline disabled:opacity-50"
                        >
                            Retry
                        </button>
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

                {loading && members.length === 0 && plans.length === 0 ? (
                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] px-5 py-16 text-center text-gray-400">
                        Loading your assigned members and workout plans...
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">

                        {/* ASSIGNMENT FORM */}
                        <section className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">

                            <div className="mb-7">
                                <h2 className="text-xl font-semibold">
                                    New Workout Assignment
                                </h2>

                                <p className="mt-1 text-sm text-gray-400">
                                    Select one or multiple members and assign a workout plan.
                                </p>
                            </div>

                            {members.length === 0 || plans.length === 0 ? (
                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300">
                                    {members.length === 0 && (
                                        <p>
                                            No active members have been assigned to you by Admin.
                                        </p>
                                    )}

                                    {plans.length === 0 && (
                                        <p className="mt-2">
                                            No active workout plans are available. Create a workout plan first.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit}>
                                    <fieldset disabled={saving || loading}>
                                        <div className="space-y-5">

                                            {/* MEMBERS */}
                                            <div>
                                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                    <label className={labelClass}>
                                                        Select Members *
                                                    </label>

                                                    <span className="text-xs font-medium text-[#f47738]">
                                                        {selectedMembers.length} selected
                                                    </span>
                                                </div>

                                                <div className="overflow-hidden rounded-xl border border-[#363d47] bg-[#1b2027]">

                                                    <label className="flex cursor-pointer items-center gap-3 border-b border-[#363d47] px-4 py-3 transition hover:bg-[#252b33]">
                                                        <input
                                                            type="checkbox"
                                                            checked={allMembersSelected}
                                                            onChange={toggleAllMembers}
                                                            className="h-4 w-4 accent-[#f47738]"
                                                        />

                                                        <span className="text-sm font-semibold text-gray-200">
                                                            Select All Members
                                                        </span>
                                                    </label>

                                                    <div className="max-h-72 overflow-y-auto">
                                                        {members.map((member) => (
                                                            <label
                                                                key={member._id}
                                                                className="flex cursor-pointer items-center gap-3 border-b border-[#363d47]/60 px-4 py-3 last:border-b-0 transition hover:bg-[#252b33]"
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedMembers.includes(member._id)}
                                                                    onChange={() => toggleMember(member._id)}
                                                                    className="h-4 w-4 accent-[#f47738]"
                                                                />

                                                                <div className="min-w-0 flex-1">
                                                                    <p className="truncate text-sm font-medium text-white">
                                                                        {member.name}
                                                                    </p>

                                                                    <p className="truncate text-xs text-gray-500">
                                                                        {member.email}
                                                                    </p>
                                                                </div>

                                                                <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs text-green-400">
                                                                    Active
                                                                </span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>

                                                <p className="mt-2 text-xs text-gray-500">
                                                    Only members assigned to you by Admin are shown.
                                                </p>
                                            </div>

                                            {/* WORKOUT PLAN */}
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

                                            {/* DATES */}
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
                                                                endDate:
                                                                    form.endDate &&
                                                                    form.endDate < e.target.value
                                                                        ? ""
                                                                        : form.endDate,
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

                                            {/* NOTES */}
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
                                                    placeholder="Add instructions or notes for selected members..."
                                                />

                                                <p className="mt-1 text-right text-xs text-gray-500">
                                                    {form.notes.length}/1000
                                                </p>
                                            </div>
                                        </div>
                                    </fieldset>

                                    <button
                                        type="submit"
                                        disabled={
                                            saving ||
                                            loading ||
                                            selectedMembers.length === 0 ||
                                            !form.workoutPlan
                                        }
                                        className="mt-7 w-full rounded-xl bg-[#f47738] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#df642b] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {saving
                                            ? "Assigning Workout..."
                                            : `Assign Workout to ${selectedMembers.length || ""} ${
                                                selectedMembers.length === 1
                                                    ? "Member"
                                                    : "Members"
                                            }`}
                                    </button>
                                </form>
                            )}
                        </section>

                        {/* SELECTED PLAN PREVIEW */}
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
                                        {selectedPlan.description || "No description provided."}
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
                                            {selectedPlan.exercises.map((item, index) => (
                                                <div
                                                    key={`${selectedPlan._id}-${index}`}
                                                    className="rounded-xl bg-[#1b2027] p-3"
                                                >
                                                    <p className="text-sm font-medium text-gray-200">
                                                        {typeof item.exercise === "string"
                                                            ? "Exercise"
                                                            : item.exercise?.name || "Exercise"}
                                                    </p>

                                                    <p className="mt-1 text-xs text-gray-500">
                                                        {item.sets} sets × {item.reps} reps
                                                        {" · "}
                                                        {item.restSeconds ?? 60}s rest
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </aside>
                    </div>
                )}

                {/* SUMMARY */}
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            My Assigned Members
                        </p>

                        <p className="mt-2 text-3xl font-bold">
                            {loading && members.length === 0 ? "..." : members.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#363d47] bg-[#252b33] p-5">
                        <p className="text-sm text-gray-400">
                            Available Workout Plans
                        </p>

                        <p className="mt-2 text-3xl font-bold text-[#f47738]">
                            {loading && plans.length === 0 ? "..." : plans.length}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}