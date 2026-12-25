
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiArrowLeft,
  FiUser,
  FiMail,
  FiPhone,
  FiAward,
  FiCalendar,
  FiClock,
  FiDollarSign,
  FiActivity,
  FiRefreshCw,
} from "react-icons/fi";

import { getTrainerById, Trainer } from "@/lib/trainerApi";

// Main trainer profile content
function TrainerProfileContent() {
  const params = useParams();
  const router = useRouter();

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch trainer details using dynamic route ID
  useEffect(() => {
  let isMounted = true;

  const fetchTrainer = async () => {
    try {
      setError("");

      const trainerId = params.id as string;

      if (!trainerId) {
        if (isMounted) {
          setError("Trainer ID is missing.");
          setLoading(false);
        }
        return;
      }

      const result = await getTrainerById(trainerId);

      const trainerData = result.data || result.trainer || result;

      if (isMounted) {
        setTrainer(trainerData);
      }
    } catch (err) {
      console.error("Trainer profile error:", err);

      if (isMounted) {
        setError("Unable to load trainer profile.");
      }
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  };

  fetchTrainer();

  return () => {
    isMounted = false;
  };
}, [params.id]);

  // Loading state
  if (loading) {
    return (
      <main className="min-h-screen bg-[#15191F] flex items-center justify-center text-[#F4F5F7]">
        <FiRefreshCw className="animate-spin text-[#F47738] text-3xl" />
        <span className="ml-3">Loading trainer profile...</span>
      </main>
    );
  }

  // Error state
  if (error || !trainer) {
    return (
      <main className="min-h-screen bg-[#15191F] flex flex-col items-center justify-center text-[#F4F5F7] px-5">
        <p className="text-red-400 mb-4">
          {error || "Trainer not found."}
        </p>

        <Link
          href="admin/trainers"
          className="bg-[#F47738] text-white px-5 py-3 rounded-xl"
        >
          Back to Trainers
        </Link>
      </main>
    );
  }

  // Trainer professional information cards
  const infoCards = [
    {
      label: "Specialization",
      value: trainer.specialization,
      icon: <FiAward />,
    },
    {
      label: "Experience",
      value: `${trainer.experience} Years`,
      icon: <FiActivity />,
    },
    {
      label: "Monthly Salary",
      value: `Rs. ${trainer.salary.toLocaleString()}`,
      icon: <FiDollarSign />,
    },
    {
      label: "Joining Date",
      value: new Date(trainer.joiningDate).toLocaleDateString(),
      icon: <FiCalendar />,
    },
  ];

  return (
    <main className="min-h-screen bg-[#15191F] text-[#F4F5F7] p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">

        {/* Back navigation */}
        <Link
          href="admin/trainers"
          className="inline-flex items-center gap-2 text-[#9CA3AF] hover:text-[#F47738] mb-8 transition"
        >
          <FiArrowLeft />
          Back to Trainers
        </Link>

        {/* Profile header */}
        <section className="bg-[#252B33] border border-[#363D47] rounded-2xl p-6 sm:p-8 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">

            <div className="w-20 h-20 rounded-2xl bg-[#F47738]/15 text-[#F47738] flex items-center justify-center text-4xl">
              <FiUser />
            </div>

            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold">
                {trainer.fullName}
              </h1>

              <p className="text-[#9CA3AF] mt-1">
                {trainer.specialization}
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    trainer.status === "Active"
                      ? "bg-[#22C58B]/15 text-[#22C58B]"
                      : "bg-red-500/15 text-red-400"
                  }`}
                >
                  {trainer.status}
                </span>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    trainer.availabilityStatus === "Available"
                      ? "bg-[#22C58B]/15 text-[#22C58B]"
                      : "bg-[#E6A23C]/15 text-[#E6A23C]"
                  }`}
                >
                  {trainer.availabilityStatus || "Not Set"}
                </span>
              </div>
            </div>

            <button
              onClick={() => router.push("admin/trainers")}
              className="bg-[#F47738] hover:bg-[#e56629] text-white px-5 py-3 rounded-xl font-semibold transition"
            >
              Back to List
            </button>

          </div>
        </section>

        {/* Personal information */}
        <section className="mb-6">
          <h2 className="text-xl font-bold mb-4">
            Trainer Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                label: "Email Address",
                value: trainer.email,
                icon: <FiMail />,
              },
              {
                label: "Phone Number",
                value: trainer.phone,
                icon: <FiPhone />,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-[#252B33] border border-[#363D47] rounded-xl p-5 flex items-center gap-4"
              >
                <div className="text-[#F47738] text-xl">
                  {item.icon}
                </div>

                <div className="min-w-0">
                  <p className="text-[#9CA3AF] text-sm">
                    {item.label}
                  </p>

                  <p className="font-medium break-all">
                    {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Professional details */}
        <section className="mb-6">
          <h2 className="text-xl font-bold mb-4">
            Professional Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {infoCards.map((item) => (
              <div
                key={item.label}
                className="bg-[#252B33] border border-[#363D47] rounded-xl p-5"
              >
                <div className="text-[#F47738] text-xl mb-3">
                  {item.icon}
                </div>

                <p className="text-[#9CA3AF] text-sm">
                  {item.label}
                </p>

                <p className="font-semibold mt-1 wrap-break-word">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Trainer availability */}
        <section className="bg-[#252B33] border border-[#363D47] rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <FiClock className="text-[#F47738] text-xl" />

            <h2 className="text-xl font-bold">
              Trainer Availability
            </h2>
          </div>

          <p className="text-[#9CA3AF] text-sm mb-3">
            Available Working Days
          </p>

          <div className="flex flex-wrap gap-2 mb-6">
            {trainer.availableDays?.length ? (
              trainer.availableDays.map((day) => (
                <span
                  key={day}
                  className="bg-[#F47738]/15 text-[#F47738] px-4 py-2 rounded-lg text-sm"
                >
                  {day}
                </span>
              ))
            ) : (
              <p className="text-[#9CA3AF]">
                No working days added.
              </p>
            )}
          </div>

          <div className="border-t border-[#363D47] pt-5">
            <p className="text-[#9CA3AF] text-sm mb-2">
              Working Hours
            </p>

            <p className="font-semibold">
              {trainer.workingHours?.startTime || "09:00"}
              {" - "}
              {trainer.workingHours?.endTime || "17:00"}
            </p>
          </div>
        </section>

      </div>
    </main>
  );
}

// Suspense wrapper for Next.js dynamic route hooks
export default function TrainerProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#15191F] flex items-center justify-center text-[#F4F5F7]">
          <FiRefreshCw className="animate-spin text-[#F47738] text-3xl" />
          <span className="ml-3">
            Loading trainer profile...
          </span>
        </main>
      }
    >
      <TrainerProfileContent />
    </Suspense>
  );
}
