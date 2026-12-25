
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Sidebar from "@/components/layout/Sidebar";
import {
  getAssignedNutritionMembers,
  getTrainerNutritionPlans,
  getMemberFoodLogs,
  createNutritionPlan,
  updateNutritionPlan,
  type NutritionMember,
  type NutritionPlan,
  type NutritionMeal,
  type PlannedFood,
  type DailyTargets,
  type FoodLog,
  type ConsumedFood,
} from "@/lib/nutritionApi";

import {
  FiActivity,
  FiUsers,
  FiPlus,
  FiEdit2,
  FiEye,
  FiX,
  FiTrash2,
  FiTarget,
  FiCalendar,
  FiClipboard,
  FiRefreshCw,
} from "react-icons/fi";

// API response se array safely nikalne ke liye helper
function getArray<T>(response: unknown, keys: string[] = []): T[] {
  let current = response as Record<string, unknown> | null;

  if (Array.isArray(response)) return response as T[];

  for (let i = 0; i < 3 && current; i++) {
    for (const key of keys) {
      if (Array.isArray(current[key])) {
        return current[key] as T[];
      }
    }

    const next = current.data;
    if (Array.isArray(next)) return next as T[];
    current = next as Record<string, unknown> | null;
  }

  return [];
}

// API responses se readable error message
function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    err.response?.data?.message ||
    err.message ||
    "Something went wrong. Please try again."
  );
}

// Default meal structure
const defaultMeals: NutritionMeal[] = [
  { type: "Breakfast", time: "", foods: [] },
  { type: "Lunch", time: "", foods: [] },
  { type: "Dinner", time: "", foods: [] },
  { type: "Snacks", time: "", foods: [] },
];

const emptyTargets: DailyTargets = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fats: 0,
};

export default function NutritionPage() {
  const [members, setMembers] = useState<NutritionMember[]>([]);
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<NutritionPlan | null>(null);

  const [selectedMember, setSelectedMember] =
    useState<NutritionMember | null>(null);

  const [showLogsModal, setShowLogsModal] = useState(false);
  const [memberLogs, setMemberLogs] = useState<FoodLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Nutrition plan form state
  const [memberId, setMemberId] = useState("");
  const [dailyTargets, setDailyTargets] =
    useState<DailyTargets>(emptyTargets);
  const [meals, setMeals] = useState<NutritionMeal[]>(defaultMeals);
  const [instructions, setInstructions] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Members aur plans load karna
  const fetchData = useCallback(async () => {
    setError("");

    try {
      const [membersResponse, plansResponse] = await Promise.all([
        getAssignedNutritionMembers(),
        getTrainerNutritionPlans(),
      ]);

      setMembers(
        getArray<NutritionMember>(membersResponse, ["members", "data"])
      );

      setPlans(
        getArray<NutritionPlan>(plansResponse, ["plans", "nutritionPlans"])
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void fetchData();
  }, 0);

  return () => {
    window.clearTimeout(timer);
  };
}, [fetchData]);

  // Form reset
  const resetForm = () => {
    setMemberId("");
    setDailyTargets(emptyTargets);
    setMeals(defaultMeals.map((meal) => ({ ...meal, foods: [] })));
    setInstructions("");
    setStartDate("");
    setEndDate("");
    setEditingPlan(null);
  };

  // New plan modal
  const openCreateModal = (member?: NutritionMember) => {
    resetForm();

    if (member) {
      setMemberId(member._id);
    }

    setShowPlanModal(true);
  };

  // Existing plan edit modal
  const openEditModal = (plan: NutritionPlan) => {
    const planMember =
      typeof plan.member === "string" ? plan.member : plan.member._id;

    setEditingPlan(plan);
    setMemberId(planMember);
    setDailyTargets({ ...plan.dailyTargets });
    setMeals(
      plan.meals?.length
        ? plan.meals.map((meal) => ({
            ...meal,
            foods: meal.foods.map((food) => ({ ...food })),
          }))
        : defaultMeals
    );
    setInstructions(plan.instructions || "");
    setStartDate(plan.startDate?.slice(0, 10) || "");
    setEndDate(plan.endDate?.slice(0, 10) || "");
    setShowPlanModal(true);
  };

  // Daily target update
  const updateTarget = (field: keyof DailyTargets, value: string) => {
    setDailyTargets((previous) => ({
      ...previous,
      [field]: Number(value),
    }));
  };

  // Meal time update
  const updateMealTime = (index: number, value: string) => {
    setMeals((previous) =>
      previous.map((meal, i) =>
        i === index ? { ...meal, time: value } : meal
      )
    );
  };

  // Food item update
  const updateFood = (
    mealIndex: number,
    foodIndex: number,
    field: keyof PlannedFood,
    value: string
  ) => {
    setMeals((previous) =>
      previous.map((meal, i) => {
        if (i !== mealIndex) return meal;

        return {
          ...meal,
          foods: meal.foods.map((food, j) => {
            if (j !== foodIndex) return food;

            return {
              ...food,
              [field]: field === "calories" ? Number(value) : value,
            };
          }),
        };
      })
    );
  };

  // Meal mein new food add karna
  const addFood = (mealIndex: number) => {
    setMeals((previous) =>
      previous.map((meal, i) =>
        i === mealIndex
          ? {
              ...meal,
              foods: [
                ...meal.foods,
                { name: "", quantity: "", calories: 0 },
              ],
            }
          : meal
      )
    );
  };

  // Food item remove karna
  const removeFood = (mealIndex: number, foodIndex: number) => {
    setMeals((previous) =>
      previous.map((meal, i) =>
        i === mealIndex
          ? {
              ...meal,
              foods: meal.foods.filter((_, j) => j !== foodIndex),
            }
          : meal
      )
    );
  };

  // Nutrition plan save/update
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!memberId) {
      setError("Please select a member.");
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      setError("End date cannot be earlier than start date.");
      return;
    }

    const cleanedMeals = meals.map((meal) => ({
      ...meal,
      foods: meal.foods.filter(
        (food) => food.name.trim() && food.quantity.trim()
      ),
    }));

    const planData = {
      member: memberId,
      dailyTargets,
      meals: cleanedMeals,
      instructions,
      startDate,
      endDate,
    };

    try {
      setSaving(true);

      if (editingPlan) {
        await updateNutritionPlan(editingPlan._id, planData);
        setSuccess("Nutrition plan updated successfully.");
      } else {
        await createNutritionPlan(planData);
        setSuccess("Nutrition plan created successfully.");
      }

      setShowPlanModal(false);
      resetForm();
      await fetchData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Member food logs open karna
  const openMemberLogs = async (member: NutritionMember) => {
    setSelectedMember(member);
    setShowLogsModal(true);
    setLogsLoading(true);
    setMemberLogs([]);
    setError("");

    try {
      const response = await getMemberFoodLogs(member._id);

      setMemberLogs(
        getArray<FoodLog>(response, ["logs", "foodLogs"])
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLogsLoading(false);
    }
  };

  const getMemberName = (member: NutritionMember | string) => {
    return typeof member === "string" ? "Member" : member.name;
  };

  const activePlans = plans.filter((plan) => plan.status === "Active").length;

  const formatDate = (date: string) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-[#15191F] text-[#F4F5F7]">
      <Sidebar
  sidebarOpen={sidebarOpen}
  setSidebarOpen={setSidebarOpen}
/>

      <main className="min-h-screen px-4 py-6 sm:px-6 lg:ml-64 lg:px-8">
        <div className="mx-auto max-w-7xl">

          {/* Page heading */}
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-2 text-sm font-medium text-[#F47738]">
                GYM MANAGEMENT
              </p>
              <h1 className="text-3xl font-bold">Nutrition Management</h1>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Create nutrition plans and monitor your assigned members.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => void fetchData()}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#363D47] bg-[#252B33] px-4 py-3 text-sm font-medium hover:bg-[#303741]"
              >
                <FiRefreshCw />
                Refresh
              </button>

              <button
                onClick={() => openCreateModal()}
                disabled={members.length === 0}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#F47738] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#e5682c] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiPlus />
                Create Plan
              </button>
            </div>
          </div>

          {/* Error and success messages */}
          {error && (
            <div className="mb-5 flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              <span>{error}</span>
              <button onClick={() => setError("")}>
                <FiX />
              </button>
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-center justify-between rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
              <span>{success}</span>
              <button onClick={() => setSuccess("")}>
                <FiX />
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-[#9CA3AF]">Assigned Members</p>
                <FiUsers className="text-xl text-[#F47738]" />
              </div>
              <h2 className="text-3xl font-bold">{members.length}</h2>
            </div>

            <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-[#9CA3AF]">Total Plans</p>
                <FiClipboard className="text-xl text-[#F47738]" />
              </div>
              <h2 className="text-3xl font-bold">{plans.length}</h2>
            </div>

            <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-[#9CA3AF]">Active Plans</p>
                <FiActivity className="text-xl text-[#22C58B]" />
              </div>
              <h2 className="text-3xl font-bold">{activePlans}</h2>
            </div>
          </div>

          {/* Assigned members */}
          <section className="mb-8">
            <div className="mb-5">
              <h2 className="text-xl font-bold">Assigned Members</h2>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Only members assigned to you can receive nutrition plans.
              </p>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-10 text-center text-[#9CA3AF]">
                Loading members...
              </div>
            ) : members.length === 0 ? (
              <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-10 text-center">
                <FiUsers className="mx-auto mb-3 text-3xl text-[#9CA3AF]" />
                <h3 className="font-semibold">No assigned members</h3>
                <p className="mt-2 text-sm text-[#9CA3AF]">
                  Members assigned to you will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {members.map((member) => (
                  <div
                    key={member._id}
                    className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5"
                  >
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F47738]/15 text-lg font-bold text-[#F47738]">
                        {member.name?.charAt(0)?.toUpperCase() || "M"}
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-semibold">
                          {member.name}
                        </h3>
                        <p className="truncate text-xs text-[#9CA3AF]">
                          {member.email}
                        </p>
                      </div>
                    </div>

                    <p className="mb-4 text-sm text-[#9CA3AF]">
                      {member.phone || "No phone number"}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => openCreateModal(member)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#F47738] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#e5682c]"
                      >
                        <FiPlus />
                        Create Plan
                      </button>

                      <button
                        onClick={() => void openMemberLogs(member)}
                        className="flex items-center justify-center gap-2 rounded-lg border border-[#363D47] px-3 py-2.5 text-sm hover:bg-[#303741]"
                      >
                        <FiEye />
                        Logs
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Nutrition plans table */}
          <section>
            <div className="mb-5">
              <h2 className="text-xl font-bold">Nutrition Plans</h2>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                View and update nutrition plans created for your members.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#363D47] bg-[#252B33]">
              {loading ? (
                <p className="p-8 text-center text-[#9CA3AF]">
                  Loading plans...
                </p>
              ) : plans.length === 0 ? (
                <div className="p-10 text-center">
                  <FiTarget className="mx-auto mb-3 text-3xl text-[#9CA3AF]" />
                  <h3 className="font-semibold">No nutrition plans yet</h3>
                  <p className="mt-2 text-sm text-[#9CA3AF]">
                    Create a plan for one of your assigned members.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-187.5 text-left text-sm">
                    <thead className="border-b border-[#363D47] bg-[#1D232B] text-[#9CA3AF]">
                      <tr>
                        <th className="px-5 py-4 font-medium">Member</th>
                        <th className="px-5 py-4 font-medium">Daily Calories</th>
                        <th className="px-5 py-4 font-medium">Start Date</th>
                        <th className="px-5 py-4 font-medium">End Date</th>
                        <th className="px-5 py-4 font-medium">Status</th>
                        <th className="px-5 py-4 text-right font-medium">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {plans.map((plan) => (
                        <tr
                          key={plan._id}
                          className="border-b border-[#363D47] last:border-0"
                        >
                          <td className="px-5 py-4 font-medium">
                            {getMemberName(plan.member)}
                          </td>

                          <td className="px-5 py-4">
                            {plan.dailyTargets?.calories ?? 0} kcal
                          </td>

                          <td className="px-5 py-4 text-[#9CA3AF]">
                            {formatDate(plan.startDate)}
                          </td>

                          <td className="px-5 py-4 text-[#9CA3AF]">
                            {formatDate(plan.endDate)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                plan.status === "Active"
                                  ? "bg-green-500/15 text-[#22C58B]"
                                  : plan.status === "Completed"
                                    ? "bg-blue-500/15 text-blue-300"
                                    : "bg-red-500/15 text-red-300"
                              }`}
                            >
                              {plan.status}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end">
                              <button
                                onClick={() => openEditModal(plan)}
                                className="flex items-center gap-2 rounded-lg border border-[#363D47] px-3 py-2 text-xs hover:border-[#F47738] hover:text-[#F47738]"
                              >
                                <FiEdit2 />
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Create / Edit Nutrition Plan Modal */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-8">
          <div className="my-auto w-full max-w-3xl rounded-2xl border border-[#363D47] bg-[#252B33] shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between rounded-t-2xl border-b border-[#363D47] bg-[#252B33] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold">
                  {editingPlan ? "Edit Nutrition Plan" : "Create Nutrition Plan"}
                </h2>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Enter the targets and meal details provided for this member.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowPlanModal(false);
                  resetForm();
                }}
                className="rounded-lg p-2 text-[#9CA3AF] hover:bg-[#363D47] hover:text-white"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              {/* Member selection */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Select Member
                </label>

                <select
                  value={memberId}
                  onChange={(event) => setMemberId(event.target.value)}
                  required
                  disabled={!!editingPlan}
                  className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738] disabled:opacity-60"
                >
                  <option value="">Choose assigned member</option>
                  {members.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name} — {member.email}
                    </option>
                  ))}
                </select>
              </div>

              {/* Daily targets */}
              <div>
                <h3 className="mb-3 font-semibold">Daily Nutrition Targets</h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {(
                    [
                      ["calories", "Calories (kcal)"],
                      ["protein", "Protein (g)"],
                      ["carbs", "Carbs (g)"],
                      ["fats", "Fats (g)"],
                    ] as [keyof DailyTargets, string][]
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="mb-2 block text-xs text-[#9CA3AF]">
                        {label}
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={dailyTargets[field]}
                        onChange={(event) =>
                          updateTarget(field, event.target.value)
                        }
                        required
                        className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Plan dates */}
              <div>
                <h3 className="mb-3 font-semibold">Plan Duration</h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs text-[#9CA3AF]">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(event) => setStartDate(event.target.value)}
                      required
                      className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-[#9CA3AF]">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(event) => setEndDate(event.target.value)}
                      required
                      className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                    />
                  </div>
                </div>
              </div>

              {/* Meals */}
              <div>
                <h3 className="mb-3 font-semibold">Meal Plan</h3>

                <div className="space-y-4">
                  {meals.map((meal, mealIndex) => (
                    <div
                      key={meal.type}
                      className="rounded-xl border border-[#363D47] bg-[#1D232B] p-4"
                    >
                      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <h4 className="font-semibold text-[#F47738]">
                          {meal.type}
                        </h4>

                        <input
                          type="time"
                          value={meal.time || ""}
                          onChange={(event) =>
                            updateMealTime(mealIndex, event.target.value)
                          }
                          className="rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2 text-sm outline-none focus:border-[#F47738]"
                        />
                      </div>

                      {meal.foods.map((food, foodIndex) => (
                        <div
                          key={food._id || `${meal.type}-${foodIndex}`}
                          className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_110px_40px]"
                        >
                          <input
                            type="text"
                            placeholder="Food name"
                            value={food.name}
                            onChange={(event) =>
                              updateFood(
                                mealIndex,
                                foodIndex,
                                "name",
                                event.target.value
                              )
                            }
                            className="min-w-0 rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2.5 text-sm outline-none focus:border-[#F47738]"
                          />

                          <input
                            type="text"
                            placeholder="Quantity"
                            value={food.quantity}
                            onChange={(event) =>
                              updateFood(
                                mealIndex,
                                foodIndex,
                                "quantity",
                                event.target.value
                              )
                            }
                            className="min-w-0 rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2.5 text-sm outline-none focus:border-[#F47738]"
                          />

                          <input
                            type="number"
                            min="0"
                            placeholder="Calories"
                            value={food.calories}
                            onChange={(event) =>
                              updateFood(
                                mealIndex,
                                foodIndex,
                                "calories",
                                event.target.value
                              )
                            }
                            className="min-w-0 rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2.5 text-sm outline-none focus:border-[#F47738]"
                          />

                          <button
                            type="button"
                            onClick={() => removeFood(mealIndex, foodIndex)}
                            className="flex items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"
                            title="Remove food"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => addFood(mealIndex)}
                        className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#F47738] hover:text-[#ff9868]"
                      >
                        <FiPlus />
                        Add Food Item
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructions */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Trainer Instructions
                </label>

                <textarea
                  rows={4}
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder="Enter instructions for the member..."
                  className="w-full resize-y rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#363D47] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowPlanModal(false);
                    resetForm();
                  }}
                  className="rounded-xl border border-[#363D47] px-5 py-3 text-sm font-semibold hover:bg-[#303741]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#F47738] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e5682c] disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingPlan
                      ? "Update Plan"
                      : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member food logs modal */}
      {showLogsModal && selectedMember && (
        <div className="fixed inset-0 z-60 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-8">
          <div className="my-auto w-full max-w-3xl rounded-2xl border border-[#363D47] bg-[#252B33]">
            <div className="flex items-center justify-between border-b border-[#363D47] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold">Food Logs</h2>
                <p className="mt-1 text-sm text-[#9CA3AF]">
                  {selectedMember.name}
                </p>
              </div>

              <button
                onClick={() => setShowLogsModal(false)}
                className="rounded-lg p-2 text-[#9CA3AF] hover:bg-[#363D47] hover:text-white"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-6">
              {logsLoading ? (
                <p className="py-8 text-center text-[#9CA3AF]">
                  Loading food logs...
                </p>
              ) : memberLogs.length === 0 ? (
                <div className="py-10 text-center">
                  <FiCalendar className="mx-auto mb-3 text-3xl text-[#9CA3AF]" />
                  <p className="font-semibold">No food logs found</p>
                  <p className="mt-2 text-sm text-[#9CA3AF]">
                    This member has not submitted any food logs yet.
                  </p>
                </div>
              ) : (
                memberLogs.map((log) => {
                  const totalCalories = (log.meals || []).reduce(
                    (total, food) => total + (food.calories || 0),
                    0
                  );

                  return (
                    <div
                      key={log._id}
                      className="rounded-xl border border-[#363D47] bg-[#1D232B] p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold">
                          {formatDate(log.logDate)}
                        </h3>
                        <span className="rounded-full bg-[#F47738]/15 px-3 py-1 text-xs font-semibold text-[#F47738]">
                          {totalCalories} kcal
                        </span>
                      </div>

                      <div className="space-y-2">
                        {(log.meals || []).map((food: ConsumedFood, index) => (
                          <div
                            key={food._id || index}
                            className="flex flex-wrap justify-between gap-2 text-sm"
                          >
                            <span>
                              {food.name}{" "}
                              <span className="text-[#9CA3AF]">
                                ({food.quantity})
                              </span>
                            </span>
                            <span className="text-[#9CA3AF]">
                              {food.calories || 0} kcal
                            </span>
                          </div>
                        ))}
                      </div>

                      {log.notes && (
                        <div className="mt-3 border-t border-[#363D47] pt-3">
                          <p className="text-xs text-[#9CA3AF]">Member Notes</p>
                          <p className="mt-1 text-sm">{log.notes}</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
