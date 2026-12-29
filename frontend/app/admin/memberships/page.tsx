
"use client";

import { useCallback, useEffect, useState } from "react";
import { FiX, FiEdit2, FiTrash2, FiArrowUpRight } from "react-icons/fi";

import {
  getMembershipPlans,
  getAllMemberships,
  createMembershipPlan,
  updateMembershipPlan,
  deleteMembershipPlan,
  assignMembership,
  renewMembership,
  createMembershipUpgrade,
  type MembershipPlan,
  type Membership,
} from "@/lib/membershipApi";

import { getAllMembers, type Member } from "@/lib/memberApi";
import { recordPayment } from "@/lib/paymentApi";

interface PaymentTransaction {
  amount: number;
  paymentMethod?: string;
  transactionId?: string;
  notes?: string;
}

interface UpgradePayment {
  _id: string;
  totalAmount?: number;
  finalAmount?: number;
  status?: string;
  transactions?: PaymentTransaction[];
}

export default function MembershipManagementPage() {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Plan modal
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);

  // Assignment modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState("");

  // Plan form
  const [planName, setPlanName] = useState("");
  const [planDescription, setPlanDescription] = useState("");
  const [planDuration, setPlanDuration] = useState("");
  const [planPrice, setPlanPrice] = useState("");
  const [planFeatures, setPlanFeatures] = useState("");
  const [planStatus, setPlanStatus] =
    useState<"Active" | "Inactive">("Active");
  const [savingPlan, setSavingPlan] = useState(false);
  const [deletingPlan, setDeletingPlan] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  // Renewal confirmation modal
  const [showRenewalConfirm, setShowRenewalConfirm] = useState(false);
  const [pendingRenewalMembership, setPendingRenewalMembership] =
    useState<Membership | null>(null);

  // Renewal payment modal
  const [showRenewalModal, setShowRenewalModal] = useState(false);
  const [renewalMembership, setRenewalMembership] =
    useState<Membership | null>(null);
  const [renewalPayment, setRenewalPayment] =
    useState<UpgradePayment | null>(null);
  const [renewalAmount, setRenewalAmount] = useState("");
  const [renewalMethod, setRenewalMethod] =
    useState<"Cash" | "Card" | "Bank Transfer">("Cash");
  const [renewalTransactionId, setRenewalTransactionId] = useState("");
  const [renewalNotes, setRenewalNotes] = useState("");
  const [renewalLoading, setRenewalLoading] = useState(false);
  const [renewalError, setRenewalError] = useState("");
  const [renewalMessage, setRenewalMessage] = useState("");

  // Upgrade modal
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeMembership, setUpgradeMembership] =
    useState<Membership | null>(null);
  const [upgradePlanId, setUpgradePlanId] = useState("");
  const [upgradePayment, setUpgradePayment] =
    useState<UpgradePayment | null>(null);
  const [upgradeAmount, setUpgradeAmount] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<"Cash" | "Card" | "Bank Transfer">("Cash");
  const [transactionId, setTransactionId] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [upgradeError, setUpgradeError] = useState("");
  const [upgradeMessage, setUpgradeMessage] = useState("");

  // Fetch membership data
  const fetchMembershipData = useCallback(async () => {
    try {
      setError("");

      const [plansResponse, membershipsResponse, membersResponse] =
        await Promise.all([
          getMembershipPlans(),
          getAllMemberships(),
          getAllMembers(),
        ]);

      const fetchedPlans =
        plansResponse.plans ||
        plansResponse.data?.plans ||
        (Array.isArray(plansResponse.data) ? plansResponse.data : []);

      const fetchedMemberships =
        membershipsResponse.memberships ||
        membershipsResponse.data?.memberships ||
        (Array.isArray(membershipsResponse.data)
          ? membershipsResponse.data
          : []);

      const fetchedMembers =
        membersResponse.members ||
        membersResponse.data?.members ||
        membersResponse.data?.data ||
        (Array.isArray(membersResponse.data)
          ? membersResponse.data
          : []);

      setPlans(fetchedPlans);
      setMemberships(fetchedMemberships);
      setMembers(fetchedMembers);
    } catch (err) {
      console.error("Membership data error:", err);
      setError("Unable to load membership data. Please try again.");
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const loadData = async () => {
      try {
        const [plansResponse, membershipsResponse, membersResponse] =
          await Promise.all([
            getMembershipPlans(),
            getAllMemberships(),
            getAllMembers(),
          ]);

        if (ignore) return;

        const fetchedPlans =
          plansResponse.plans ||
          plansResponse.data?.plans ||
          (Array.isArray(plansResponse.data) ? plansResponse.data : []);

        const fetchedMemberships =
          membershipsResponse.memberships ||
          membershipsResponse.data?.memberships ||
          (Array.isArray(membershipsResponse.data)
            ? membershipsResponse.data
            : []);

        const fetchedMembers =
          membersResponse.members ||
          membersResponse.data?.members ||
          membersResponse.data?.data ||
          (Array.isArray(membersResponse.data)
            ? membersResponse.data
            : []);

        setPlans(fetchedPlans);
        setMemberships(fetchedMemberships);
        setMembers(fetchedMembers);
      } catch (err) {
        if (!ignore) {
          console.error("Membership data error:", err);
          setError("Unable to load membership data. Please try again.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadData();

    return () => {
      ignore = true;
    };
  }, []);

  // Reset plan form
  const resetPlanForm = () => {
    setPlanName("");
    setPlanDescription("");
    setPlanDuration("");
    setPlanPrice("");
    setPlanFeatures("");
    setPlanStatus("Active");
    setEditingPlan(null);
    setFormError("");
  };

  const handleAddPlan = () => {
    resetPlanForm();
    setShowPlanModal(true);
  };

  const handleEditPlan = (plan: MembershipPlan) => {
    setEditingPlan(plan);
    setPlanName(plan.name);
    setPlanDescription(plan.description || "");
    setPlanDuration(String(plan.durationDays));
    setPlanPrice(String(plan.price));
    setPlanFeatures((plan.features || []).join(", "));
    setPlanStatus(plan.status);
    setFormError("");
    setShowPlanModal(true);
  };

  const handleCloseModal = () => {
    if (savingPlan) return;
    setShowPlanModal(false);
    resetPlanForm();
  };

  // Save membership plan
  const handleSavePlan = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setFormError("");

    const duration = Number(planDuration);
    const price = Number(planPrice);

    if (!planName.trim()) {
      setFormError("Please enter a plan name.");
      return;
    }

    if (!Number.isInteger(duration) || duration <= 0) {
      setFormError("Duration must be a positive whole number.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setFormError("Please enter a valid price.");
      return;
    }

    const planData = {
      name: planName.trim(),
      description: planDescription.trim(),
      durationDays: duration,
      price,
      features: planFeatures
        .split(",")
        .map((feature) => feature.trim())
        .filter(Boolean),
      status: planStatus,
    };

    try {
      setSavingPlan(true);

      if (editingPlan) {
        await updateMembershipPlan(editingPlan._id, planData);
      } else {
        await createMembershipPlan(planData);
      }

      setShowPlanModal(false);
      resetPlanForm();
      setSuccess("Membership plan saved successfully.");
      await fetchMembershipData();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setFormError(message || "Unable to save membership plan.");
    } finally {
      setSavingPlan(false);
    }
  };

  // Assign membership
  const handleAssignMembership = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setAssignError("");

    if (!memberId || !selectedPlanId) {
      setAssignError("Please select a member and membership plan.");
      return;
    }

    try {
      setAssigning(true);

      await assignMembership(memberId, selectedPlanId);

      setShowAssignModal(false);
      setMemberId("");
      setSelectedPlanId("");
      setSuccess("Membership assigned successfully.");

      await fetchMembershipData();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setAssignError(message || "Unable to assign membership.");
    } finally {
      setAssigning(false);
    }
  };

  const handleOpenAssignModal = () => {
    setMemberId("");
    setSelectedPlanId("");
    setAssignError("");
    setShowAssignModal(true);
  };

  const handleCloseAssignModal = () => {
    if (assigning) return;
    setShowAssignModal(false);
    setMemberId("");
    setSelectedPlanId("");
    setAssignError("");
  };

  // Delete plan
  const handleDeletePlan = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this membership plan?"
      )
    ) {
      return;
    }

    try {
      setDeletingPlan(id);
      setError("");

      await deleteMembershipPlan(id);
      setSuccess("Membership plan deleted successfully.");

      await fetchMembershipData();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setError(message || "Unable to delete membership plan.");
    } finally {
      setDeletingPlan(null);
    }
  };

  // Renewal payment calculations
  const renewalTotal = Number(
    renewalPayment?.finalAmount ??
    renewalPayment?.totalAmount ??
    0
  );

  const renewalPaid = (renewalPayment?.transactions || []).reduce(
    (sum, transaction) => sum + Number(transaction.amount || 0),
    0
  );

  const renewalRemaining = Math.max(0, renewalTotal - renewalPaid);

  const isRenewalPaymentComplete =
    renewalPayment?.status === "Paid" ||
    (renewalTotal > 0 && renewalRemaining <= 0.009);

  // Open custom renewal confirmation modal
  const handleRenewMembership = (membership: Membership) => {
    setPendingRenewalMembership(membership);
    setRenewalError("");
    setRenewalMessage("");
    setShowRenewalConfirm(true);
  };

  // Confirm renewal and create payment request
  const handleConfirmRenewal = async () => {
    if (!pendingRenewalMembership) return;

    try {
      setRenewalLoading(true);
      setRenewalError("");
      setRenewalMessage("");

      const response = await renewMembership(
        pendingRenewalMembership._id
      );

      const result = response.data || response;

      const payment =
        result.data?.payment ||
        result.payment ||
        result.data?.data?.payment;

      if (!payment?._id) {
        throw new Error("Renewal payment record was not created.");
      }

      setRenewalMembership(pendingRenewalMembership);
      setRenewalPayment(payment);

      const total = Number(
        payment.finalAmount ?? payment.totalAmount ?? 0
      );

      const paid = (payment.transactions || []).reduce(
        (sum: number, transaction: PaymentTransaction) =>
          sum + Number(transaction.amount || 0),
        0
      );

      setRenewalAmount(Math.max(0, total - paid).toFixed(2));
      setRenewalMethod("Cash");
      setRenewalTransactionId("");
      setRenewalNotes("");

      setShowRenewalConfirm(false);
      setPendingRenewalMembership(null);
      setShowRenewalModal(true);
    } catch (err: unknown) {
      const message =
        (err as {
          response?: { data?: { message?: string } };
          message?: string;
        }).response?.data?.message ||
        (err as { message?: string }).message;

      setRenewalError(message || "Unable to create renewal request.");
    } finally {
      setRenewalLoading(false);
    }
  };

  const handleCloseRenewalConfirm = () => {
    if (renewalLoading) return;

    setShowRenewalConfirm(false);
    setPendingRenewalMembership(null);
    setRenewalError("");
  };

  const handleCloseRenewalModal = () => {
    if (renewalLoading) return;

    setShowRenewalModal(false);
    setRenewalMembership(null);
    setRenewalPayment(null);
    setRenewalAmount("");
    setRenewalTransactionId("");
    setRenewalNotes("");
    setRenewalError("");
    setRenewalMessage("");
  };

  // Record renewal payment
  const handleRecordRenewalPayment = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!renewalPayment?._id) {
      setRenewalError("Renewal payment record not found.");
      return;
    }

    if (isRenewalPaymentComplete) {
      setRenewalMessage("Renewal payment is already completed.");
      return;
    }

    const amount = Number(renewalAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setRenewalError("Enter a valid payment amount.");
      return;
    }

    if (amount > renewalRemaining + 0.009) {
      setRenewalError(
        `Payment cannot exceed Rs. ${renewalRemaining.toLocaleString()}.`
      );
      return;
    }

    try {
      setRenewalLoading(true);
      setRenewalError("");
      setRenewalMessage("");

      const response = await recordPayment(renewalPayment._id, {
        amount,
        paymentMethod: renewalMethod,
        transactionId: renewalTransactionId.trim(),
        notes: renewalNotes.trim(),
      });

      const result = response.data || response;

      const paymentData =
        result.data?.payment ||
        result.payment ||
        result.data ||
        result;

      const returnedTransactions = Array.isArray(
        paymentData.transactions
      )
        ? paymentData.transactions
        : [
            ...(renewalPayment.transactions || []),
            {
              amount,
              paymentMethod: renewalMethod,
              transactionId: renewalTransactionId.trim(),
              notes: renewalNotes.trim(),
            },
          ];

      const updatedPayment: UpgradePayment = {
        ...renewalPayment,
        ...paymentData,
        transactions: returnedTransactions,
      };

      const total = Number(
        updatedPayment.finalAmount ??
        updatedPayment.totalAmount ??
        renewalTotal
      );

      const paid = (updatedPayment.transactions || []).reduce(
        (sum, transaction) =>
          sum + Number(transaction.amount || 0),
        0
      );

      const remaining = Math.max(0, total - paid);

      const fullyPaid =
        updatedPayment.status === "Paid" ||
        (total > 0 && remaining <= 0.009);

      const finalPayment: UpgradePayment = {
        ...updatedPayment,
        status: fullyPaid ? "Paid" : updatedPayment.status,
      };

      setRenewalPayment(finalPayment);
      setRenewalTransactionId("");
      setRenewalNotes("");

      if (fullyPaid) {
        setRenewalAmount("");
        setRenewalMessage(
          "Full payment recorded. Membership renewed successfully."
        );

        await fetchMembershipData();
      } else {
        setRenewalAmount(remaining.toFixed(2));
        setRenewalMessage(
          `Partial payment recorded. Remaining amount: Rs. ${remaining.toLocaleString()}. Membership dates remain unchanged until full payment.`
        );
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setRenewalError(
        message || "Unable to record renewal payment."
      );
    } finally {
      setRenewalLoading(false);
    }
  };

  // Upgrade payment calculations
  const upgradeTotal = Number(
    upgradePayment?.finalAmount ??
    upgradePayment?.totalAmount ??
    0
  );

  const upgradePaid = (upgradePayment?.transactions || []).reduce(
    (sum, transaction) => sum + Number(transaction.amount || 0),
    0
  );

  const isUpgradePaymentComplete =
    upgradePayment?.status === "Paid" ||
    (upgradeTotal > 0 && upgradePaid >= upgradeTotal - 0.009);

  // Open upgrade modal
  const handleOpenUpgradeModal = (membership: Membership) => {
    setUpgradeMembership(membership);
    setUpgradePlanId("");
    setUpgradePayment(null);
    setUpgradeAmount("");
    setPaymentMethod("Cash");
    setTransactionId("");
    setPaymentNotes("");
    setUpgradeError("");
    setUpgradeMessage("");
    setShowUpgradeModal(true);
  };

  const handleCloseUpgradeModal = () => {
    if (upgradeLoading) return;

    setShowUpgradeModal(false);
    setUpgradeMembership(null);
    setUpgradePlanId("");
    setUpgradePayment(null);
    setUpgradeAmount("");
    setUpgradeError("");
    setUpgradeMessage("");
  };

  // Create upgrade request
  const handleCreateUpgrade = async () => {
    if (!upgradeMembership || !upgradePlanId) {
      setUpgradeError("Please select a new membership plan.");
      return;
    }

    try {
      setUpgradeLoading(true);
      setUpgradeError("");

      const response = await createMembershipUpgrade(
        upgradeMembership._id,
        upgradePlanId
      );

      const result = response.data || response;

      const payment =
        result.data?.payment ||
        result.payment ||
        result.data?.data?.payment;

      if (!payment?._id) {
        throw new Error("Upgrade payment record was not created.");
      }

      setUpgradePayment(payment);

      setUpgradeAmount(
        String(
          payment.finalAmount ??
          payment.totalAmount ??
          result.amount ??
          ""
        )
      );

      setUpgradeMessage(
        "Upgrade request created. Record the payment to apply the new plan."
      );
    } catch (err: unknown) {
      const message =
        (err as {
          response?: { data?: { message?: string } };
          message?: string;
        }).response?.data?.message ||
        (err as { message?: string }).message;

      setUpgradeError(message || "Unable to create membership upgrade.");
    } finally {
      setUpgradeLoading(false);
    }
  };

  // Record upgrade payment
  const handleRecordUpgradePayment = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!upgradePayment?._id) {
      setUpgradeError("Create the upgrade request first.");
      return;
    }

    if (isUpgradePaymentComplete) {
      setUpgradeMessage("This upgrade payment is already completed.");
      return;
    }

    const amount = Number(upgradeAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setUpgradeError("Enter a valid payment amount.");
      return;
    }

    const remainingBeforePayment = Math.max(
      0,
      upgradeTotal - upgradePaid
    );

    if (amount > remainingBeforePayment + 0.009) {
      setUpgradeError(
        `Payment cannot exceed the remaining amount of Rs. ${remainingBeforePayment.toLocaleString()}.`
      );
      return;
    }

    try {
      setUpgradeLoading(true);
      setUpgradeError("");
      setUpgradeMessage("");

      const response = await recordPayment(upgradePayment._id, {
        amount,
        paymentMethod,
        transactionId: transactionId.trim(),
        notes: paymentNotes.trim(),
      });

      const result = response.data || response;

      const paymentData =
        result.data?.payment ||
        result.payment ||
        result.data ||
        result;

      const returnedTransactions = Array.isArray(
        paymentData.transactions
      )
        ? paymentData.transactions
        : null;

      const updatedPayment: UpgradePayment = {
        ...upgradePayment,
        ...paymentData,
        transactions:
          returnedTransactions ||
          [
            ...(upgradePayment.transactions || []),
            {
              amount,
              paymentMethod,
              transactionId: transactionId.trim(),
              notes: paymentNotes.trim(),
            },
          ],
      };

      const total = Number(
        updatedPayment.finalAmount ??
        updatedPayment.totalAmount ??
        upgradeTotal
      );

      const paid = (updatedPayment.transactions || []).reduce(
        (sum, transaction) =>
          sum + Number(transaction.amount || 0),
        0
      );

      const remaining = Math.max(0, total - paid);

      const isFullyPaid =
        updatedPayment.status === "Paid" ||
        (total > 0 && remaining <= 0.009);

      const finalPayment: UpgradePayment = {
        ...updatedPayment,
        status: isFullyPaid ? "Paid" : updatedPayment.status,
      };

      setUpgradePayment(finalPayment);

      if (isFullyPaid) {
        setUpgradeAmount("");
        setUpgradeMessage(
          "Full payment recorded. Membership plan upgraded successfully."
        );

        await fetchMembershipData();
      } else {
        setUpgradeAmount(remaining.toFixed(2));
        setUpgradeMessage(
          `Partial payment recorded. Remaining amount: Rs. ${remaining.toLocaleString()}. The old plan remains active until full payment.`
        );
      }

      setTransactionId("");
      setPaymentNotes("");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setUpgradeError(message || "Unable to record upgrade payment.");
    } finally {
      setUpgradeLoading(false);
    }
  };

  // Eligible upgrade plans
  const eligibleUpgradePlans = plans.filter((plan) => {
    if (!upgradeMembership?.plan || plan.status !== "Active") {
      return false;
    }

    const currentPlan = upgradeMembership.plan;

    const currentDailyRate =
      Number(currentPlan.price) / Number(currentPlan.durationDays);

    const newDailyRate =
      Number(plan.price) / Number(plan.durationDays);

    return (
      plan._id !== currentPlan._id &&
      newDailyRate > currentDailyRate
    );
  });

  const activeMembers = members.filter(
    (member) => member.isActive !== false
  );

  const eligibleMembers = activeMembers.filter(
    (member) =>
      !memberships.some(
        (membership) =>
          membership.member?._id === member._id &&
          membership.status === "Active"
      )
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="min-h-screen p-5">

        {/* Page Heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            Membership Management
          </h1>
          <p className="mt-2 text-sm text-muted">
            Manage membership plans, assignments, renewals and upgrades.
          </p>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
            <p>{success}</p>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Close success message"
            >
              <FiX size={18} />
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Close error message"
            >
              <FiX size={18} />
            </button>
          </div>
        )}

        {loading ? (
          <p className="text-muted">Loading membership data...</p>
        ) : (
          <>
            {/* Statistics */}
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-border bg-surface p-6">
                <p className="text-sm text-muted">Total Plans</p>
                <h2 className="mt-3 text-3xl font-bold">
                  {plans.length}
                </h2>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-6">
                <p className="text-sm text-muted">Total Memberships</p>
                <h2 className="mt-3 text-3xl font-bold">
                  {memberships.length}
                </h2>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-6">
                <p className="text-sm text-muted">Active Memberships</p>
                <h2 className="mt-3 text-3xl font-bold text-green-400">
                  {memberships.filter(
                    (item) => item.status === "Active"
                  ).length}
                </h2>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-6">
                <p className="text-sm text-muted">Expired Memberships</p>
                <h2 className="mt-3 text-3xl font-bold text-orange-400">
                  {memberships.filter(
                    (item) => item.status === "Expired"
                  ).length}
                </h2>
              </div>
            </div>

            {/* Membership Plans */}
            <section className="mt-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold">
                    Membership Plans
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    View and manage all available membership plans.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleOpenAssignModal}
                    className="rounded-xl border border-primary px-5 py-3 text-sm font-semibold text-primary transition hover:bg-primary/10"
                  >
                    + Assign Membership
                  </button>

                  <button
                    type="button"
                    onClick={handleAddPlan}
                    className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    + Add New Plan
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
                <table className="w-full min-w-175 text-left">
                  <thead className="border-b border-border bg-background">
                    <tr>
                      <th className="px-6 py-4 text-sm font-semibold">Plan Name</th>
                      <th className="px-6 py-4 text-sm font-semibold">Duration</th>
                      <th className="px-6 py-4 text-sm font-semibold">Price</th>
                      <th className="px-6 py-4 text-sm font-semibold">Status</th>
                      <th className="px-6 py-4 text-sm font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {plans.length > 0 ? (
                      plans.map((plan) => (
                        <tr
                          key={plan._id}
                          className="transition hover:bg-background/60"
                        >
                          <td className="px-6 py-4">
                            <p className="font-semibold">{plan.name}</p>
                            <p className="mt-1 text-xs text-muted">
                              {plan.description}
                            </p>
                          </td>

                          <td className="px-6 py-4 text-sm">
                            {plan.durationDays} Days
                          </td>

                          <td className="px-6 py-4 text-sm font-semibold">
                            Rs. {Number(plan.price).toLocaleString()}
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                plan.status === "Active"
                                  ? "bg-green-500/10 text-green-400"
                                  : "bg-gray-500/10 text-gray-400"
                              }`}
                            >
                              {plan.status}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleEditPlan(plan)}
                                className="rounded-lg p-2 text-blue-400 transition hover:bg-blue-500/10"
                                title="Edit Plan"
                              >
                                <FiEdit2 size={17} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeletePlan(plan._id)}
                                disabled={deletingPlan === plan._id}
                                className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                                title="Delete Plan"
                              >
                                {deletingPlan === plan._id
                                  ? "..."
                                  : <FiTrash2 size={17} />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-6 py-10 text-center text-sm text-muted"
                        >
                          No membership plans found. Add your first plan!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* All Memberships */}
        <section className="mt-10">
          <div className="mb-5">
            <h2 className="text-xl font-bold">All Memberships</h2>
            <p className="mt-1 text-sm text-muted">
              View memberships, renew plans and manage upgrades.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full min-w-225 text-left">
              <thead className="border-b border-border bg-background">
                <tr>
                  <th className="px-6 py-4 text-sm font-semibold">Member</th>
                  <th className="px-6 py-4 text-sm font-semibold">Plan</th>
                  <th className="px-6 py-4 text-sm font-semibold">Start Date</th>
                  <th className="px-6 py-4 text-sm font-semibold">End Date</th>
                  <th className="px-6 py-4 text-sm font-semibold">Status</th>
                  <th className="px-6 py-4 text-sm font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {memberships.length > 0 ? (
                  memberships.map((membership) => (
                    <tr key={membership._id}>
                      <td className="px-6 py-4">
                        <p className="font-semibold">
                          {membership.member?.name || "Unknown Member"}
                        </p>
                        <p className="text-xs text-muted">
                          {membership.member?.email || ""}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-sm">
                        {membership.plan?.name || "Unknown Plan"}
                      </td>

                      <td className="px-6 py-4 text-sm">
                        {new Date(membership.startDate).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-4 text-sm">
                        {new Date(membership.endDate).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            membership.status === "Active"
                              ? "bg-green-500/10 text-green-400"
                              : membership.status === "Expired"
                                ? "bg-orange-500/10 text-orange-400"
                                : "bg-gray-500/10 text-gray-400"
                          }`}
                        >
                          {membership.status}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {membership.status !== "Cancelled" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRenewMembership(membership)
                              }
                              disabled={renewalLoading}
                              className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {renewalLoading ? "Please wait..." : "Renew"}
                            </button>
                          )}

                          {membership.status === "Active" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenUpgradeModal(membership)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-primary/40 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/10"
                            >
                              <FiArrowUpRight size={15} />
                              Upgrade
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-10 text-center text-sm text-muted"
                    >
                      No memberships found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Add / Edit Plan Modal */}
        {showPlanModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
            <div className="my-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    {editingPlan ? "Edit Membership Plan" : "Add New Plan"}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Enter membership plan details below.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={savingPlan}
                  aria-label="Close modal"
                  className="text-xl text-muted hover:text-white disabled:opacity-50"
                >
                  <FiX />
                </button>
              </div>

              <form onSubmit={handleSavePlan} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="e.g. Premium Plan"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Description
                  </label>
                  <textarea
                    value={planDescription}
                    onChange={(e) => setPlanDescription(e.target.value)}
                    placeholder="Enter plan description"
                    rows={3}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Duration (Days) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={planDuration}
                      onChange={(e) => setPlanDuration(e.target.value)}
                      placeholder="30"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Price (Rs.) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={planPrice}
                      onChange={(e) => setPlanPrice(e.target.value)}
                      placeholder="5000"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Features
                  </label>
                  <textarea
                    value={planFeatures}
                    onChange={(e) => setPlanFeatures(e.target.value)}
                    placeholder="Gym access, Personal training, Locker"
                    rows={3}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                  <p className="mt-1 text-xs text-muted">
                    Separate each feature with a comma.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Status
                  </label>
                  <select
                    value={planStatus}
                    onChange={(e) =>
                      setPlanStatus(e.target.value as "Active" | "Inactive")
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                {formError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                    {formError}
                  </div>
                )}

                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    disabled={savingPlan}
                    className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold transition hover:bg-background disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingPlan}
                    className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                  >
                    {savingPlan
                      ? "Saving..."
                      : editingPlan
                        ? "Update Plan"
                        : "Save Plan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Assign Membership Modal */}
        {showAssignModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
            <div className="my-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">Assign Membership</h2>
                  <p className="mt-1 text-sm text-muted">
                    Assign an active membership plan to a member.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseAssignModal}
                  disabled={assigning}
                  aria-label="Close modal"
                  className="text-xl text-muted hover:text-white disabled:opacity-50"
                >
                  <FiX />
                </button>
              </div>

              <form onSubmit={handleAssignMembership} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Select Member *
                  </label>

                  <select
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    required
                  >
                    <option value="">Select a member</option>
                    {eligibleMembers.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name} ({member.email})
                      </option>
                    ))}
                  </select>

                  {eligibleMembers.length === 0 && (
                    <p className="mt-2 text-xs text-orange-400">
                      No eligible members available. Members with active
                      memberships cannot be assigned again.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Membership Plan *
                  </label>

                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    required
                  >
                    <option value="">Select a membership plan</option>
                    {plans
                      .filter((plan) => plan.status === "Active")
                      .map((plan) => (
                        <option key={plan._id} value={plan._id}>
                          {plan.name} — Rs.{" "}
                          {Number(plan.price).toLocaleString()} (
                          {plan.durationDays} Days)
                        </option>
                      ))}
                  </select>

                  {plans.filter((plan) => plan.status === "Active").length ===
                    0 && (
                    <p className="mt-2 text-xs text-orange-400">
                      No active plans available. Create an active plan first.
                    </p>
                  )}
                </div>

                {assignError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                    {assignError}
                  </div>
                )}

                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={handleCloseAssignModal}
                    disabled={assigning}
                    className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold transition hover:bg-background disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={assigning || !memberId || !selectedPlanId}
                    className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {assigning ? "Assigning..." : "Assign Membership"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Custom Renewal Confirmation Modal */}
        {showRenewalConfirm && pendingRenewalMembership && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (
                e.target === e.currentTarget &&
                !renewalLoading
              ) {
                handleCloseRenewalConfirm();
              }
            }}
          >
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">

              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    Confirm Membership Renewal
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Review the membership details before continuing.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseRenewalConfirm}
                  disabled={renewalLoading}
                  aria-label="Close confirmation"
                  className="text-xl text-muted transition hover:text-white disabled:opacity-50"
                >
                  <FiX />
                </button>
              </div>

              <div className="mb-5 rounded-xl border border-border bg-background p-4">
                <div className="mb-3">
                  <p className="text-xs text-muted">Member Name</p>
                  <p className="font-semibold">
                    {pendingRenewalMembership.member?.name ||
                      "Unknown Member"}
                  </p>
                </div>

                <div className="mb-3">
                  <p className="text-xs text-muted">Current Plan</p>
                  <p className="font-semibold">
                    {pendingRenewalMembership.plan?.name ||
                      "Unknown Plan"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted">
                    Current Membership End Date
                  </p>
                  <p className="font-semibold">
                    {new Date(
                      pendingRenewalMembership.endDate
                    ).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="mb-5 rounded-xl border border-orange-500/20 bg-orange-500/10 p-4">
                <p className="text-sm font-semibold text-orange-400">
                  Important Information
                </p>
                <p className="mt-2 text-sm text-muted">
                  A renewal payment request will be created. Membership
                  dates will only be extended after the full payment
                  has been recorded.
                </p>
              </div>

              {renewalError && (
                <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {renewalError}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseRenewalConfirm}
                  disabled={renewalLoading}
                  className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold transition hover:bg-background disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleConfirmRenewal}
                  disabled={renewalLoading}
                  className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {renewalLoading ? "Processing..." : "Confirm Renewal"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Renewal Payment Modal */}
        {showRenewalModal && renewalMembership && renewalPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
            <div className="my-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-6">

              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    Membership Renewal
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Record the renewal payment.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseRenewalModal}
                  disabled={renewalLoading}
                  aria-label="Close modal"
                  className="text-xl text-muted hover:text-white disabled:opacity-50"
                >
                  <FiX />
                </button>
              </div>

              <div className="mb-5 rounded-xl border border-border bg-background p-4">
                <p className="text-xs text-muted">Member</p>
                <p className="font-semibold">
                  {renewalMembership.member?.name || "Unknown Member"}
                </p>

                <p className="mt-3 text-xs text-muted">Current Plan</p>
                <p className="font-semibold">
                  {renewalMembership.plan?.name || "Unknown Plan"}
                </p>

                <p className="mt-3 text-xs text-muted">
                  Current Membership End Date
                </p>
                <p className="font-semibold">
                  {new Date(renewalMembership.endDate).toLocaleDateString()}
                </p>
              </div>

              <div className="mb-5 rounded-xl border border-primary/30 bg-primary/10 p-4">
                <p className="text-sm text-muted">Renewal Amount</p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  Rs. {renewalTotal.toLocaleString()}
                </p>

                <div className="mt-3 flex justify-between text-sm">
                  <span className="text-muted">Paid</span>
                  <span>Rs. {renewalPaid.toLocaleString()}</span>
                </div>

                <div className="mt-2 flex justify-between text-sm">
                  <span className="text-muted">Remaining</span>
                  <span className="font-semibold text-orange-400">
                    Rs. {renewalRemaining.toLocaleString()}
                  </span>
                </div>

                <p className="mt-3 text-xs text-muted">
                  Membership dates will only update after the full renewal
                  amount has been received.
                </p>
              </div>

              {isRenewalPaymentComplete ? (
                <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4">
                  <p className="font-semibold text-green-400">
                    Renewal Payment Completed
                  </p>
                  <p className="mt-1 text-sm text-green-400/80">
                    Full payment has been recorded and the membership renewal
                    has been applied.
                  </p>
                </div>
              ) : (
                <form
                  id="renewal-payment-form"
                  onSubmit={handleRecordRenewalPayment}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Payment Amount (Rs.) *
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      max={renewalRemaining}
                      step="0.01"
                      value={renewalAmount}
                      onChange={(e) => setRenewalAmount(e.target.value)}
                      required
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    />
                    <p className="mt-1 text-xs text-muted">
                      Remaining: Rs. {renewalRemaining.toLocaleString()}
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Payment Method *
                    </label>
                    <select
                      value={renewalMethod}
                      onChange={(e) =>
                        setRenewalMethod(
                          e.target.value as
                            | "Cash"
                            | "Card"
                            | "Bank Transfer"
                        )
                      }
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Transaction ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={renewalTransactionId}
                      onChange={(e) =>
                        setRenewalTransactionId(e.target.value)
                      }
                      placeholder="Enter transaction reference"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={renewalNotes}
                      onChange={(e) => setRenewalNotes(e.target.value)}
                      rows={2}
                      placeholder="Renewal payment notes"
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    />
                  </div>
                </form>
              )}

              {renewalError && (
                <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {renewalError}
                </div>
              )}

              {renewalMessage && (
                <div className="mt-4 rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
                  {renewalMessage}
                </div>
              )}

              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseRenewalModal}
                  disabled={renewalLoading}
                  className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold hover:bg-background disabled:opacity-50"
                >
                  Close
                </button>

                {!isRenewalPaymentComplete && (
                  <button
                    type="submit"
                    form="renewal-payment-form"
                    disabled={renewalLoading || !renewalAmount}
                    className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {renewalLoading ? "Recording..." : "Record Payment"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Admin Upgrade Modal */}
        {showUpgradeModal && upgradeMembership && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
            <div className="my-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-6">

              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">Upgrade Membership</h2>
                  <p className="mt-1 text-sm text-muted">
                    Admin-controlled membership upgrade.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseUpgradeModal}
                  disabled={upgradeLoading}
                  aria-label="Close modal"
                  className="text-xl text-muted hover:text-white disabled:opacity-50"
                >
                  <FiX />
                </button>
              </div>

              <div className="mb-5 rounded-xl border border-border bg-background p-4">
                <p className="text-xs text-muted">Member</p>
                <p className="font-semibold">
                  {upgradeMembership.member?.name || "Unknown Member"}
                </p>

                <p className="mt-3 text-xs text-muted">Current Plan</p>
                <p className="font-semibold">
                  {upgradeMembership.plan?.name || "Unknown Plan"}
                </p>

                <p className="mt-3 text-xs text-muted">Membership End Date</p>
                <p className="font-semibold">
                  {new Date(upgradeMembership.endDate).toLocaleDateString()}
                </p>
              </div>

              {!upgradePayment ? (
                <>
                  <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium">
                      Select Higher Plan *
                    </label>

                    <select
                      value={upgradePlanId}
                      onChange={(e) => setUpgradePlanId(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    >
                      <option value="">Select a plan</option>
                      {eligibleUpgradePlans.map((plan) => (
                        <option key={plan._id} value={plan._id}>
                          {plan.name} — Rs.{" "}
                          {Number(plan.price).toLocaleString()} (
                          {plan.durationDays} Days)
                        </option>
                      ))}
                    </select>

                    {eligibleUpgradePlans.length === 0 && (
                      <p className="mt-2 text-xs text-orange-400">
                        No higher active plans are available.
                      </p>
                    )}

                    <p className="mt-2 text-xs text-muted">
                      The backend calculates the prorated amount using
                      the remaining membership days.
                    </p>
                  </div>

                  {upgradeError && (
                    <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                      {upgradeError}
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleCloseUpgradeModal}
                      disabled={upgradeLoading}
                      className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold hover:bg-background"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleCreateUpgrade}
                      disabled={!upgradePlanId || upgradeLoading}
                      className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {upgradeLoading ? "Creating..." : "Continue to Payment"}
                    </button>
                  </div>
                </>
              ) : (
                <form
                  onSubmit={handleRecordUpgradePayment}
                  className="space-y-4"
                >
                  <div className="rounded-xl border border-primary/30 bg-primary/10 p-4">
                    <p className="text-sm text-muted">
                      Upgrade Payment Total
                    </p>
                    <p className="mt-1 text-2xl font-bold text-primary">
                      Rs. {upgradeTotal.toLocaleString()}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      The new plan is applied only after full payment
                      is recorded by an admin.
                    </p>
                  </div>

                  {isUpgradePaymentComplete ? (
                    <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4">
                      <p className="font-semibold text-green-400">
                        Payment Completed
                      </p>
                      <p className="mt-1 text-sm text-green-400/80">
                        Full payment has been recorded. The membership
                        upgrade is complete.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Payment Amount (Rs.) *
                        </label>
                        <input
                          type="number"
                          min="0.01"
                          max={Math.max(0, upgradeTotal - upgradePaid)}
                          step="0.01"
                          value={upgradeAmount}
                          onChange={(e) => setUpgradeAmount(e.target.value)}
                          required
                          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                        />
                        <p className="mt-1 text-xs text-muted">
                          Remaining: Rs.{" "}
                          {Math.max(
                            0,
                            upgradeTotal - upgradePaid
                          ).toLocaleString()}
                        </p>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Payment Method *
                        </label>
                        <select
                          value={paymentMethod}
                          onChange={(e) =>
                            setPaymentMethod(
                              e.target.value as
                                | "Cash"
                                | "Card"
                                | "Bank Transfer"
                            )
                          }
                          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                        >
                          <option value="Cash">Cash</option>
                          <option value="Card">Card</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Transaction ID (Optional)
                        </label>
                        <input
                          type="text"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="Enter transaction reference"
                          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Notes (Optional)
                        </label>
                        <textarea
                          value={paymentNotes}
                          onChange={(e) => setPaymentNotes(e.target.value)}
                          rows={2}
                          placeholder="Payment notes"
                          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                        />
                      </div>
                    </>
                  )}

                  {upgradeError && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                      {upgradeError}
                    </div>
                  )}

                  {upgradeMessage && (
                    <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
                      {upgradeMessage}
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleCloseUpgradeModal}
                      disabled={upgradeLoading}
                      className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold hover:bg-background"
                    >
                      Close
                    </button>

                    {!isUpgradePaymentComplete && (
                      <button
                        type="submit"
                        disabled={
                          upgradeLoading ||
                          !upgradeAmount ||
                          isUpgradePaymentComplete
                        }
                        className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {upgradeLoading
                          ? "Recording..."
                          : "Record Payment"}
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
