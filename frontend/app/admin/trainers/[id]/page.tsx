
"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import {
    FiArrowLeft,
    FiUser,
    FiMail,
    FiPhone,
    FiAward,
    FiCalendar,
    FiClock,
    FiDollarSign,
    FiShield,
    FiCheckCircle,
    FiXCircle,
    FiActivity,
    FiLoader,
} from "react-icons/fi";

import { getTrainerById, Trainer } from "@/lib/trainerApi";

type TrainerWithVerification = Trainer & {
    isVerified?: boolean;
};

type InfoCardProps = {
    icon: React.ReactNode;
    label: string;
    value: string | number;
};

function InfoCard({ icon, label, value }: InfoCardProps) {
    return (
        <div className="rounded-xl border border-[#363D47] bg-[#252B33] p-5">
            <div className="flex items-center gap-3 mb-3">
                <span className="text-[#F47738]">{icon}</span>
                <p className="text-sm text-gray-400">{label}</p>
            </div>

            <p className="text-white font-semibold wrap-break-words">
                {value || "Not provided"}
            </p>
        </div>
    );
}

function TrainerProfileContent() {
    const params = useParams();
    const router = useRouter();

    const id = params.id as string;

    const [trainer, setTrainer] =
        useState<TrainerWithVerification | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const fetchTrainer = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getTrainerById(id);

                const trainerData =
                    response?.data?.data ??
                    response?.data ??
                    response?.trainer ??
                    response;

                if (isMounted) {
                    setTrainer(trainerData);
                }
            } catch (err: unknown) {
                if (isMounted) {
                    if (axios.isAxiosError(err)) {
                        setError(
                            err.response?.data?.message ||
                            "Unable to load trainer profile."
                        );
                    } else {
                        setError("Unable to load trainer profile.");
                    }
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        if (id) {
            void fetchTrainer();
        }

        return () => {
            isMounted = false;
        };
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#15191F] flex items-center justify-center text-white">
                <div className="flex flex-col items-center gap-3">
                    <FiLoader
                        className="animate-spin text-[#F47738]"
                        size={32}
                    />
                    <p className="text-gray-400">
                        Loading trainer profile...
                    </p>
                </div>
            </div>
        );
    }

    if (error || !trainer) {
        return (
            <div className="min-h-screen bg-[#15191F] flex items-center justify-center px-4">
                <div className="text-center max-w-md">
                    <FiXCircle
                        className="text-red-400 mx-auto mb-4"
                        size={42}
                    />

                    <h2 className="text-xl font-bold text-white mb-2">
                        Trainer Not Found
                    </h2>

                    <p className="text-gray-400 mb-6">
                        {error ||
                            "The requested trainer could not be found."}
                    </p>

                    <Link
                        href="/admin/trainers"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#F47738] px-5 py-3 font-semibold text-white hover:bg-[#e5682d] transition"
                    >
                        <FiArrowLeft />
                        Back to Trainers
                    </Link>
                </div>
            </div>
        );
    }

    const isVerified = trainer.isVerified === true;
    const isActive = trainer.status === "Active";

    return (
        <div className="min-h-screen bg-[#15191F] text-[#F4F5F7]">
            <main className="min-h-screen p-4 sm:p-6 lg:p-8">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                        <Link
                            href="/admin/trainers"
                            className="inline-flex items-center gap-2 text-gray-400 hover:text-[#F47738] transition mb-4"
                        >
                            <FiArrowLeft />
                            Back to Trainers
                        </Link>

                        <h1 className="text-2xl sm:text-3xl font-bold">
                            Trainer Profile
                        </h1>

                        <p className="text-gray-400 mt-1">
                            View trainer information and verification status.
                        </p>
                    </div>

                    <Link
                        href="/admin/trainers"
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#363D47] bg-[#252B33] px-4 py-3 text-sm font-medium hover:border-[#F47738] transition"
                    >
                        <FiArrowLeft />
                        All Trainers
                    </Link>
                </div>

                {/* Profile Overview */}
                <section className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-7 mb-6">
                    <div className="flex flex-col md:flex-row md:items-center gap-6">
                        <div className="w-20 h-20 rounded-2xl bg-[#F47738]/15 flex items-center justify-center">
                            <FiUser
                                className="text-[#F47738]"
                                size={38}
                            />
                        </div>

                        <div className="flex-1">
                            <h2 className="text-2xl font-bold">
                                {trainer.fullName}
                            </h2>

                            <p className="text-gray-400 mt-1">
                                {trainer.specialization || "Trainer"}
                            </p>

                            <div className="flex flex-wrap gap-2 mt-4">
                                <span
                                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                        isActive
                                            ? "bg-[#22C58B]/15 text-[#22C58B]"
                                            : "bg-red-500/15 text-red-400"
                                    }`}
                                >
                                    {trainer.status}
                                </span>

                                <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                                        isVerified
                                            ? "bg-[#22C58B]/15 text-[#22C58B]"
                                            : "bg-[#E6A23C]/15 text-[#E6A23C]"
                                    }`}
                                >
                                    {isVerified ? (
                                        <FiCheckCircle />
                                    ) : (
                                        <FiShield />
                                    )}

                                    {isVerified
                                        ? "Admin Verified"
                                        : "Pending Admin Verification"}
                                </span>

                                <span
                                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                        trainer.availabilityStatus === "Available"
                                            ? "bg-blue-500/15 text-blue-400"
                                            : "bg-gray-500/15 text-gray-400"
                                    }`}
                                >
                                    {trainer.availabilityStatus ||
                                        "Unavailable"}
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Verification Information */}
                <section className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6 mb-6">
                    <div className="flex items-start gap-4">
                        <div
                            className={`rounded-xl p-3 ${
                                isVerified
                                    ? "bg-[#22C58B]/15 text-[#22C58B]"
                                    : "bg-[#E6A23C]/15 text-[#E6A23C]"
                            }`}
                        >
                            {isVerified ? (
                                <FiCheckCircle size={24} />
                            ) : (
                                <FiShield size={24} />
                            )}
                        </div>

                        <div>
                            <h3 className="font-semibold text-white">
                                Admin Verification
                            </h3>

                            <p className="text-sm text-gray-400 mt-1">
                                {isVerified
                                    ? "This trainer has been approved by the administrator."
                                    : "This trainer has not yet received administrator approval."}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Trainer Information */}
                <section className="mb-8">
                    <h3 className="text-lg font-bold mb-4">
                        Personal Information
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        <InfoCard
                            icon={<FiMail size={19} />}
                            label="Email Address"
                            value={trainer.email}
                        />

                        <InfoCard
                            icon={<FiPhone size={19} />}
                            label="Phone Number"
                            value={trainer.phone}
                        />

                        <InfoCard
                            icon={<FiAward size={19} />}
                            label="Specialization"
                            value={trainer.specialization}
                        />

                        <InfoCard
                            icon={<FiActivity size={19} />}
                            label="Experience"
                            value={`${trainer.experience || 0} years`}
                        />

                        <InfoCard
                            icon={<FiCalendar size={19} />}
                            label="Joining Date"
                            value={
                                trainer.joiningDate
                                    ? new Date(
                                          trainer.joiningDate
                                      ).toLocaleDateString()
                                    : "Not provided"
                            }
                        />

                        <InfoCard
                            icon={<FiDollarSign size={19} />}
                            label="Salary"
                            value={
                                trainer.salary !== undefined
                                    ? `Rs. ${trainer.salary.toLocaleString()}`
                                    : "Not provided"
                            }
                        />
                    </div>
                </section>

                {/* Availability */}
                <section className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6">
                    <h3 className="text-lg font-bold mb-5">
                        Schedule & Availability
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <FiCalendar className="text-[#F47738]" />
                                <h4 className="font-semibold">
                                    Available Days
                                </h4>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {trainer.availableDays?.length ? (
                                    trainer.availableDays.map((day) => (
                                        <span
                                            key={day}
                                            className="rounded-lg border border-[#363D47] bg-[#15191F] px-3 py-2 text-sm text-gray-300"
                                        >
                                            {day}
                                        </span>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-400">
                                        No days specified.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <FiClock className="text-[#F47738]" />
                                <h4 className="font-semibold">
                                    Working Hours
                                </h4>
                            </div>

                            <p className="text-gray-300">
                                {trainer.workingHours?.startTime || "--:--"}
                                {" - "}
                                {trainer.workingHours?.endTime || "--:--"}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Back Button */}
                <div className="mt-6 flex justify-end">
                    <button
                        type="button"
                        onClick={() => router.push("/admin/trainers")}
                        className="rounded-lg bg-[#F47738] px-5 py-3 font-semibold text-white hover:bg-[#e5682d] transition"
                    >
                        Back to Trainers
                    </button>
                </div>
            </main>
        </div>
    );
}

export default function TrainerProfilePage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-[#15191F] flex items-center justify-center text-gray-400">
                    Loading...
                </div>
            }
        >
            <TrainerProfileContent />
        </Suspense>
    );
}
