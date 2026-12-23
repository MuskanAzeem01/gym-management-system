
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  FiPlus,
  FiRefreshCw,
  FiAlertCircle,
  FiCheckCircle,
  FiActivity,
  FiMenu,
  FiX,
} from "react-icons/fi";

// Sidebar
import Sidebar from "@/components/layout/Sidebar";

// Payment components
import FinanceStatsCards from "@/components/payments/FinanceStatsCards";
import PaymentHistoryTable, {
  Payment,
} from "@/components/payments/PaymentHistoryTable";
import PendingDuesTable, {
  PendingPayment,
} from "@/components/payments/PendingDuesTable";

import PaymentFormModal from "@/components/payments/PaymentFormModal";
import PaymentTransactionModal from "@/components/payments/PaymentTransactionModal";
import RefundModal from "@/components/payments/RefundModal";

// API functions
import { getAllMembers } from "@/lib/memberApi";

import {
  getFinanceOverview,
  getPendingDues,
  getAllPayments,
  createPayment,
  recordPayment,
  recordRefund,
} from "@/lib/paymentApi";

import { getAllMemberships } from "@/lib/membershipApi";
import api from "@/lib/api";

// Member interface
interface Member {
  _id: string;
  name: string;
  email: string;
}

// Membership interface
interface Membership {
  _id: string;
  member:
    | string
    | {
        _id: string;
        name?: string;
        email?: string;
      };
  plan?: {
    name: string;
    price: number;
  };
  status?: string;
}

// Finance statistics interface
interface FinanceStats {
  totalReceived: number;
  totalRefunds: number;
  netRevenue: number;
  pendingDues: number;
}

// Initial finance statistics
const initialStats: FinanceStats = {
  totalReceived: 0,
  totalRefunds: 0,
  netRevenue: 0,
  pendingDues: 0,
};

export default function PaymentsPage() {
  const router = useRouter();

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Dashboard data states
  const [stats, setStats] = useState<FinanceStats>(initialStats);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PendingPayment[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Modal states
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [modalType, setModalType] = useState<"transaction" | "refund" | null>(
    null
  );

  // Fetch all dashboard data
  const fetchDashboardData = useCallback(async () => {
    try {
      setError("");

      const [
        overviewResponse,
        pendingResponse,
        paymentsResponse,
        membershipsResponse,
        membersResponse,
      ] = await Promise.all([
        getFinanceOverview(),
        getPendingDues(),
        getAllPayments(),
        getAllMemberships(),
        getAllMembers(),
      ]);

      // Finance overview
      const overview = overviewResponse.data;

      setStats({
        totalReceived: overview.totalRevenue ?? 0,
        totalRefunds: overview.totalRefunds ?? 0,
        netRevenue: overview.netRevenue ?? 0,
        pendingDues: overview.totalPendingDues ?? 0,
      });

      // Payment records
      setPayments(paymentsResponse.data ?? []);

      // Pending dues
      setPendingPayments(pendingResponse.data ?? []);

      // Membership records
      // Backend returns { success, count, memberships }
      const membershipRecords: Membership[] =
        membershipsResponse.memberships ??
        membershipsResponse.data ??
        [];

      setMemberships(membershipRecords);

      // Registered members directly from User collection
      const memberRecords: Member[] = membersResponse.data ?? [];

      setMembers(
        memberRecords.map((member) => ({
          _id: member._id,
          name: member.name,
          email: member.email,
        }))
      );
    } catch (err) {
      console.error("Payments dashboard error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load payment dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Verify admin before loading payment data
  useEffect(() => {
    let isActive = true;

    const verifyAdminAndLoadData = async () => {
      try {
        const response = await api.get("/auth/me");

        if (!isActive) return;

        // Only admin can access Payments
        if (response.data?.user?.role !== "admin") {
          router.replace("/trainers");
          return;
        }

        await fetchDashboardData();
      } catch (err: unknown) {
        if (!isActive) return;

        const status =
          typeof err === "object" &&
          err !== null &&
          "response" in err
            ? (err as {
                response?: { status?: number };
              }).response?.status
            : undefined;

        if (status === 401) {
          router.replace("/login");
          return;
        }

        if (status === 403) {
          router.replace("/trainers");
          return;
        }

        console.error("Admin verification error:", err);

        setError("Unable to verify access. Please try again.");
        setLoading(false);
      }
    };

    verifyAdminAndLoadData();

    return () => {
      isActive = false;
    };
  }, [fetchDashboardData, router]);

  // Automatically hide success notification
  useEffect(() => {
    if (!successMessage) return;

    const timer = window.setTimeout(() => {
      setSuccessMessage("");
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [successMessage]);

  // Memberships without existing payment records
  const availableMemberships = memberships.filter((membership) => {
    const membershipMemberId =
      typeof membership.member === "string"
        ? membership.member
        : membership.member?._id;

    const hasPayment = payments.some((payment) => {
      const paymentMembership = payment.membership;

      const paymentMembershipId =
        typeof paymentMembership === "string"
          ? paymentMembership
          : (paymentMembership as { _id?: string } | undefined)?._id;

      return paymentMembershipId === membership._id;
    });

    return Boolean(membershipMemberId) && !hasPayment;
  });

  // Create payment record
  const handleCreatePayment = async (paymentData: {
    member: string;
    membership: string;
    totalAmount: number;
    discount: number;
  }) => {
    try {
      setActionLoading(true);

      const response = await createPayment(paymentData);

      if (!response.success) {
        throw new Error(response.message || "Unable to create payment.");
      }

      setSuccessMessage("Payment record created successfully!");
      setShowPaymentModal(false);

      await fetchDashboardData();
    } catch (err) {
      throw new Error(
        err instanceof Error
          ? err.message
          : "Unable to create payment."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Record payment transaction
  const handleRecordPayment = async (
    paymentId: string,
    transactionData: {
      amount: number;
      paymentMethod: "Cash" | "Card" | "Bank Transfer";
      transactionId: string;
      notes: string;
    }
  ) => {
    try {
      setActionLoading(true);

      const response = await recordPayment(paymentId, transactionData);

      if (!response.success) {
        throw new Error(response.message || "Unable to record payment.");
      }

      setSuccessMessage("Payment received successfully!");
      setSelectedPayment(null);
      setModalType(null);

      await fetchDashboardData();
    } catch (err) {
      throw new Error(
        err instanceof Error
          ? err.message
          : "Unable to record payment."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Record refund
  const handleRecordRefund = async (
    paymentId: string,
    refundData: {
      amount: number;
      reason: string;
    }
  ) => {
    try {
      setActionLoading(true);

      const response = await recordRefund(paymentId, refundData);

      if (!response.success) {
        throw new Error(response.message || "Unable to record refund.");
      }

      setSuccessMessage("Refund recorded successfully!");
      setSelectedPayment(null);
      setModalType(null);

      await fetchDashboardData();
    } catch (err) {
      throw new Error(
        err instanceof Error
          ? err.message
          : "Unable to record refund."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Open transaction modal
  const openTransactionModal = (payment: Payment) => {
    setSelectedPayment(payment);
    setModalType("transaction");
  };

  // Open refund modal
  const openRefundModal = (payment: Payment) => {
    setSelectedPayment(payment);
    setModalType("refund");
  };

  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* Mobile Header */}
      <div className="flex items-center justify-between border-b border-border bg-surface px-5 py-4 lg:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
            <FiActivity className="text-xl text-background" />
          </div>

          <span className="text-lg font-bold tracking-wide">
            GymFlow
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg border border-border p-2 text-muted"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <FiX size={20} /> : <FiMenu size={20} />}
        </button>
      </div>

      {/* Sidebar */}
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          aria-label="Close navigation"
        />
      )}

      {/* Main Content */}
      <section className="min-h-screen lg:pl-64">

        {/* Desktop Top Bar */}
        <header className="hidden h-20 items-center justify-between border-b border-border bg-surface/70 px-8 lg:flex">
          <div>
            <p className="text-xs text-muted">
              GymFlow / Finance
            </p>

            <p className="mt-1 text-sm font-semibold">
              Payments & Finance
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full border border-success/20 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
              System Online
            </span>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
              A
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="mx-auto max-w-7xl space-y-8 p-5 md:p-8">

          {loading ? (
            <div className="flex min-h-[60vh] items-center justify-center">
              <div className="text-center">
                <FiRefreshCw className="mx-auto h-8 w-8 animate-spin text-primary" />

                <p className="mt-3 text-sm text-muted">
                  Loading finance dashboard...
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Page Heading */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                    Finance Management
                  </p>

                  <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                    Payments & Finance
                  </h1>

                  <p className="mt-2 text-sm text-muted">
                    Manage member payments, refunds and outstanding dues.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">

                  {/* Refresh dashboard */}
                  <button
                    type="button"
                    onClick={fetchDashboardData}
                    disabled={actionLoading}
                    className="flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium transition hover:bg-surface disabled:opacity-50"
                  >
                    <FiRefreshCw size={16} />
                    Refresh
                  </button>

                  {/* Create payment */}
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
                  >
                    <FiPlus size={18} />
                    Create Payment
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4">
                  <FiAlertCircle className="mt-0.5 text-red-400" />

                  <div>
                    <p className="text-sm font-semibold text-red-400">
                      Dashboard Error
                    </p>

                    <p className="mt-1 text-sm text-red-300">
                      {error}
                    </p>
                  </div>
                </div>
              )}

              {/* Success Notification */}
              {successMessage && (
                <div
                  role="status"
                  className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 p-4"
                >
                  <FiCheckCircle className="shrink-0 text-success" />

                  <p className="text-sm font-medium text-success">
                    {successMessage}
                  </p>
                </div>
              )}

              {/* Finance Statistics */}
              <FinanceStatsCards stats={stats} />

              {/* Payment History */}
              <PaymentHistoryTable
                payments={payments}
                onReceivePayment={openTransactionModal}
                onRefund={openRefundModal}
              />

              {/* Pending Dues */}
              <PendingDuesTable payments={pendingPayments} />

              {/* Create Payment Modal */}
              {showPaymentModal && (
                <PaymentFormModal
                  members={members}
                  memberships={availableMemberships}
                  onClose={() => setShowPaymentModal(false)}
                  onSubmit={handleCreatePayment}
                />
              )}

              {/* Receive Payment Modal */}
              {modalType === "transaction" && selectedPayment && (
                <PaymentTransactionModal
                  payment={selectedPayment}
                  onClose={() => {
                    setSelectedPayment(null);
                    setModalType(null);
                  }}
                  onSubmit={handleRecordPayment}
                />
              )}

              {/* Refund Modal */}
              {modalType === "refund" && selectedPayment && (
                <RefundModal
                  payment={selectedPayment}
                  onClose={() => {
                    setSelectedPayment(null);
                    setModalType(null);
                  }}
                  onSubmit={handleRecordRefund}
                />
              )}

              {/* Footer */}
              <p className="pt-4 text-center text-xs text-muted">
                GymFlow Management System © 2026
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
