
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FiCalendar,
  FiClock,
  FiUsers,
  FiCheckCircle,
  FiXCircle,
  FiRefreshCw,
  FiActivity,
  FiCreditCard,
  FiAlertCircle,
} from "react-icons/fi";

import Sidebar from "@/components/layout/Sidebar";
import api from "@/lib/api";

import {
  GymClass,
  Booking,
  getGymClasses,
  getMyBookings,
  createBooking,
  cancelMyBooking,
} from "@/lib/bookingApi";

import {
  Membership,
  getMemberMemberships,
} from "@/lib/membershipApi";

interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member" | "trainer";
}

interface CurrentUserResponse {
  success?: boolean;
  user?: CurrentUser & { _id?: string };
  data?: {
    user?: CurrentUser & { _id?: string };
  };
}

export default function MemberBookingPage() {
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [myMemberships, setMyMemberships] = useState<Membership[]>([]);
  const [user, setUser] = useState<CurrentUser | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [membershipError, setMembershipError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionId, setActionId] = useState("");

  // Convert class date into a consistent date key.
  const getDateKey = (date: string) => {
    return new Date(date).toISOString().slice(0, 10);
  };

  // Check whether a class is still in the future.
  const isClassUpcoming = (gymClass: GymClass) => {
    const dateKey = getDateKey(gymClass.date);

    const classDateTime = new Date(
      `${dateKey}T${gymClass.startTime}:00Z`
    );

    return classDateTime > new Date();
  };

  // Format membership dates.
  const formatDate = (date: string) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Get trainer name from populated trainer data.
  const getTrainerName = (gymClass: GymClass) => {
    if (typeof gymClass.trainer === "string") {
      return "Trainer";
    }

    return gymClass.trainer?.fullName || "Trainer";
  };

  // Get class details from a booking.
  const getBookingClass = (booking: Booking) => {
    if (typeof booking.gymClass === "string") {
      return null;
    }

    return booking.gymClass;
  };

  // Fetch member dashboard data.
  const fetchMemberData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setMembershipError("");

      // Get logged-in user.
      const userResponse =
        await api.get<CurrentUserResponse>("/auth/me");

      const payload = userResponse.data as CurrentUserResponse & {
        _id?: string;
        name?: string;
        email?: string;
        role?: string;
        fullName?: string;
      };

      const rawUser =
        payload.user ||
        payload.data?.user ||
        payload;

      const memberId =
  rawUser._id ||
  ("id" in rawUser ? rawUser.id : undefined);

      const currentUser = {
        id: memberId || "",
        name:
  rawUser.name ||
  ("fullName" in rawUser ? rawUser.fullName : undefined) ||
  rawUser.email ||
  "Member",
        email: rawUser.email || "",
        role: (rawUser.role || "").toLowerCase() as
          "admin" | "member" | "trainer",
      };

      if (currentUser.role !== "member" || !currentUser.id) {
        setUser(null);
        setError("This portal is available to members only.");
        return;
      }

      setUser(currentUser);

      // Load classes and bookings.
      const [classResponse, bookingResponse] = await Promise.all([
        getGymClasses(),
        getMyBookings(),
      ]);

      setClasses(classResponse.data || []);
      setMyBookings(bookingResponse.data || []);

      // Load membership separately so a membership API issue
      // does not prevent class bookings from loading.
      try {
        const membershipResponse =
          await getMemberMemberships(currentUser.id);

        setMyMemberships(
          membershipResponse.memberships || []
        );
      } catch {
        setMyMemberships([]);
        setMembershipError(
          "Unable to load membership details. Please refresh."
        );
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load member dashboard.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void fetchMemberData();
  }, 0);

  return () => window.clearTimeout(timer);
}, [fetchMemberData]);

  // Check if member has already booked a class.
  const isAlreadyBooked = (classId: string) => {
    return myBookings.some((booking) => {
      const bookingClassId =
        typeof booking.gymClass === "string"
          ? booking.gymClass
          : booking.gymClass?._id;

      return (
        bookingClassId === classId &&
        booking.status === "Booked"
      );
    });
  };

  // Book a class.
  const handleBookClass = async (classId: string) => {
    try {
      setActionId(classId);
      setError("");
      setSuccess("");

      await createBooking({ classId });

      setSuccess("Class booked successfully!");
      await fetchMemberData();
    } catch (err: unknown) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err
          ? (
              err as {
                response?: { data?: { message?: string } };
              }
            ).response?.data?.message
          : undefined;

      setError(message || "Unable to book this class.");
    } finally {
      setActionId("");
    }
  };

  // Cancel member's own booking.
  const handleCancelBooking = async (bookingId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    try {
      setActionId(bookingId);
      setError("");
      setSuccess("");

      await cancelMyBooking(bookingId);

      setSuccess("Booking cancelled successfully!");
      await fetchMemberData();
    } catch (err: unknown) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err
          ? (
              err as {
                response?: { data?: { message?: string } };
              }
            ).response?.data?.message
          : undefined;

      setError(message || "Unable to cancel booking.");
    } finally {
      setActionId("");
    }
  };

  const upcomingClasses = classes.filter(
    (gymClass) =>
      gymClass.status === "Scheduled" &&
      isClassUpcoming(gymClass)
  );

  const bookedCount = myBookings.filter(
    (booking) => booking.status === "Booked"
  ).length;

  // Prefer active membership, otherwise show latest membership.
  const currentMembership =
    myMemberships.find(
      (membership) => membership.status === "Active"
    ) || myMemberships[0];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#15191F] flex items-center justify-center">
        <div className="text-center">
          <FiRefreshCw className="animate-spin text-3xl text-[#F47738] mx-auto mb-3" />
          <p className="text-[#9CA3AF]">
            Loading member portal...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#15191F] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#252B33] border border-[#363D47] rounded-2xl p-8 text-center">
          <FiXCircle className="text-4xl text-red-400 mx-auto mb-4" />

          <h2 className="text-xl font-bold text-[#F4F5F7] mb-2">
            Access Restricted
          </h2>

          <p className="text-[#9CA3AF] mb-6">
            {error || "Please log in with a member account."}
          </p>

          <button
            onClick={() => router.push("/login")}
            className="bg-[#F47738] hover:bg-[#e5672b] text-white px-6 py-3 rounded-xl font-semibold"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#15191F] text-[#F4F5F7] flex">
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <main className="flex-1 min-w-0 p-5 md:p-8 lg:p-10 lg:ml-64">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-[#F47738] text-sm font-semibold mb-2">
              MEMBER PORTAL
            </p>

            <h1 className="text-3xl font-bold">
              Class Bookings
            </h1>

            <p className="text-[#9CA3AF] mt-2">
              Welcome, {user.name}. Find and book your next class.
            </p>
          </div>

          <button
            onClick={fetchMemberData}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#363D47] bg-[#252B33] hover:bg-[#303741] transition"
          >
            <FiRefreshCw />
            Refresh
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 flex items-center gap-3">
            <FiXCircle />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-xl border border-green-500/30 bg-green-500/10 text-green-400 flex items-center gap-3">
            <FiCheckCircle />
            {success}
          </div>
        )}

        {/* My Membership */}
        <section id="membership" className="mb-10">
          <div className="mb-5">
            <h2 className="text-2xl font-bold">
              My Membership
            </h2>

            <p className="text-[#9CA3AF] text-sm mt-1">
              View your current gym membership details.
            </p>
          </div>

          {membershipError && (
            <div className="mb-4 p-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 text-yellow-400 flex items-center gap-3">
              <FiAlertCircle />
              {membershipError}
            </div>
          )}

          {!currentMembership ? (
            <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-8 text-center">
              <FiCreditCard className="text-4xl text-[#F47738] mx-auto mb-3" />

              <h3 className="text-lg font-bold mb-2">
                No Membership Found
              </h3>

              <p className="text-[#9CA3AF] text-sm">
                You currently do not have a membership plan.
                Please contact the gym administrator for assistance.
              </p>
            </div>
          ) : (
            <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#F47738]/10 flex items-center justify-center">
                    <FiCreditCard className="text-2xl text-[#F47738]" />
                  </div>

                  <div>
                    <p className="text-sm text-[#9CA3AF]">
                      Current Membership Plan
                    </p>

                    <h3 className="text-2xl font-bold mt-1">
                      {currentMembership.plan?.name || "Gym Membership"}
                    </h3>
                  </div>
                </div>

                <span
                  className={`px-4 py-2 rounded-full text-sm font-semibold w-fit ${
                    currentMembership.status === "Active"
                      ? "bg-green-500/10 text-green-400"
                      : currentMembership.status === "Expired"
                      ? "bg-yellow-500/10 text-yellow-400"
                      : "bg-red-500/10 text-red-400"
                  }`}
                >
                  {currentMembership.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-[#15191F] rounded-xl p-4">
                  <p className="text-sm text-[#9CA3AF] mb-2">
                    Plan Price
                  </p>

                  <p className="text-xl font-bold">
                    {currentMembership.plan?.price !== undefined
                      ? `PKR ${currentMembership.plan.price.toLocaleString()}`
                      : "Not available"}
                  </p>
                </div>

                <div className="bg-[#15191F] rounded-xl p-4">
                  <p className="text-sm text-[#9CA3AF] mb-2">
                    Duration
                  </p>

                  <p className="text-xl font-bold">
                    {currentMembership.plan?.durationDays
                      ? `${currentMembership.plan.durationDays} Days`
                      : "Not available"}
                  </p>
                </div>

                <div className="bg-[#15191F] rounded-xl p-4">
                  <p className="text-sm text-[#9CA3AF] mb-2">
                    Start Date
                  </p>

                  <p className="text-base font-bold">
                    {formatDate(currentMembership.startDate)}
                  </p>
                </div>

                <div className="bg-[#15191F] rounded-xl p-4">
                  <p className="text-sm text-[#9CA3AF] mb-2">
                    Expiry Date
                  </p>

                  <p className="text-base font-bold">
                    {formatDate(currentMembership.endDate)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
          <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5">
            <FiCalendar className="text-[#F47738] text-2xl mb-4" />

            <p className="text-[#9CA3AF] text-sm">
              Upcoming Classes
            </p>

            <h2 className="text-3xl font-bold mt-1">
              {upcomingClasses.length}
            </h2>
          </div>

          <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5">
            <FiCheckCircle className="text-green-400 text-2xl mb-4" />

            <p className="text-[#9CA3AF] text-sm">
              Active Bookings
            </p>

            <h2 className="text-3xl font-bold mt-1">
              {bookedCount}
            </h2>
          </div>

          <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5">
            <FiActivity className="text-blue-400 text-2xl mb-4" />

            <p className="text-[#9CA3AF] text-sm">
              Total Bookings
            </p>

            <h2 className="text-3xl font-bold mt-1">
              {myBookings.length}
            </h2>
          </div>
        </div>

        {/* Available Classes */}
        <section id="classes" className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold">
                Available Classes
              </h2>

              <p className="text-[#9CA3AF] text-sm mt-1">
                Explore and reserve your place.
              </p>
            </div>
          </div>

          {upcomingClasses.length === 0 ? (
            <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-10 text-center">
              <FiCalendar className="text-4xl text-[#9CA3AF] mx-auto mb-3" />

              <p className="text-[#9CA3AF]">
                No upcoming classes are currently available.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {upcomingClasses.map((gymClass) => {
                const alreadyBooked = isAlreadyBooked(gymClass._id);

                const remainingSeats =
                  gymClass.capacity - (gymClass.bookedCount || 0);

                return (
                  <div
                    key={gymClass._id}
                    className="bg-[#252B33] border border-[#363D47] rounded-2xl p-6 flex flex-col"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="bg-[#F47738]/10 text-[#F47738] text-xs font-semibold px-3 py-1.5 rounded-full">
                        {gymClass.category}
                      </span>

                      <span className="text-xs text-[#9CA3AF]">
                        {remainingSeats} seats left
                      </span>
                    </div>

                    <h3 className="text-xl font-bold mb-2">
                      {gymClass.name}
                    </h3>

                    <p className="text-sm text-[#9CA3AF] mb-5 flex-1">
                      {gymClass.description ||
                        "Join this gym class and improve your fitness."}
                    </p>

                    <div className="space-y-3 text-sm text-[#D1D5DB] mb-6">
                      <div className="flex items-center gap-3">
                        <FiCalendar className="text-[#F47738]" />

                        {new Date(gymClass.date).toLocaleDateString()}
                      </div>

                      <div className="flex items-center gap-3">
                        <FiClock className="text-[#F47738]" />

                        {gymClass.startTime} · {gymClass.duration} minutes
                      </div>

                      <div className="flex items-center gap-3">
                        <FiUsers className="text-[#F47738]" />

                        {getTrainerName(gymClass)}
                      </div>
                    </div>

                    <button
                      disabled={
                        alreadyBooked ||
                        remainingSeats <= 0 ||
                        actionId === gymClass._id
                      }
                      onClick={() => handleBookClass(gymClass._id)}
                      className={`w-full py-3 rounded-xl font-semibold transition ${
                        alreadyBooked
                          ? "bg-green-500/10 text-green-400 cursor-not-allowed"
                          : remainingSeats <= 0
                          ? "bg-[#363D47] text-[#9CA3AF] cursor-not-allowed"
                          : "bg-[#F47738] hover:bg-[#e5672b] text-white"
                      }`}
                    >
                      {actionId === gymClass._id
                        ? "Processing..."
                        : alreadyBooked
                        ? "Already Booked"
                        : remainingSeats <= 0
                        ? "Class Full"
                        : "Book Class"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* My Bookings */}
        <section id="my-bookings">
          <div className="mb-6">
            <h2 className="text-2xl font-bold">
              My Bookings
            </h2>

            <p className="text-[#9CA3AF] text-sm mt-1">
              View and manage your class reservations.
            </p>
          </div>

          {myBookings.length === 0 ? (
            <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-10 text-center">
              <FiCalendar className="text-4xl text-[#9CA3AF] mx-auto mb-3" />

              <p className="text-[#9CA3AF]">
                You have not booked any classes yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myBookings.map((booking) => {
                const gymClass = getBookingClass(booking);

                const canCancel =
                  booking.status === "Booked" &&
                  gymClass !== null &&
                  isClassUpcoming(gymClass);

                return (
                  <div
                    key={booking._id}
                    className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
                  >
                    <div>
                      <h3 className="font-bold text-lg">
                        {gymClass?.name || "Class Details Unavailable"}
                      </h3>

                      {gymClass && (
                        <div className="flex flex-wrap gap-4 mt-3 text-sm text-[#9CA3AF]">
                          <span className="flex items-center gap-2">
                            <FiCalendar className="text-[#F47738]" />

                            {new Date(gymClass.date).toLocaleDateString()}
                          </span>

                          <span className="flex items-center gap-2">
                            <FiClock className="text-[#F47738]" />

                            {gymClass.startTime}
                          </span>

                          <span className="flex items-center gap-2">
                            <FiUsers className="text-[#F47738]" />

                            {getTrainerName(gymClass)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        className={`px-3 py-2 rounded-full text-xs font-semibold ${
                          booking.status === "Booked"
                            ? "bg-green-500/10 text-green-400"
                            : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        {booking.status}
                      </span>

                      {canCancel && (
                        <button
                          disabled={actionId === booking._id}
                          onClick={() =>
                            handleCancelBooking(booking._id)
                          }
                          className="px-4 py-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 font-semibold text-sm disabled:opacity-50"
                        >
                          {actionId === booking._id
                            ? "Cancelling..."
                            : "Cancel Booking"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
