
"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import { FiMenu, FiX, FiEdit2, FiTrash2 } from "react-icons/fi";

import {
  getMembershipPlans,
  getAllMemberships,
  createMembershipPlan,
  updateMembershipPlan,
  deleteMembershipPlan,
  assignMembership,
  type MembershipPlan,
  type Membership,
} from "@/lib/membershipApi";

export default function MembershipsPage() {
  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Membership data states
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Plan modal states
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] =
    useState<MembershipPlan | null>(null);

  // Assign membership modal states
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState("");
  const [assignSuccess, setAssignSuccess] = useState("");

  // Plan form states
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

  // Fetch membership data
  const fetchMembershipData = useCallback(async () => {
    try {
      setError("");

      const [plansResponse, membershipsResponse] = await Promise.all([
        getMembershipPlans(),
        getAllMemberships(),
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

      setPlans(fetchedPlans);
      setMemberships(fetchedMemberships);
    } catch (err) {
      console.error("Membership data error:", err);
      setError("Unable to load membership data. Please try again.");
    }
  }, []);

  // Initial data loading
  useEffect(() => {
    let ignore = false;

    const loadMembershipData = async () => {
      try {
        const [plansResponse, membershipsResponse] = await Promise.all([
          getMembershipPlans(),
          getAllMemberships(),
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

        setPlans(fetchedPlans);
        setMemberships(fetchedMemberships);
      } catch (err) {
        if (ignore) return;

        console.error("Membership data error:", err);
        setError("Unable to load membership data. Please try again.");
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadMembershipData();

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

  // Open Add Plan Modal
  const handleAddPlan = () => {
    resetPlanForm();
    setShowPlanModal(true);
  };

  // Open Edit Plan Modal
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

  // Close Plan Modal
  const handleCloseModal = () => {
    if (savingPlan) return;

    setShowPlanModal(false);
    resetPlanForm();
  };

  // Create or Update Plan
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

      await fetchMembershipData();
    } catch (err: unknown) {
      console.error("Save plan error:", err);

      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setFormError(message || "Unable to save membership plan.");
    } finally {
      setSavingPlan(false);
    }
  };

  // Assign Membership to Member
  const handleAssignMembership = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setAssignError("");
    setAssignSuccess("");

    if (!memberId.trim() || !selectedPlanId) {
      setAssignError("Please enter Member ID and select a plan.");
      return;
    }

    try {
      setAssigning(true);

      await assignMembership(memberId.trim(), selectedPlanId);

      setAssignSuccess("Membership assigned successfully!");
      setShowAssignModal(false);
      setMemberId("");
      setSelectedPlanId("");

      await fetchMembershipData();
    } catch (err: unknown) {
      console.error("Assign membership error:", err);

      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setAssignError(message || "Unable to assign membership.");
    } finally {
      setAssigning(false);
    }
  };

  // Delete Plan
  const handleDeletePlan = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this membership plan?"
    );

    if (!confirmed) return;

    try {
      setDeletingPlan(id);
      setError("");

      await deleteMembershipPlan(id);
      await fetchMembershipData();
    } catch (err: unknown) {
      console.error("Delete plan error:", err);

      const message =
        (err as { response?: { data?: { message?: string } } })
          .response?.data?.message;

      setError(message || "Unable to delete membership plan.");
    } finally {
      setDeletingPlan(null);
    }
  };

  // Open Assign Modal
  const handleOpenAssignModal = () => {
    setMemberId("");
    setSelectedPlanId("");
    setAssignError("");
    setAssignSuccess("");
    setShowAssignModal(true);
  };

  // Close Assign Modal
  const handleCloseAssignModal = () => {
    if (assigning) return;

    setShowAssignModal(false);
    setMemberId("");
    setSelectedPlanId("");
    setAssignError("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Sidebar */}
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-surface px-5 lg:hidden">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="text-2xl text-foreground"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? <FiX /> : <FiMenu />}
        </button>

        <h1 className="text-lg font-bold">Memberships</h1>
      </header>

      {/* Main Content */}
      <main className="min-h-screen p-5 lg:ml-64 lg:p-8">

        {/* Page Heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            Membership Management
          </h1>

          <p className="mt-2 text-sm text-muted">
            Manage membership plans, assignments and renewals.
          </p>
        </div>

        {/* Success Message */}
        {assignSuccess && (
          <div className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
            {assignSuccess}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <p className="text-muted">Loading membership data...</p>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400">
            <p>{error}</p>

            <button
              onClick={fetchMembershipData}
              className="text-sm font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Dashboard Stats */}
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

            {/* Membership Plans Section */}
            <div className="mt-8">

              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                {/* Section Heading */}
                <div>
                  <h2 className="text-xl font-bold">
                    Membership Plans
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    View and manage all available membership plans.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3">

                  <button
                    onClick={handleOpenAssignModal}
                    className="rounded-xl border border-primary px-5 py-3 text-sm font-semibold text-primary transition hover:bg-primary/10"
                  >
                    + Assign Membership
                  </button>

                  <button
                    onClick={handleAddPlan}
                    className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    + Add New Plan
                  </button>

                </div>
              </div>

              {/* Plans Table */}
              <div className="overflow-x-auto rounded-2xl border border-border bg-surface">

                <table className="w-full min-w-175 text-left">

                  <thead className="border-b border-border bg-background">
                    <tr>
                      <th className="px-6 py-4 text-sm font-semibold">
                        Plan Name
                      </th>

                      <th className="px-6 py-4 text-sm font-semibold">
                        Duration
                      </th>

                      <th className="px-6 py-4 text-sm font-semibold">
                        Price
                      </th>

                      <th className="px-6 py-4 text-sm font-semibold">
                        Status
                      </th>

                      <th className="px-6 py-4 text-sm font-semibold">
                        Actions
                      </th>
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
                            <p className="font-semibold">
                              {plan.name}
                            </p>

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
                                onClick={() => handleEditPlan(plan)}
                                className="rounded-lg p-2 text-blue-400 transition hover:bg-blue-500/10"
                                title="Edit Plan"
                              >
                                <FiEdit2 size={17} />
                              </button>

                              <button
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
            </div>
          </>
        )}

        {/* Add / Edit Membership Plan Modal */}
        {showPlanModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">

            <div className="my-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-6">

              {/* Modal Header */}
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    {editingPlan
                      ? "Edit Membership Plan"
                      : "Add New Plan"}
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    Enter membership plan details below.
                  </p>
                </div>

                <button
                  onClick={handleCloseModal}
                  disabled={savingPlan}
                  className="text-xl text-muted hover:text-white disabled:opacity-50"
                  aria-label="Close modal"
                >
                  <FiX />
                </button>
              </div>

              {/* Plan Form */}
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
                      setPlanStatus(
                        e.target.value as "Active" | "Inactive"
                      )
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

              {/* Modal Header */}
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">
                    Assign Membership
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    Assign an active membership plan to a member.
                  </p>
                </div>

                <button
                  onClick={handleCloseAssignModal}
                  disabled={assigning}
                  className="text-xl text-muted hover:text-white disabled:opacity-50"
                  aria-label="Close modal"
                >
                  <FiX />
                </button>
              </div>

              {/* Assignment Form */}
              <form
                onSubmit={handleAssignMembership}
                className="space-y-5"
              >

                {/* Member ID */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Member ID *
                  </label>

                  <input
                    type="text"
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
                    placeholder="Enter member MongoDB ID"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                    required
                  />

                  <p className="mt-2 text-xs text-muted">
                    Enter the existing member&apos;s MongoDB ID.
                  </p>
                </div>

                {/* Membership Plan */}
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
                    <option value="">
                      Select a membership plan
                    </option>

                    {plans
                      .filter((plan) => plan.status === "Active")
                      .map((plan) => (
                        <option key={plan._id} value={plan._id}>
                          {plan.name} — Rs. {Number(plan.price).toLocaleString()} ({plan.durationDays} Days)
                        </option>
                      ))}
                  </select>

                  {plans.filter(
                    (plan) => plan.status === "Active"
                  ).length === 0 && (
                    <p className="mt-2 text-xs text-orange-400">
                      No active plans available. Please create an active plan first.
                    </p>
                  )}
                </div>

                {/* Assignment Error */}
                {assignError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                    {assignError}
                  </div>
                )}

                {/* Form Buttons */}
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
                    disabled={
                      assigning ||
                      !memberId.trim() ||
                      !selectedPlanId
                    }
                    className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {assigning ? "Assigning..." : "Assign Membership"}
                  </button>

                </div>

              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
