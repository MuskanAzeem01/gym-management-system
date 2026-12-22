"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
    AdminMember,
    MemberActivity,
    getMemberById,
    getMemberActivity,
    updateMember,
    deactivateMember,
    reactivateMember,
} from "@/services/adminService";

interface MemberDetailsClientProps {
    memberId: string;
}

interface EditForm {
    name: string;
    email: string;
    phone: string;
}

type StatusAction = "deactivate" | "reactivate" | null;

export default function MemberDetailsClient({
    memberId,
}: MemberDetailsClientProps) {
    const pathname = usePathname();

    const membersPath = pathname.startsWith("/admin")
        ? "/admin/members"
        : "/dashboard/members";

    const [member, setMember] = useState<AdminMember | null>(null);

    // Starts as true because the member loads as soon as the page mounts.
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [form, setForm] = useState<EditForm>({
        name: "",
        email: "",
        phone: "",
    });

    const [confirmAction, setConfirmAction] = useState<StatusAction>(null);
    const [statusLoading, setStatusLoading] = useState(false);
    const [statusError, setStatusError] = useState("");

    // Activity History State
    const [activities, setActivities] = useState<MemberActivity[]>([]);

    // Starts as true because activities load as soon as the page mounts.
    const [activityLoading, setActivityLoading] = useState(true);
    const [activityError, setActivityError] = useState("");
    const [activityPage, setActivityPage] = useState(1);
    const [activityTotalPages, setActivityTotalPages] = useState(1);
    const [activityTotal, setActivityTotal] = useState(0);

    // Fetch Member (used by the "Try Again" button).
    const fetchMember = useCallback(async () => {
        try {
            const response = await getMemberById(memberId);
            setMember(response.member);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load member details."
            );
        } finally {
            setLoading(false);
        }
    }, [memberId]);

    // Used by the "Try Again" button.
    const loadMember = useCallback(async () => {
        setLoading(true);
        setError("");

        await fetchMember();
    }, [fetchMember]);

    // Fetch Activity History (used by the "Retry" button and after updates).
    const fetchActivities = useCallback(async () => {
        try {
            const response = await getMemberActivity(
                memberId,
                activityPage,
                10
            );

            setActivities(response.activities || []);
            setActivityTotalPages(
                response.pagination?.totalPages || 1
            );
            setActivityTotal(
                response.pagination?.totalActivities || 0
            );
        } catch (err) {
            setActivityError(
                err instanceof Error
                    ? err.message
                    : "Unable to load activity history."
            );
        } finally {
            setActivityLoading(false);
        }
    }, [memberId, activityPage]);

    // Used by the "Retry" button and after the member is updated.
    const loadActivities = useCallback(async () => {
        setActivityLoading(true);
        setActivityError("");

        await fetchActivities();
    }, [fetchActivities]);

    // Changing the page triggers the effect below, so the loading state
    // is set here, at the moment the page changes.
    const goToActivityPage = (page: number) => {
        setActivityLoading(true);
        setActivityError("");
        setActivityPage(page);
    };

    // Load member when the page mounts (or memberId changes).
    useEffect(() => {
        if (!memberId) return;

        let active = true;

        const loadInitialMember = async () => {
            try {
                const response = await getMemberById(memberId);
                if (!active) return;

                setMember(response.member);
            } catch (err) {
                if (!active) return;

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load member details."
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        void loadInitialMember();

        return () => {
            active = false;
        };
    }, [memberId]);

    // Load activity history when the page mounts (or memberId / page changes).
    useEffect(() => {
        if (!memberId) return;

        let active = true;

        const loadInitialActivities = async () => {
            try {
                const response = await getMemberActivity(
                    memberId,
                    activityPage,
                    10
                );
                if (!active) return;

                setActivities(response.activities || []);
                setActivityTotalPages(
                    response.pagination?.totalPages || 1
                );
                setActivityTotal(
                    response.pagination?.totalActivities || 0
                );
            } catch (err) {
                if (!active) return;

                setActivityError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load activity history."
                );
            } finally {
                if (active) setActivityLoading(false);
            }
        };

        void loadInitialActivities();

        return () => {
            active = false;
        };
    }, [memberId, activityPage]);

    // Edit Functions
    const startEditing = () => {
        if (!member) return;

        setForm({
            name: member.name,
            email: member.email,
            phone: member.phone || "",
        });

        setSaveError("");
        setSuccessMessage("");
        setIsEditing(true);
    };

    const cancelEditing = () => {
        if (saving) return;

        setIsEditing(false);
        setSaveError("");

        if (member) {
            setForm({
                name: member.name,
                email: member.email,
                phone: member.phone || "",
            });
        }
    };

    const handleEditButton = () => {
        if (isEditing) {
            cancelEditing();
        } else {
            startEditing();
        }
    };

    const handleChange = (field: keyof EditForm, value: string) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    // Update Member
    const handleUpdate = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!member || saving) return;

        setSaveError("");
        setSuccessMessage("");

        const name = form.name.trim();
        const email = form.email.trim().toLowerCase();
        const phone = form.phone.trim();

        if (!name) {
            setSaveError("Name is required.");
            return;
        }

        if (name.length > 80) {
            setSaveError("Name cannot exceed 80 characters.");
            return;
        }

        if (!email || email.length > 254) {
            setSaveError("Please enter a valid email address.");
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            setSaveError("Please enter a valid email address.");
            return;
        }

        if (!phone) {
            setSaveError("Phone number is required.");
            return;
        }

        if (phone.length > 20) {
            setSaveError("Phone number cannot exceed 20 characters.");
            return;
        }

        try {
            setSaving(true);

            const response = await updateMember(memberId, {
                name,
                email,
                phone,
            });

            setMember(response.member);
            setIsEditing(false);
            setSuccessMessage(
                response.message || "Member updated successfully."
            );

            if (activityPage === 1) {
                await loadActivities();
            } else {
                goToActivityPage(1);
            }
        } catch (err) {
            setSaveError(
                err instanceof Error
                    ? err.message
                    : "Unable to update member."
            );
        } finally {
            setSaving(false);
        }
    };

    // Deactivate / Reactivate Member
    const handleStatusChange = async () => {
        if (!confirmAction || !member || statusLoading) return;

        const action = confirmAction;

        try {
            setStatusLoading(true);
            setStatusError("");
            setSuccessMessage("");
            setConfirmAction(null);

            const response =
                action === "deactivate"
                    ? await deactivateMember(memberId)
                    : await reactivateMember(memberId);

            setMember(response.member);

            setSuccessMessage(
                response.message ||
                    (action === "deactivate"
                        ? "Member deactivated successfully."
                        : "Member reactivated successfully.")
            );

            if (activityPage === 1) {
                await loadActivities();
            } else {
                goToActivityPage(1);
            }
        } catch (err) {
            setStatusError(
                err instanceof Error
                    ? err.message
                    : "Unable to update member status."
            );
        } finally {
            setStatusLoading(false);
        }
    };

    // Date Formatting
    const formatDate = (date?: string) => {
        if (!date) return "Not available";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Not available";
        }

        return parsedDate.toLocaleString("en-PK", {
            dateStyle: "long",
            timeStyle: "short",
        });
    };

    // Activity Labels
    const getActivityLabel = (action: MemberActivity["action"]) => {
        switch (action) {
            case "MEMBER_CREATED":
                return "Member Created";

            case "MEMBER_UPDATED":
                return "Member Updated";

            case "MEMBER_DEACTIVATED":
                return "Member Deactivated";

            case "MEMBER_REACTIVATED":
                return "Member Reactivated";

            default:
                return "Account Activity";
        }
    };

    const getActivityStyle = (action: MemberActivity["action"]) => {
        switch (action) {
            case "MEMBER_CREATED":
                return "bg-blue-500/10 text-blue-400 border-blue-500/20";

            case "MEMBER_UPDATED":
                return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

            case "MEMBER_DEACTIVATED":
                return "bg-red-500/10 text-red-400 border-red-500/20";

            case "MEMBER_REACTIVATED":
                return "bg-green-500/10 text-green-400 border-green-500/20";

            default:
                return "bg-gray-500/10 text-gray-400 border-gray-500/20";
        }
    };

    const detailItem = (label: string, value: string) => (
        <div className="rounded-xl border border-[#353c46] bg-[#252b33] p-4">
            <p className="mb-2 text-sm text-gray-400">{label}</p>
            <p className="break-words font-medium text-white">{value}</p>
        </div>
    );

    const inputClass =
        "mt-2 w-full rounded-lg border border-[#414955] bg-[#15191f] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738]";

    // Member Loading
    if (loading) {
        return (
            <main className="min-h-screen bg-[#15191f] px-5 py-10 text-white">
                <div className="mx-auto max-w-5xl">
                    <p className="text-gray-400">
                        Loading member details...
                    </p>
                </div>
            </main>
        );
    }

    // Member Error
    if (error || !member) {
        return (
            <main className="min-h-screen bg-[#15191f] px-5 py-10 text-white">
                <div className="mx-auto max-w-5xl">
                    <Link
                        href={membersPath}
                        className="text-sm text-[#f47738] hover:underline"
                    >
                        ← Back to Members
                    </Link>

                    <div className="mt-8 rounded-xl border border-red-500/30 bg-red-500/10 p-6">
                        <h2 className="text-lg font-semibold text-white">
                            Unable to load member
                        </h2>

                        <p className="mt-2 text-sm text-red-300">
                            {error || "Member not found."}
                        </p>

                        <button
                            type="button"
                            onClick={loadMember}
                            className="mt-5 rounded-lg bg-[#f47738] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e76529]"
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#15191f] px-5 py-8 text-white sm:px-8">
            <div className="mx-auto max-w-5xl">

                <Link
                    href={membersPath}
                    className="text-sm text-[#f47738] hover:underline"
                >
                    ← Back to Members
                </Link>

                {/* Page Header */}
                <div className="mb-8 mt-6">
                    <div className="flex flex-wrap items-center justify-between gap-5">
                        <div>
                            <p className="text-sm text-gray-400">
                                Member Management
                            </p>

                            <h1 className="mt-1 text-3xl font-bold">
                                Member Details
                            </h1>

                            <p className="mt-2 text-sm text-gray-400">
                                View and manage member account information.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <span
                                className={`rounded-full px-4 py-2 text-sm font-medium ${
                                    member.isActive
                                        ? "bg-green-500/10 text-green-400"
                                        : "bg-red-500/10 text-red-400"
                                }`}
                            >
                                {member.isActive
                                    ? "Active Account"
                                    : "Inactive Account"}
                            </span>

                            <button
                                type="button"
                                onClick={handleEditButton}
                                disabled={saving || statusLoading}
                                className="rounded-lg bg-[#f47738] px-5 py-3 text-sm font-semibold text-white hover:bg-[#e76529] disabled:opacity-60"
                            >
                                {isEditing ? "Close Editor" : "Edit Member"}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setStatusError("");
                                    setConfirmAction(
                                        member.isActive
                                            ? "deactivate"
                                            : "reactivate"
                                    );
                                }}
                                disabled={statusLoading || saving}
                                className={`rounded-lg px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
                                    member.isActive
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-green-600 hover:bg-green-700"
                                }`}
                            >
                                {statusLoading
                                    ? "Updating..."
                                    : member.isActive
                                    ? "Deactivate Member"
                                    : "Reactivate Member"}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Success Message */}
                {successMessage && (
                    <div
                        role="status"
                        className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400"
                    >
                        {successMessage}
                    </div>
                )}

                {/* Status Error */}
                {statusError && (
                    <div
                        role="alert"
                        className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
                    >
                        {statusError}
                    </div>
                )}

                {/* Confirmation */}
                {confirmAction && (
                    <div className="mb-6 rounded-xl border border-[#414955] bg-[#252b33] p-5">
                        <h3 className="font-semibold text-white">
                            {confirmAction === "deactivate"
                                ? "Deactivate this member?"
                                : "Reactivate this member?"}
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-gray-400">
                            {confirmAction === "deactivate"
                                ? "This member's account will become inactive. The member's record and information will remain safe in the database."
                                : "This member's account will become active again and the member will be able to use the account subject to normal login checks."}
                        </p>

                        <div className="mt-5 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={handleStatusChange}
                                disabled={statusLoading}
                                className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
                                    confirmAction === "deactivate"
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-green-600 hover:bg-green-700"
                                }`}
                            >
                                {statusLoading
                                    ? "Please wait..."
                                    : confirmAction === "deactivate"
                                    ? "Yes, Deactivate"
                                    : "Yes, Reactivate"}
                            </button>

                            <button
                                type="button"
                                onClick={() => setConfirmAction(null)}
                                disabled={statusLoading}
                                className="rounded-lg border border-[#414955] px-5 py-2.5 text-sm font-semibold text-gray-300 hover:bg-[#303844]"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {/* Member Details Card */}
                <section className="rounded-2xl border border-[#353c46] bg-[#20262e] p-6 sm:p-8">

                    <div className="flex flex-wrap items-center gap-5 border-b border-[#353c46] pb-7">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f47738]/15 text-2xl font-bold text-[#f47738]">
                            {member.name?.charAt(0).toUpperCase() || "M"}
                        </div>

                        <div>
                            <h2 className="text-2xl font-semibold">
                                {member.name}
                            </h2>

                            <p className="mt-1 text-sm text-gray-400">
                                {member.email}
                            </p>
                        </div>
                    </div>

                    {/* Edit Form */}
                    {isEditing ? (
                        <form onSubmit={handleUpdate} className="mt-7">
                            <h3 className="mb-5 text-lg font-semibold">
                                Edit Personal Information
                            </h3>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <label className="text-sm text-gray-300">
                                    Full Name

                                    <input
                                        type="text"
                                        value={form.name}
                                        onChange={(event) =>
                                            handleChange(
                                                "name",
                                                event.target.value
                                            )
                                        }
                                        maxLength={80}
                                        required
                                        className={inputClass}
                                        placeholder="Enter full name"
                                    />
                                </label>

                                <label className="text-sm text-gray-300">
                                    Email Address

                                    <input
                                        type="email"
                                        value={form.email}
                                        onChange={(event) =>
                                            handleChange(
                                                "email",
                                                event.target.value
                                            )
                                        }
                                        maxLength={254}
                                        required
                                        className={inputClass}
                                        placeholder="Enter email address"
                                    />
                                </label>

                                <label className="text-sm text-gray-300 sm:col-span-2">
                                    Phone Number

                                    <input
                                        type="tel"
                                        value={form.phone}
                                        onChange={(event) =>
                                            handleChange(
                                                "phone",
                                                event.target.value
                                            )
                                        }
                                        maxLength={20}
                                        required
                                        className={inputClass}
                                        placeholder="Enter phone number"
                                    />
                                </label>
                            </div>

                            {saveError && (
                                <div
                                    role="alert"
                                    className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
                                >
                                    {saveError}
                                </div>
                            )}

                            <div className="mt-7 flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-lg bg-[#f47738] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#e76529] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>

                                <button
                                    type="button"
                                    onClick={cancelEditing}
                                    disabled={saving}
                                    className="rounded-lg border border-[#414955] px-6 py-3 text-sm font-semibold text-gray-300 transition hover:bg-[#303844] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <div className="mt-7">
                                <h3 className="mb-4 text-lg font-semibold">
                                    Personal Information
                                </h3>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    {detailItem("Full Name", member.name)}
                                    {detailItem("Email Address", member.email)}
                                    {detailItem(
                                        "Phone Number",
                                        member.phone || "Not provided"
                                    )}
                                    {detailItem("Account Role", member.role)}
                                </div>
                            </div>

                            <div className="mt-8">
                                <h3 className="mb-4 text-lg font-semibold">
                                    Account Information
                                </h3>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    {detailItem(
                                        "Account Status",
                                        member.isActive ? "Active" : "Inactive"
                                    )}

                                    {detailItem(
                                        "Email Verification",
                                        member.isEmailVerified
                                            ? "Verified"
                                            : "Pending"
                                    )}

                                    {detailItem(
                                        "Account Created",
                                        formatDate(member.createdAt)
                                    )}

                                    {detailItem(
                                        "Last Updated",
                                        formatDate(member.updatedAt)
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </section>

                {/* ACTIVITY HISTORY */}
                <section className="mt-8 rounded-2xl border border-[#353c46] bg-[#20262e] p-6 sm:p-8">

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#353c46] pb-5">
                        <div>
                            <h2 className="text-xl font-semibold">
                                Activity History
                            </h2>

                            <p className="mt-1 text-sm text-gray-400">
                                Record of actions performed on this member account.
                            </p>
                        </div>

                        <span className="rounded-full bg-[#f47738]/10 px-4 py-2 text-sm font-medium text-[#f47738]">
                            {activityTotal} Activities
                        </span>
                    </div>

                    {/* Activity Loading */}
                    {activityLoading && (
                        <div className="py-10 text-center">
                            <p className="text-sm text-gray-400">
                                Loading activity history...
                            </p>
                        </div>
                    )}

                    {/* Activity Error */}
                    {!activityLoading && activityError && (
                        <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-5">
                            <p className="text-sm text-red-300">
                                {activityError}
                            </p>

                            <button
                                type="button"
                                onClick={loadActivities}
                                className="mt-4 rounded-lg bg-[#f47738] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e76529]"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Empty State */}
                    {!activityLoading &&
                        !activityError &&
                        activities.length === 0 && (
                            <div className="py-12 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#303844] text-2xl">
                                    <span aria-hidden="true">↻</span>
                                </div>

                                <h3 className="mt-4 font-semibold text-white">
                                    No Activity Yet
                                </h3>

                                <p className="mt-2 text-sm text-gray-400">
                                    Member actions will appear here when they are performed.
                                </p>
                            </div>
                        )}

                    {/* Activity Timeline */}
                    {!activityLoading &&
                        !activityError &&
                        activities.length > 0 && (
                            <div className="mt-6 space-y-5">
                                {activities.map((activity) => (
                                    <div
                                        key={activity._id}
                                        className="relative border-l-2 border-[#414955] pb-2 pl-6 last:border-l-transparent"
                                    >
                                        <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-[#f47738] bg-[#20262e]" />

                                        <div className="rounded-xl border border-[#353c46] bg-[#252b33] p-5">
                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                <span
                                                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${getActivityStyle(
                                                        activity.action
                                                    )}`}
                                                >
                                                    {getActivityLabel(
                                                        activity.action
                                                    )}
                                                </span>

                                                <span className="text-xs text-gray-400">
                                                    {formatDate(activity.createdAt)}
                                                </span>
                                            </div>

                                            <p className="mt-4 text-sm leading-6 text-gray-200">
                                                {activity.description}
                                            </p>

                                            {activity.changedFields &&
                                                activity.changedFields.length > 0 && (
                                                    <div className="mt-4">
                                                        <p className="mb-2 text-xs font-medium text-gray-400">
                                                            Updated Fields
                                                        </p>

                                                        <div className="flex flex-wrap gap-2">
                                                            {activity.changedFields.map(
                                                                (field) => (
                                                                    <span
                                                                        key={field}
                                                                        className="rounded-md bg-[#353c46] px-3 py-1.5 text-xs text-gray-300"
                                                                    >
                                                                        {field}
                                                                    </span>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                            <div className="mt-4 border-t border-[#414955] pt-3">
                                                <p className="text-xs text-gray-400">
                                                    Performed by
                                                </p>

                                                {activity.performedBy ? (
                                                    <div className="mt-1">
                                                        <p className="text-sm font-medium text-white">
                                                            {activity.performedBy.name}
                                                        </p>

                                                        <p className="mt-0.5 text-xs text-gray-400">
                                                            {activity.performedBy.email}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <p className="mt-1 text-sm text-gray-400">
                                                        Admin information unavailable
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                    {/* Pagination */}
                    {!activityLoading &&
                        !activityError &&
                        activityTotalPages > 1 && (
                            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#353c46] pt-5">
                                <p className="text-sm text-gray-400">
                                    Page {activityPage} of {activityTotalPages}
                                </p>

                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            goToActivityPage(
                                                Math.max(1, activityPage - 1)
                                            )
                                        }
                                        disabled={activityPage <= 1}
                                        className="rounded-lg border border-[#414955] px-4 py-2 text-sm font-medium text-gray-300 hover:bg-[#303844] disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Previous
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            goToActivityPage(
                                                Math.min(
                                                    activityTotalPages,
                                                    activityPage + 1
                                                )
                                            )
                                        }
                                        disabled={
                                            activityPage >= activityTotalPages
                                        }
                                        className="rounded-lg border border-[#414955] px-4 py-2 text-sm font-medium text-gray-300 hover:bg-[#303844] disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                </section>
            </div>
        </main>
    );
}