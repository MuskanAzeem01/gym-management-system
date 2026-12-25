
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    FiActivity,
    FiCalendar,
    FiClock,
    FiUsers,
    FiPlus,
    FiSearch,
    FiX,
    FiCheckCircle,
    FiAlertCircle,
    FiRefreshCw,
    FiShield,
} from "react-icons/fi";

import { Trainer, getTrainers } from "@/lib/trainerApi";
import api from "@/lib/api";

import {
    GymClass,
    Booking,
    getGymClasses,
    getAllBookings,
    createGymClass,
    updateGymClass,
    deleteGymClass,
    adminCancelBooking,
} from "@/lib/bookingApi";

// Logged-in admin information
interface CurrentUser {
    id: string;
    name: string;
    email: string;
    role: "admin" | "member" | "trainer";
}

interface CurrentUserResponse {
    success: boolean;
    user: CurrentUser;
}

// Class form data
interface ClassFormData {
    name: string;
    description: string;
    trainer: string;
    category: string;
    date: string;
    startTime: string;
    duration: number;
    capacity: number;
}

// Initial form values
const initialFormData: ClassFormData = {
    name: "",
    description: "",
    trainer: "",
    category: "",
    date: "",
    startTime: "",
    duration: 60,
    capacity: 15,
};

export default function BookingsPage() {
    const router = useRouter();

    // Admin information
    const [isAdmin, setIsAdmin] = useState(false);

    // Dashboard data
    const [classes, setClasses] = useState<GymClass[]>([]);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [trainers, setTrainers] = useState<Trainer[]>([]);

    // Selected trainer for availability calendar
    const [selectedTrainerId, setSelectedTrainerId] = useState("");

    // Loading and messages
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Search and filters
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");

    // Current date
    const [currentDate, setCurrentDate] = useState<Date | null>(null);

    // Class modal
    const [showClassForm, setShowClassForm] = useState(false);
    const [editingClassId, setEditingClassId] = useState<string | null>(null);
    const [formData, setFormData] = useState<ClassFormData>(initialFormData);
    const [saving, setSaving] = useState(false);

    // Get selected trainer details
    const selectedTrainer = trainers.find(
        (trainer) => trainer._id === selectedTrainerId
    );

    // Weekly calendar days
    const weekDays = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
    ];

    // Fetch admin dashboard data
    const fetchDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            // Verify logged-in user
            const userResponse = await api.get<CurrentUserResponse>("/auth/me");
            const currentUser = userResponse.data.user;

            // Only admin can access this dashboard
            if (currentUser.role !== "admin") {
                setIsAdmin(false);
                setError("Admin access is required to view this page.");
                return;
            }

            setIsAdmin(true);

            // Fetch classes, bookings and trainers
            const [classResponse, bookingResponse, trainerResponse] =
                await Promise.all([
                    getGymClasses(),
                    getAllBookings(),
                    getTrainers(),
                ]);

            setClasses(classResponse.data || []);
            setBookings(bookingResponse.data || []);
            setTrainers(trainerResponse.data || []);

        } catch (err) {
            console.error("Admin booking dashboard error:", err);
            setError("Unable to load admin dashboard. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    // Load dashboard when page opens
    useEffect(() => {
        const loadDashboard = async () => {
            await fetchDashboardData();
        };

        loadDashboard();
    }, [fetchDashboardData]);

    // Set current date after component mounts
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCurrentDate(new Date());
    }, []);

    // Create or update gym class
    const handleSaveClass = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        try {
            setError("");
            setSuccess("");
            setSaving(true);

            const classData = {
                ...formData,
                duration: Number(formData.duration),
                capacity: Number(formData.capacity),
            };

            if (editingClassId) {
                await updateGymClass(editingClassId, classData);
                setSuccess("Class updated successfully!");
            } else {
                await createGymClass(classData);
                setSuccess("New class created successfully!");
            }

            setShowClassForm(false);
            setEditingClassId(null);
            setFormData(initialFormData);

            await fetchDashboardData();

        } catch (err) {
            console.error("Save class error:", err);

            const apiError = (
                err as { response?: { data?: { message?: string } } }
            ).response?.data?.message;

            setError(apiError || "Unable to save class. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    // Open edit class modal
    const handleEditClass = (gymClass: GymClass) => {
        setEditingClassId(gymClass._id);

        setFormData({
            name: gymClass.name,
            description: gymClass.description,
            trainer:
                typeof gymClass.trainer === "string"
                    ? gymClass.trainer
                    : gymClass.trainer._id,
            category: gymClass.category,
            date: gymClass.date
                ? new Date(gymClass.date).toISOString().split("T")[0]
                : "",
            startTime: gymClass.startTime,
            duration: gymClass.duration,
            capacity: gymClass.capacity,
        });

        setShowClassForm(true);
    };

    // Delete gym class
    const handleDeleteClass = async (classId: string) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this class?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await deleteGymClass(classId);

            setSuccess("Class deleted successfully!");
            await fetchDashboardData();

        } catch (err) {
            console.error("Delete class error:", err);

            const apiError = (
                err as { response?: { data?: { message?: string } } }
            ).response?.data?.message;

            setError(apiError || "Unable to delete class. Please try again.");
        }
    };

    // Cancel any member booking as admin
    const handleCancelBooking = async (bookingId: string) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await adminCancelBooking(bookingId);

            setSuccess("Booking cancelled successfully!");
            await fetchDashboardData();

        } catch (err) {
            console.error("Cancel booking error:", err);

            const apiError = (
                err as { response?: { data?: { message?: string } } }
            ).response?.data?.message;

            setError(apiError || "Unable to cancel booking. Please try again.");
        }
    };

    // Filter classes
    const filteredClasses = classes.filter((gymClass) => {
        const matchesSearch =
            gymClass.name.toLowerCase().includes(search.toLowerCase()) ||
            gymClass.category.toLowerCase().includes(search.toLowerCase());

        const matchesCategory =
            selectedCategory === "All" ||
            gymClass.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    // Categories
    const categories = [
        "All",
        ...Array.from(
            new Set(classes.map((gymClass) => gymClass.category))
        ),
    ];

    // Dashboard statistics
    const scheduledClasses = classes.filter(
        (gymClass) => gymClass.status === "Scheduled"
    ).length;

    const activeBookings = bookings.filter(
        (booking) => booking.status === "Booked"
    ).length;

    const availableSeats = classes
        .filter((gymClass) => gymClass.status === "Scheduled")
        .reduce(
            (total, gymClass) =>
                total +
                Math.max(
                    0,
                    gymClass.capacity - (gymClass.bookedCount || 0)
                ),
            0
        );

    const cancelledBookings = bookings.filter(
        (booking) => booking.status === "Cancelled"
    ).length;

    return (
        <div className="min-h-screen bg-background text-foreground">
            <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-8">

                    {/* Page Header */}
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <p className="mb-2 text-sm font-medium text-[#F47738]">
                                GYMFLOW MANAGEMENT
                            </p>

                            <h1 className="text-3xl font-bold tracking-tight">
                                Bookings & Scheduling
                            </h1>

                            <p className="mt-2 text-sm text-[#9CA3AF]">
                                Manage gym classes, schedules and member bookings.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 rounded-xl border border-[#363D47] bg-[#252B33] px-4 py-3">
                            <FiCalendar className="text-[#F47738]" size={18} />
                            <span className="text-sm font-medium">
                                {currentDate
                                    ? currentDate.toLocaleDateString("en-US", {
                                        weekday: "long",
                                        month: "short",
                                        day: "numeric",
                                    })
                                    : "Loading date..."}
                            </span>
                        </div>
                    </div>

                    {/* Access Check */}
                    {!loading && !isAdmin && (
                        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
                            <FiShield
                                size={35}
                                className="mx-auto text-red-400"
                            />

                            <h2 className="mt-4 text-lg font-bold">
                                Admin Access Required
                            </h2>

                            <p className="mt-2 text-sm text-[#9CA3AF]">
                                This page is only available to administrators.
                            </p>

                            <button
                                onClick={() => router.push("/login")}
                                className="mt-5 rounded-xl bg-[#F47738] px-5 py-3 text-sm font-semibold text-white"
                            >
                                Go to Login
                            </button>
                        </div>
                    )}

                    {/* Admin Dashboard */}
                    {isAdmin && (
                        <>
                            {/* Success Message */}
                            {success && (
                                <div className="flex items-center gap-3 rounded-xl border border-[#22C58B]/30 bg-[#22C58B]/10 p-4 text-sm text-[#22C58B]">
                                    <FiCheckCircle size={18} />
                                    {success}
                                </div>
                            )}

                            {/* Error Message */}
                            {error && (
                                <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                                    <FiAlertCircle size={18} />
                                    {error}
                                </div>
                            )}

                            {/* Statistics */}
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                                <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-[#9CA3AF]">
                                                Scheduled Classes
                                            </p>
                                            <h2 className="mt-3 text-3xl font-bold">
                                                {loading ? "..." : scheduledClasses}
                                            </h2>
                                        </div>
                                        <div className="rounded-xl bg-[#F47738]/10 p-3">
                                            <FiActivity size={23} className="text-[#F47738]" />
                                        </div>
                                    </div>
                                    <p className="mt-3 text-xs text-[#9CA3AF]">
                                        Currently scheduled gym classes
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-[#9CA3AF]">
                                                Active Bookings
                                            </p>
                                            <h2 className="mt-3 text-3xl font-bold">
                                                {loading ? "..." : activeBookings}
                                            </h2>
                                        </div>
                                        <div className="rounded-xl bg-blue-500/10 p-3">
                                            <FiUsers size={23} className="text-blue-400" />
                                        </div>
                                    </div>
                                    <p className="mt-3 text-xs text-[#9CA3AF]">
                                        Active member reservations
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-[#9CA3AF]">
                                                Available Seats
                                            </p>
                                            <h2 className="mt-3 text-3xl font-bold">
                                                {loading ? "..." : availableSeats}
                                            </h2>
                                        </div>
                                        <div className="rounded-xl bg-[#22C58B]/10 p-3">
                                            <FiCheckCircle size={23} className="text-[#22C58B]" />
                                        </div>
                                    </div>
                                    <p className="mt-3 text-xs text-[#9CA3AF]">
                                        Seats available in scheduled classes
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-[#9CA3AF]">
                                                Cancelled Bookings
                                            </p>
                                            <h2 className="mt-3 text-3xl font-bold">
                                                {loading ? "..." : cancelledBookings}
                                            </h2>
                                        </div>
                                        <div className="rounded-xl bg-red-500/10 p-3">
                                            <FiX size={23} className="text-red-400" />
                                        </div>
                                    </div>
                                    <p className="mt-3 text-xs text-[#9CA3AF]">
                                        Total cancelled reservations
                                    </p>
                                </div>
                            </div>

                            {/* Trainer Availability Calendar */}
                            <section className="space-y-5 rounded-2xl border border-[#363D47] bg-[#252B33] p-6">
                                {/* Calendar Header */}
                                <div>
                                    <h2 className="text-xl font-bold text-[#F4F5F7]">
                                        Trainer Availability Calendar
                                    </h2>
                                    <p className="mt-1 text-sm text-[#9CA3AF]">
                                        View trainers&apos; weekly availability and working hours.
                                    </p>
                                </div>

                                {/* Trainer Selection */}
                                <div className="max-w-sm">
                                    <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
                                        Select Trainer
                                    </label>

                                    <select
                                        value={selectedTrainerId}
                                        onChange={(e) => setSelectedTrainerId(e.target.value)}
                                        className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
                                    >
                                        <option value="">Choose a trainer</option>

                                        {trainers
                                            .filter((trainer) => trainer.status === "Active")
                                            .map((trainer) => (
                                                <option key={trainer._id} value={trainer._id}>
                                                    {trainer.fullName}
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                {/* Calendar Content */}
                                {!selectedTrainer ? (
                                    <div className="rounded-xl border border-dashed border-[#363D47] py-10 text-center">
                                        <FiCalendar
                                            size={32}
                                            className="mx-auto text-[#F47738]"
                                        />

                                        <p className="mt-3 text-sm text-[#9CA3AF]">
                                            Select a trainer to view their weekly availability.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {/* Selected Trainer Information */}
                                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#363D47] bg-[#15191F] p-4 sm:flex-row sm:items-center">
                                            <div>
                                                <h3 className="font-semibold text-[#F4F5F7]">
                                                    {selectedTrainer.fullName}
                                                </h3>

                                                <p className="mt-1 text-sm text-[#9CA3AF]">
                                                    {selectedTrainer.specialization}
                                                </p>
                                            </div>

                                            <span
                                                className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                                                    selectedTrainer.availabilityStatus === "Available"
                                                        ? "bg-[#22C58B]/10 text-[#22C58B]"
                                                        : "bg-[#E6A23C]/10 text-[#E6A23C]"
                                                }`}
                                            >
                                                {selectedTrainer.availabilityStatus}
                                            </span>
                                        </div>

                                        {/* Working Hours */}
                                        <div className="flex items-center gap-3 rounded-xl border border-[#363D47] bg-[#15191F] p-4">
                                            <FiClock className="text-xl text-[#F47738]" />

                                            <div>
                                                <p className="text-xs text-[#9CA3AF]">
                                                    Working Hours
                                                </p>

                                                <p className="mt-1 text-sm font-semibold text-[#F4F5F7]">
                                                    {selectedTrainer.workingHours?.startTime || "Not set"}
                                                    {" - "}
                                                    {selectedTrainer.workingHours?.endTime || "Not set"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Weekly Availability */}
                                        <div>
                                            <h3 className="mb-4 font-semibold text-[#F4F5F7]">
                                                Weekly Schedule
                                            </h3>

                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                                {weekDays.map((day) => {
                                                    const isAvailable =
                                                        selectedTrainer.availabilityStatus === "Available" &&
                                                        selectedTrainer.availableDays?.includes(day);

                                                    return (
                                                        <div
                                                            key={day}
                                                            className={`rounded-xl border p-4 ${
                                                                isAvailable
                                                                    ? "border-[#22C58B]/30 bg-[#22C58B]/5"
                                                                    : "border-[#363D47] bg-[#15191F]"
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between">
                                                                <p className="font-medium text-[#F4F5F7]">
                                                                    {day}
                                                                </p>

                                                                {isAvailable ? (
                                                                    <FiCheckCircle className="text-[#22C58B]" />
                                                                ) : (
                                                                    <FiX className="text-[#9CA3AF]" />
                                                                )}
                                                            </div>

                                                            <p
                                                                className={`mt-3 text-sm font-semibold ${
                                                                    isAvailable
                                                                        ? "text-[#22C58B]"
                                                                        : "text-[#9CA3AF]"
                                                                }`}
                                                            >
                                                                {isAvailable ? "Available" : "Unavailable"}
                                                            </p>

                                                            {isAvailable && (
                                                                <p className="mt-2 text-xs text-[#9CA3AF]">
                                                                    {selectedTrainer.workingHours?.startTime}
                                                                    {" - "}
                                                                    {selectedTrainer.workingHours?.endTime}
                                                                </p>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </section>

                            {/* Class Schedule */}
                            <section className="space-y-5">
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                    <div>
                                        <h2 className="text-xl font-bold">
                                            Class Schedule
                                        </h2>
                                        <p className="mt-1 text-sm text-[#9CA3AF]">
                                            Create and manage gym classes.
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => {
                                            setEditingClassId(null);
                                            setFormData(initialFormData);
                                            setShowClassForm(true);
                                        }}
                                        className="flex items-center justify-center gap-2 rounded-xl bg-[#F47738] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#e76529]"
                                    >
                                        <FiPlus size={18} />
                                        Add New Class
                                    </button>
                                </div>

                                {/* Search and Filters */}
                                <div className="flex flex-col gap-3 rounded-2xl border border-[#363D47] bg-[#252B33] p-4 sm:flex-row">
                                    <div className="relative flex-1">
                                        <FiSearch
                                            size={18}
                                            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
                                        />
                                        <input
                                            type="text"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Search classes..."
                                            className="w-full rounded-xl border border-[#363D47] bg-[#15191F] py-3 pl-11 pr-4 text-sm text-white outline-none focus:border-[#F47738]"
                                        />
                                    </div>

                                    <select
                                        value={selectedCategory}
                                        onChange={(e) => setSelectedCategory(e.target.value)}
                                        className="rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
                                    >
                                        {categories.map((category) => (
                                            <option key={category} value={category}>
                                                {category}
                                            </option>
                                        ))}
                                    </select>

                                    <button
                                        onClick={fetchDashboardData}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-[#363D47] px-4 py-3 text-sm text-[#9CA3AF] transition hover:bg-[#363D47] hover:text-white"
                                    >
                                        <FiRefreshCw size={16} />
                                        Refresh
                                    </button>
                                </div>

                                {/* Class Cards */}
                                {loading ? (
                                    <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-10 text-center">
                                        <FiRefreshCw
                                            className="mx-auto animate-spin text-[#F47738]"
                                            size={28}
                                        />
                                        <p className="mt-3 text-sm text-[#9CA3AF]">
                                            Loading classes...
                                        </p>
                                    </div>
                                ) : filteredClasses.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-[#363D47] bg-[#252B33]/50 p-10 text-center">
                                        <FiCalendar size={35} className="mx-auto text-[#F47738]" />
                                        <h3 className="mt-4 font-semibold">
                                            No Classes Found
                                        </h3>
                                        <p className="mt-2 text-sm text-[#9CA3AF]">
                                            Add a new class or change your search.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                                        {filteredClasses.map((gymClass) => {
                                            const trainerName =
                                                typeof gymClass.trainer === "string"
                                                    ? "Trainer"
                                                    : gymClass.trainer?.fullName || "Trainer";

                                            const booked = gymClass.bookedCount || 0;
                                            const remainingSeats = Math.max(
                                                0,
                                                gymClass.capacity - booked
                                            );

                                            return (
                                                <div
                                                    key={gymClass._id}
                                                    className="overflow-hidden rounded-2xl border border-[#363D47] bg-[#252B33] transition hover:border-[#F47738]/50"
                                                >
                                                    <div className="flex items-start justify-between border-b border-[#363D47] p-5">
                                                        <div>
                                                            <span className="rounded-lg bg-[#F47738]/10 px-3 py-1 text-xs font-semibold text-[#F47738]">
                                                                {gymClass.category}
                                                            </span>
                                                            <h3 className="mt-4 text-lg font-bold">
                                                                {gymClass.name}
                                                            </h3>
                                                            <p className="mt-1 text-sm text-[#9CA3AF]">
                                                                {trainerName}
                                                            </p>
                                                        </div>

                                                        <span
                                                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                                                                gymClass.status === "Scheduled"
                                                                    ? "bg-[#22C58B]/10 text-[#22C58B]"
                                                                    : gymClass.status === "Completed"
                                                                        ? "bg-blue-500/10 text-blue-400"
                                                                        : "bg-red-500/10 text-red-400"
                                                            }`}
                                                        >
                                                            {gymClass.status}
                                                        </span>
                                                    </div>

                                                    <div className="space-y-4 p-5">
                                                        <p className="line-clamp-2 min-h-10 text-sm text-[#9CA3AF]">
                                                            {gymClass.description || "No description available."}
                                                        </p>

                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="flex items-center gap-2 text-sm">
                                                                <FiCalendar className="shrink-0 text-[#F47738]" />
                                                                <span>
                                                                    {new Date(gymClass.date).toLocaleDateString(
                                                                        "en-US",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                            timeZone: "UTC",
                                                                        }
                                                                    )}
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center gap-2 text-sm">
                                                                <FiClock className="shrink-0 text-[#F47738]" />
                                                                <span>{gymClass.startTime}</span>
                                                            </div>

                                                            <div className="flex items-center gap-2 text-sm">
                                                                <FiActivity className="shrink-0 text-[#F47738]" />
                                                                <span>{gymClass.duration} minutes</span>
                                                            </div>

                                                            <div className="flex items-center gap-2 text-sm">
                                                                <FiUsers className="shrink-0 text-[#F47738]" />
                                                                <span>{booked}/{gymClass.capacity} booked</span>
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <div className="mb-2 flex justify-between text-xs">
                                                                <span className="text-[#9CA3AF]">
                                                                    Seat Availability
                                                                </span>
                                                                <span className={remainingSeats > 0 ? "text-[#22C58B]" : "text-red-400"}>
                                                                    {remainingSeats} seats left
                                                                </span>
                                                            </div>

                                                            <div className="h-2 overflow-hidden rounded-full bg-[#15191F]">
                                                                <div
                                                                    className="h-full rounded-full bg-[#F47738]"
                                                                    style={{
                                                                        width: `${Math.min(
                                                                            100,
                                                                            (booked / Math.max(1, gymClass.capacity)) * 100
                                                                        )}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-wrap gap-2 border-t border-[#363D47] p-5">
                                                        <button
                                                            onClick={() => handleEditClass(gymClass)}
                                                            className="flex items-center gap-2 rounded-xl border border-[#F47738]/30 px-4 py-2.5 text-sm font-semibold text-[#F47738] hover:bg-[#F47738]/10"
                                                        >
                                                            <FiActivity size={16} />
                                                            Edit
                                                        </button>

                                                        <button
                                                            onClick={() => handleDeleteClass(gymClass._id)}
                                                            className="flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-400 hover:bg-red-500/10"
                                                        >
                                                            <FiX size={16} />
                                                            Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* Add / Edit Class Modal */}
                                {showClassForm && (
                                    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
                                        <div className="my-8 w-full max-w-2xl rounded-2xl border border-[#363D47] bg-[#252B33] p-6 shadow-2xl">
                                            <div className="mb-6 flex items-center justify-between">
                                                <div>
                                                    <h2 className="text-xl font-bold">
                                                        {editingClassId ? "Edit Gym Class" : "Create New Class"}
                                                    </h2>
                                                    <p className="mt-1 text-sm text-[#9CA3AF]">
                                                        Enter the class details below.
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setShowClassForm(false);
                                                        setEditingClassId(null);
                                                        setFormData(initialFormData);
                                                    }}
                                                    className="rounded-lg p-2 text-[#9CA3AF] hover:bg-[#363D47] hover:text-white"
                                                >
                                                    <FiX size={20} />
                                                </button>
                                            </div>

                                            <form onSubmit={handleSaveClass} className="space-y-5">
                                                <div>
                                                    <label className="mb-2 block text-sm font-medium">
                                                        Class Name
                                                    </label>
                                                    <input
                                                        type="text"
                                                        required
                                                        value={formData.name}
                                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                        placeholder="e.g. Morning Yoga"
                                                        className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-2 block text-sm font-medium">
                                                        Description
                                                    </label>
                                                    <textarea
                                                        required
                                                        rows={3}
                                                        value={formData.description}
                                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                                        placeholder="Describe the class..."
                                                        className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                    />
                                                </div>

                                                <div className="grid gap-5 sm:grid-cols-2">
                                                    <div>
                                                        <label className="mb-2 block text-sm font-medium">
                                                            Trainer
                                                        </label>
                                                        <select
                                                            required
                                                            value={formData.trainer}
                                                            onChange={(e) => setFormData({ ...formData, trainer: e.target.value })}
                                                            className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                        >
                                                            <option value="">Select Trainer</option>
                                                            {trainers
                                                                .filter((trainer) => trainer.status === "Active")
                                                                .map((trainer) => (
                                                                    <option key={trainer._id} value={trainer._id}>
                                                                        {trainer.fullName}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-sm font-medium">
                                                            Category
                                                        </label>
                                                        <input
                                                            type="text"
                                                            required
                                                            value={formData.category}
                                                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                                            placeholder="e.g. Yoga, Cardio"
                                                            className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-sm font-medium">
                                                            Class Date
                                                        </label>
                                                        <input
                                                            type="date"
                                                            required
                                                            value={formData.date}
                                                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                                            className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-sm font-medium">
                                                            Start Time
                                                        </label>
                                                        <input
                                                            type="time"
                                                            required
                                                            value={formData.startTime}
                                                            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                                                            className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-sm font-medium">
                                                            Duration (minutes)
                                                        </label>
                                                        <input
                                                            type="number"
                                                            required
                                                            min="15"
                                                            value={formData.duration}
                                                            onChange={(e) => setFormData({ ...formData, duration: Number(e.target.value) })}
                                                            className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-sm font-medium">
                                                            Capacity
                                                        </label>
                                                        <input
                                                            type="number"
                                                            required
                                                            min="1"
                                                            value={formData.capacity}
                                                            onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                                                            className="w-full rounded-xl border border-[#363D47] bg-[#15191F] px-4 py-3 text-white outline-none focus:border-[#F47738]"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex flex-col-reverse gap-3 border-t border-[#363D47] pt-5 sm:flex-row sm:justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setShowClassForm(false);
                                                            setEditingClassId(null);
                                                            setFormData(initialFormData);
                                                        }}
                                                        className="rounded-xl border border-[#363D47] px-5 py-3 text-sm font-semibold text-[#9CA3AF] hover:bg-[#363D47]"
                                                    >
                                                        Cancel
                                                    </button>

                                                    <button
                                                        type="submit"
                                                        disabled={saving}
                                                        className="rounded-xl bg-[#F47738] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e5672c] disabled:cursor-not-allowed disabled:opacity-60"
                                                    >
                                                        {saving
                                                            ? "Saving..."
                                                            : editingClassId
                                                                ? "Update Class"
                                                                : "Create Class"}
                                                    </button>
                                                </div>
                                            </form>
                                        </div>
                                    </div>
                                )}
                            </section>

                            {/* All Bookings */}
                            <section className="space-y-5">
                                <div>
                                    <h2 className="text-xl font-bold">
                                        All Member Bookings
                                    </h2>
                                    <p className="mt-1 text-sm text-[#9CA3AF]">
                                        View and manage all member class reservations.
                                    </p>
                                </div>

                                {loading ? (
                                    <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-8 text-center text-sm text-[#9CA3AF]">
                                        Loading bookings...
                                    </div>
                                ) : bookings.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-[#363D47] bg-[#252B33]/50 p-10 text-center">
                                        <FiCalendar size={32} className="mx-auto text-[#F47738]" />
                                        <h3 className="mt-4 font-semibold">
                                            No Bookings Yet
                                        </h3>
                                        <p className="mt-2 text-sm text-[#9CA3AF]">
                                            Member class reservations will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {bookings.map((booking) => {
                                            const classDetails =
                                                typeof booking.gymClass === "string"
                                                    ? null
                                                    : booking.gymClass;

                                            const memberDetails =
                                                typeof booking.member === "string"
                                                    ? null
                                                    : booking.member;

                                            const trainerName =
                                                classDetails &&
                                                typeof classDetails.trainer !== "string"
                                                    ? classDetails.trainer?.fullName
                                                    : "Trainer";

                                            return (
                                                <div
                                                    key={booking._id}
                                                    className="flex flex-col justify-between gap-5 rounded-2xl border border-[#363D47] bg-[#252B33] p-5 lg:flex-row lg:items-center"
                                                >
                                                    <div className="space-y-3">
                                                        <div className="flex flex-wrap items-center gap-3">
                                                            <h3 className="text-lg font-bold">
                                                                {classDetails?.name || "Gym Class"}
                                                            </h3>

                                                            <span
                                                                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                                                                    booking.status === "Booked"
                                                                        ? "bg-[#22C58B]/10 text-[#22C58B]"
                                                                        : "bg-red-500/10 text-red-400"
                                                                }`}
                                                            >
                                                                {booking.status}
                                                            </span>
                                                        </div>

                                                        <p className="text-sm text-[#9CA3AF]">
                                                            Member: {memberDetails?.name || "Member"}
                                                        </p>

                                                        {memberDetails?.email && (
                                                            <p className="text-sm text-[#9CA3AF]">
                                                                Email: {memberDetails.email}
                                                            </p>
                                                        )}

                                                        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#9CA3AF]">
                                                            <span className="flex items-center gap-2">
                                                                <FiCalendar className="text-[#F47738]" />
                                                                {classDetails?.date
                                                                    ? new Date(classDetails.date).toLocaleDateString(
                                                                        "en-US",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                            timeZone: "UTC",
                                                                        }
                                                                    )
                                                                    : "Date unavailable"}
                                                            </span>

                                                            <span className="flex items-center gap-2">
                                                                <FiClock className="text-[#F47738]" />
                                                                {classDetails?.startTime || "Time unavailable"}
                                                            </span>

                                                            <span className="flex items-center gap-2">
                                                                <FiUsers className="text-[#F47738]" />
                                                                {trainerName || "Trainer"}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {booking.status === "Booked" && (
                                                        <button
                                                            onClick={() => handleCancelBooking(booking._id)}
                                                            className="flex items-center justify-center gap-2 rounded-xl border border-red-500/30 px-5 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
                                                        >
                                                            <FiX size={17} />
                                                            Cancel Booking
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
