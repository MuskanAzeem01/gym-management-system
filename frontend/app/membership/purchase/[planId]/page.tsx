"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import {
  FiActivity,
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiCreditCard,
  FiShield,
} from "react-icons/fi";

import { getMyProfile } from "@/services/authService";
import { ApiError } from "@/services/api";

interface MembershipPlan {
  _id: string;
  name: string;
  description?: string;
  durationDays: number;
  price: number;
  features?: string[];
}

type PaymentMethod = "cash" | "easypaisa";

function PurchasePageContent() {
  const router = useRouter();
  const params = useParams();

  const planId = params.planId as string;

  const [plan, setPlan] = useState<MembershipPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cash");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadPage = async () => {
      try {
        setLoading(true);
        setError("");

        // STEP 1: Verify authentication using the actual profile service.
        let profile;

        try {
          profile = await getMyProfile();
        } catch (authError) {
          if (
            authError instanceof ApiError &&
            authError.status === 401
          ) {
            router.replace(
              `/login?redirect=${encodeURIComponent(
                `/membership/purchase/${planId}`
              )}`
            );
            return;
          }

          throw authError;
        }

        if (!isMounted) return;

        const user = profile.user;

        // STEP 2: Preserve existing role-based access.
        if (user.role === "admin") {
          router.replace("/admin/dashboard");
          return;
        }

        if (user.role === "trainer") {
          router.replace("/trainer");
          return;
        }

        if (
          user.role !== "user" &&
          user.role !== "member"
        ) {
          router.replace("/login");
          return;
        }

        // STEP 3: Fetch available plans.
        const response = await fetchPlans();

        if (!isMounted) return;

        const selectedPlan = response.find(
          (item) => item._id === planId
        );

        if (!selectedPlan) {
          setError("This membership plan is no longer available.");
          return;
        }

        setPlan(selectedPlan);
      } catch (err) {
        console.error("Membership purchase error:", err);

        if (isMounted) {
          setError(
            "Unable to load membership details. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPage();

    return () => {
      isMounted = false;
    };
  }, [planId, router]);

  const fetchPlans = async (): Promise<MembershipPlan[]> => {
    const { apiRequest } = await import("@/services/api");

    const response = await apiRequest<{
      data?: { plans?: MembershipPlan[] };
    }>("/public/home", {
      method: "GET",
    });

    return response.data?.plans || [];
  };

  const handleConfirmSelection = () => {
    setMessage(
      `You selected ${
        paymentMethod === "cash" ? "Cash" : "EasyPaisa"
      }. Payment processing will be available soon.`
    );
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#15191f] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#f47738] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-300 text-sm">
            Loading membership details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !plan) {
    return (
      <main className="min-h-screen bg-[#15191f] flex items-center justify-center px-5">
        <div className="max-w-md w-full bg-[#252b33] border border-[#363d47] rounded-2xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-5">
            <FiActivity className="text-red-400 text-2xl" />
          </div>

          <h1 className="text-xl font-bold text-white mb-3">
            Membership Unavailable
          </h1>

          <p className="text-gray-400 text-sm mb-6">
            {error || "The selected membership plan could not be found."}
          </p>

          <Link
            href="/#plans"
            className="inline-flex items-center gap-2 bg-[#f47738] hover:bg-[#e86629] text-white px-6 py-3 rounded-lg font-semibold transition"
          >
            <FiArrowLeft />
            Back to Plans
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#15191f] text-white px-5 py-10">
      <div className="max-w-5xl mx-auto">

        <Link
          href="/#plans"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-[#f47738] transition mb-8"
        >
          <FiArrowLeft />
          Back to Membership Plans
        </Link>

        <div className="mb-10">
          <p className="text-[#f47738] text-sm font-semibold uppercase tracking-widest mb-2">
            GymFlow Membership
          </p>

          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            Complete Your Selection
          </h1>

          <p className="text-gray-400">
            Review your selected membership plan and choose a payment method.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

          {/* PLAN DETAILS */}

          <section className="lg:col-span-3 bg-[#252b33] border border-[#363d47] rounded-2xl p-6 md:p-8">

            <div className="flex items-center gap-3 mb-7">
              <div className="w-12 h-12 rounded-xl bg-[#f47738]/10 flex items-center justify-center">
                <FiActivity className="text-[#f47738] text-2xl" />
              </div>

              <div>
                <h2 className="text-xl font-bold">
                  {plan.name}
                </h2>

                <p className="text-gray-400 text-sm">
                  Selected membership plan
                </p>
              </div>
            </div>

            {plan.description && (
              <p className="text-gray-400 text-sm leading-7 mb-7">
                {plan.description}
              </p>
            )}

            <div className="border-y border-[#363d47] py-6 grid grid-cols-2 gap-5">
              <div>
                <p className="text-gray-400 text-sm mb-2">
                  Duration
                </p>
                <p className="text-white font-semibold">
                  {plan.durationDays} Days
                </p>
              </div>

              <div>
                <p className="text-gray-400 text-sm mb-2">
                  Membership Price
                </p>
                <p className="text-[#f47738] text-xl font-bold">
                  Rs. {Number(plan.price).toLocaleString("en-PK")}
                </p>
              </div>
            </div>

            <div className="mt-7">
              <h3 className="font-semibold text-white mb-5">
                Plan Features
              </h3>

              {plan.features?.length ? (
                <ul className="space-y-4">
                  {plan.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-gray-300 text-sm"
                    >
                      <FiCheckCircle className="text-[#f47738] mt-0.5 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 text-sm">
                  No additional features listed.
                </p>
              )}
            </div>
          </section>

          {/* PAYMENT METHOD */}

          <section className="lg:col-span-2 bg-[#252b33] border border-[#363d47] rounded-2xl p-6 md:p-7 h-fit">

            <h2 className="text-xl font-bold mb-2">
              Payment Method
            </h2>

            <p className="text-gray-400 text-sm mb-6">
              Select your preferred payment method.
            </p>

            <div className="space-y-4">

              <button
                type="button"
                onClick={() => {
                  setPaymentMethod("cash");
                  setMessage("");
                }}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border transition text-left ${
                  paymentMethod === "cash"
                    ? "border-[#f47738] bg-[#f47738]/10"
                    : "border-[#363d47] hover:border-gray-500"
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-[#363d47] flex items-center justify-center">
                  <FiCreditCard className="text-[#f47738] text-xl" />
                </div>

                <div className="flex-1">
                  <p className="font-semibold text-white">
                    Cash Payment
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Pay at the gym reception
                  </p>
                </div>

                {paymentMethod === "cash" && (
                  <FiCheckCircle className="text-[#f47738] text-xl" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentMethod("easypaisa");
                  setMessage("");
                }}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border transition text-left ${
                  paymentMethod === "easypaisa"
                    ? "border-[#f47738] bg-[#f47738]/10"
                    : "border-[#363d47] hover:border-gray-500"
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-[#363d47] flex items-center justify-center">
                  <FiCreditCard className="text-[#f47738] text-xl" />
                </div>

                <div className="flex-1">
                  <p className="font-semibold text-white">
                    EasyPaisa
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Online payment option
                  </p>
                </div>

                {paymentMethod === "easypaisa" && (
                  <FiCheckCircle className="text-[#f47738] text-xl" />
                )}
              </button>
            </div>

            <div className="border-t border-[#363d47] mt-7 pt-6">
              <div className="flex justify-between items-center mb-6">
                <span className="text-gray-400 text-sm">
                  Total Amount
                </span>

                <span className="text-2xl font-bold text-[#f47738]">
                  Rs. {Number(plan.price).toLocaleString("en-PK")}
                </span>
              </div>

              <button
                type="button"
                onClick={handleConfirmSelection}
                className="w-full flex items-center justify-center gap-2 bg-[#f47738] hover:bg-[#e86629] text-white font-semibold py-3.5 rounded-xl transition"
              >
                Confirm Selection
                <FiArrowRight />
              </button>

              {message && (
                <div className="mt-5 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                  <p className="text-yellow-300 text-sm leading-6">
                    {message}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-center gap-2 text-gray-500 text-xs mt-5">
                <FiShield />
                Secure membership selection
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function MembershipPurchasePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#15191f] flex items-center justify-center">
          <p className="text-gray-300 text-sm">
            Loading purchase page...
          </p>
        </main>
      }
    >
      <PurchasePageContent />
    </Suspense>
  );
}