
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";

import {
  getMyNutritionPlans,
  getMyFoodLogs,
  saveFoodLog,
  type NutritionPlan,
  type FoodLog,
  type ConsumedFood,
} from "@/lib/nutritionApi";

import {
  FiActivity,
  FiArrowLeft,
  FiCalendar,
  FiClock,
  FiRefreshCw,
  FiTarget,
  FiPlus,
  FiTrash2,
  FiClipboard,
  FiUser,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";



function extractArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  if (!response || typeof response !== "object") {
    return [];
  }

  const result = response as Record<string, unknown>;
  const data = result.data;

  if (Array.isArray(data)) {
    return data as T[];
  }

  if (data && typeof data === "object") {
    const nestedData = (data as Record<string, unknown>).data;

    if (Array.isArray(nestedData)) {
      return nestedData as T[];
    }
  }

  return [];
}

function getId(value: string | { _id: string } | null | undefined) {
  if (!value) return "";
  return typeof value === "string" ? value : value._id;
}

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getTodayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const emptyFood: ConsumedFood = {
  name: "",
  quantity: "",
  calories: 0,
  protein: 0,
  carbs: 0,
  fats: 0,
};

export default function MemberNutritionPage() {
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [logDate, setLogDate] = useState(getTodayDate());
  const [logFoods, setLogFoods] = useState<ConsumedFood[]>([
    { ...emptyFood },
  ]);
  const [logNotes, setLogNotes] = useState("");

  const loadNutritionData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [plansResponse, logsResponse] = await Promise.all([
        getMyNutritionPlans(),
        getMyFoodLogs(),
      ]);

      const receivedPlans =
        extractArray<NutritionPlan>(plansResponse);

      const receivedLogs =
        extractArray<FoodLog>(logsResponse);

      setPlans(receivedPlans);
      setFoodLogs(receivedLogs);

      setSelectedPlanId((current) => {
        if (
          current &&
          receivedPlans.some((plan) => plan._id === current)
        ) {
          return current;
        }

        const activePlan = receivedPlans.find(
          (plan) => plan.status === "Active"
        );

        return activePlan?._id || receivedPlans[0]?._id || "";
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your nutrition information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadNutritionData();
  }, 0);

  return () => window.clearTimeout(timer);
}, [loadNutritionData]);

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan._id === selectedPlanId) || null,
    [plans, selectedPlanId]
  );

  const selectedPlanLogs = useMemo(() => {
    if (!selectedPlan) return foodLogs;

    return foodLogs.filter(
      (log) => getId(log.nutritionPlan) === selectedPlan._id
    );
  }, [foodLogs, selectedPlan]);

  const updateFood = (
    index: number,
    field: keyof ConsumedFood,
    value: string
  ) => {
    setLogFoods((previous) =>
      previous.map((food, foodIndex) => {
        if (foodIndex !== index) return food;

        if (
          field === "calories" ||
          field === "protein" ||
          field === "carbs" ||
          field === "fats"
        ) {
          return {
            ...food,
            [field]: Math.max(0, Number(value) || 0),
          };
        }

        return {
          ...food,
          [field]: value,
        };
      })
    );
  };

  const addFood = () => {
    setLogFoods((previous) => [...previous, { ...emptyFood }]);
  };

  const removeFood = (index: number) => {
    setLogFoods((previous) =>
      previous.length === 1
        ? [{ ...emptyFood }]
        : previous.filter((_, foodIndex) => foodIndex !== index)
    );
  };

  const handleSaveFoodLog = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    const cleanedFoods = logFoods
      .filter((food) => food.name.trim() && food.quantity.trim())
      .map((food) => ({
        ...food,
        name: food.name.trim(),
        quantity: food.quantity.trim(),
        calories: Number(food.calories) || 0,
        protein: Number(food.protein) || 0,
        carbs: Number(food.carbs) || 0,
        fats: Number(food.fats) || 0,
      }));

    if (cleanedFoods.length === 0) {
      setError("Please enter at least one food item and its quantity.");
      setSuccess("");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await saveFoodLog({
        logDate,
        meals: cleanedFoods,
        notes: logNotes.trim(),
        nutritionPlan: selectedPlan?._id || null,
      });

      setSuccess("Your food log has been saved successfully.");
      setLogFoods([{ ...emptyFood }]);
      setLogNotes("");

      const logsResponse = await getMyFoodLogs();
      setFoodLogs(extractArray<FoodLog>(logsResponse));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your food log."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#15191F] px-4 text-white">
        <div className="text-center">
          <div className="mx-auto h-11 w-11 animate-spin rounded-full border-4 border-[#363D47] border-t-[#F47738]" />
          <p className="mt-4 text-sm text-[#9CA3AF]">
            Loading your nutrition plan...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#15191F] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#303741] pb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              aria-label="Back to dashboard"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#363D47] bg-[#252B33] text-[#9CA3AF] transition hover:border-[#F47738] hover:text-[#F47738]"
            >
              <FiArrowLeft size={19} />
            </Link>

            <div>
              <p className="text-xs font-black tracking-[0.2em] text-[#F47738]">
                GYMFLOW
              </p>
              <h1 className="mt-1 text-2xl font-black sm:text-3xl">
                My Nutrition
              </h1>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Your trainer-assigned nutrition plans and food logs.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadNutritionData()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#363D47] bg-[#252B33] px-4 py-3 text-sm font-semibold text-[#D1D5DB] transition hover:border-[#F47738] hover:text-[#F47738] disabled:opacity-50"
          >
            <FiRefreshCw />
            Refresh
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
          >
            <FiAlertCircle className="mt-0.5 shrink-0" size={18} />
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300"
          >
            <FiCheckCircle className="mt-0.5 shrink-0" size={18} />
            {success}
          </div>
        )}

        {/* No plan state */}
        {plans.length === 0 ? (
          <section className="rounded-2xl border border-[#363D47] bg-[#252B33] px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F47738]/10 text-[#F47738]">
              <FiActivity size={30} />
            </div>

            <h2 className="mt-5 text-xl font-bold">
              No Nutrition Plan Yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#9CA3AF]">
              Your trainer hasn&apos;t assigned a nutrition plan yet.
              Once your trainer assigns one, its meals, daily targets
              and instructions will appear here.
            </p>

            <Link
              href="/dashboard"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F47738] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#e5682c]"
            >
              Back to Dashboard
            </Link>
          </section>
        ) : (
          <>
            {/* Plan selector */}
            <section className="mb-6 rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
              <div className="mb-3 flex items-center gap-2">
                <FiClipboard className="text-[#F47738]" />
                <h2 className="font-bold">Your Assigned Plans</h2>
              </div>

              <select
                value={selectedPlanId}
                onChange={(event) => setSelectedPlanId(event.target.value)}
                className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
              >
                {plans.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {formatDate(plan.startDate)} –{" "}
                    {formatDate(plan.endDate)} ({plan.status})
                  </option>
                ))}
              </select>
            </section>

            {selectedPlan && (
              <>
                {/* Plan overview */}
                <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F47738]/10 text-[#F47738]">
                        <FiUser size={20} />
                      </div>
                      <div>
                        <p className="text-xs text-[#9CA3AF]">
                          Assigned by
                        </p>
                        <p className="mt-1 font-bold">
                          {typeof selectedPlan.trainer === "object"
                            ? selectedPlan.trainer?.fullName || "Trainer"
                            : "Your Trainer"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                        <FiCalendar size={20} />
                      </div>
                      <div>
                        <p className="text-xs text-[#9CA3AF]">
                          Plan duration
                        </p>
                        <p className="mt-1 text-sm font-bold">
                          {formatDate(selectedPlan.startDate)}
                        </p>
                        <p className="text-xs text-[#9CA3AF]">
                          to {formatDate(selectedPlan.endDate)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400">
                        <FiActivity size={20} />
                      </div>
                      <div>
                        <p className="text-xs text-[#9CA3AF]">
                          Plan status
                        </p>
                        <p className="mt-1 font-bold">
                          {selectedPlan.status}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Daily targets */}
                <section className="mb-7">
                  <div className="mb-4 flex items-center gap-2">
                    <FiTarget className="text-[#F47738]" size={20} />
                    <h2 className="text-xl font-bold">
                      Daily Targets
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                      {
                        label: "Calories",
                        value: selectedPlan.dailyTargets?.calories,
                        unit: "kcal",
                      },
                      {
                        label: "Protein",
                        value: selectedPlan.dailyTargets?.protein,
                        unit: "g",
                      },
                      {
                        label: "Carbs",
                        value: selectedPlan.dailyTargets?.carbs,
                        unit: "g",
                      },
                      {
                        label: "Fats",
                        value: selectedPlan.dailyTargets?.fats,
                        unit: "g",
                      },
                    ].map((target) => (
                      <div
                        key={target.label}
                        className="rounded-2xl border border-[#363D47] bg-[#252B33] p-4 sm:p-5"
                      >
                        <p className="text-xs font-medium text-[#9CA3AF]">
                          {target.label}
                        </p>
                        <p className="mt-2 text-2xl font-black text-[#F47738]">
                          {target.value ?? 0}
                          <span className="ml-1 text-xs font-semibold text-[#9CA3AF]">
                            {target.unit}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Meals */}
                <section className="mb-7">
                  <div className="mb-4 flex items-center gap-2">
                    <FiClock className="text-[#F47738]" size={20} />
                    <h2 className="text-xl font-bold">
                      Complete Meal Plan
                    </h2>
                  </div>

                  {!selectedPlan.meals?.length ? (
                    <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-8 text-center text-sm text-[#9CA3AF]">
                      No meals have been added to this plan yet.
                    </div>
                  ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                      {selectedPlan.meals.map((meal, index) => (
                        <div
                          key={meal._id || `${meal.type}-${index}`}
                          className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5"
                        >
                          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#363D47] pb-3">
                            <h3 className="text-lg font-bold text-[#F47738]">
                              {meal.type}
                            </h3>

                            {meal.time && (
                              <span className="flex items-center gap-1.5 rounded-lg bg-[#1D232B] px-3 py-1.5 text-xs text-[#D1D5DB]">
                                <FiClock size={13} />
                                {meal.time}
                              </span>
                            )}
                          </div>

                          {!meal.foods?.length ? (
                            <p className="text-sm text-[#9CA3AF]">
                              No food items added.
                            </p>
                          ) : (
                            <div className="space-y-3">
                              {meal.foods.map((food, foodIndex) => (
                                <div
                                  key={
                                    food._id ||
                                    `${meal.type}-food-${foodIndex}`
                                  }
                                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#1D232B] p-3"
                                >
                                  <div className="min-w-0">
                                    <p className="font-semibold">
                                      {food.name}
                                    </p>
                                    <p className="mt-1 text-xs text-[#9CA3AF]">
                                      Quantity: {food.quantity}
                                    </p>
                                  </div>

                                  <span className="shrink-0 rounded-lg bg-[#F47738]/10 px-3 py-2 text-xs font-bold text-[#F47738]">
                                    {food.calories || 0} kcal
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Trainer instructions */}
                <section className="mb-7 rounded-2xl border border-[#F47738]/20 bg-[#F47738]/5 p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <FiClipboard className="text-[#F47738]" size={19} />
                    <h2 className="font-bold">Trainer Instructions</h2>
                  </div>

                  {selectedPlan.instructions?.trim() ? (
                    <p className="whitespace-pre-wrap text-sm leading-7 text-[#D1D5DB]">
                      {selectedPlan.instructions}
                    </p>
                  ) : (
                    <p className="text-sm text-[#9CA3AF]">
                      No additional instructions provided by your trainer.
                    </p>
                  )}
                </section>
              </>
            )}

            {/* Food log form */}
            <section className="mb-7 rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="text-xl font-bold">
                  My Daily Food Log
                </h2>
                <p className="mt-1 text-sm text-[#9CA3AF]">
                  Record the food items you have consumed.
                </p>
              </div>

              <form onSubmit={handleSaveFoodLog} className="space-y-5">
                <div>
                  <label
                    htmlFor="logDate"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Log date
                  </label>

                  <input
                    id="logDate"
                    type="date"
                    value={logDate}
                    onChange={(event) => setLogDate(event.target.value)}
                    required
                    className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738] sm:max-w-xs"
                  />
                </div>

                <div className="space-y-3">
                  {logFoods.map((food, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-[#363D47] bg-[#1D232B] p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-bold">
                          Food item {index + 1}
                        </p>

                        <button
                          type="button"
                          onClick={() => removeFood(index)}
                          aria-label={`Remove food item ${index + 1}`}
                          className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs text-[#9CA3AF]">
                            Food name
                          </label>
                          <input
                            type="text"
                            value={food.name}
                            onChange={(event) =>
                              updateFood(index, "name", event.target.value)
                            }
                            placeholder="Food name"
                            className="w-full rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2.5 text-sm outline-none focus:border-[#F47738]"
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs text-[#9CA3AF]">
                            Quantity
                          </label>
                          <input
                            type="text"
                            value={food.quantity}
                            onChange={(event) =>
                              updateFood(index, "quantity", event.target.value)
                            }
                            placeholder="e.g. 1 serving"
                            className="w-full rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2.5 text-sm outline-none focus:border-[#F47738]"
                          />
                        </div>

                        {(
                          [
                            ["calories", "Calories (kcal)"],
                            ["protein", "Protein (g)"],
                            ["carbs", "Carbs (g)"],
                            ["fats", "Fats (g)"],
                          ] as const
                        ).map(([field, label]) => (
                          <div key={field}>
                            <label className="mb-1.5 block text-xs text-[#9CA3AF]">
                              {label}
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={food[field]}
                              onChange={(event) =>
                                updateFood(index, field, event.target.value)
                              }
                              className="w-full rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2.5 text-sm outline-none focus:border-[#F47738]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addFood}
                  className="flex items-center gap-2 rounded-xl border border-[#F47738]/30 bg-[#F47738]/10 px-4 py-2.5 text-sm font-semibold text-[#F47738] transition hover:bg-[#F47738]/20"
                >
                  <FiPlus size={16} />
                  Add Food Item
                </button>

                <div>
                  <label
                    htmlFor="logNotes"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Notes (optional)
                  </label>

                  <textarea
                    id="logNotes"
                    rows={3}
                    value={logNotes}
                    onChange={(event) => setLogNotes(event.target.value)}
                    placeholder="Add any notes about your food log..."
                    className="w-full resize-y rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F47738] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#e5682c] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  <FiCheckCircle size={17} />
                  {saving ? "Saving..." : "Save Food Log"}
                </button>
              </form>
            </section>

            {/* Previous food logs */}
            <section className="mb-8">
              <div className="mb-4 flex items-center gap-2">
                <FiCalendar className="text-[#F47738]" size={20} />
                <h2 className="text-xl font-bold">
                  Previous Food Logs
                </h2>
              </div>

              {selectedPlanLogs.length === 0 ? (
                <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-8 text-center">
                  <p className="font-semibold">No food logs yet</p>
                  <p className="mt-2 text-sm text-[#9CA3AF]">
                    Your saved food logs will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedPlanLogs.map((log) => {
                    const totalCalories = (log.meals || []).reduce(
                      (total, food) => total + (food.calories || 0),
                      0
                    );

                    return (
                      <div
                        key={log._id}
                        className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5"
                      >
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="font-bold">
                              {formatDate(log.logDate)}
                            </h3>
                            <p className="mt-1 text-xs text-[#9CA3AF]">
                              {log.meals?.length || 0} food items recorded
                            </p>
                          </div>

                          <span className="rounded-xl bg-[#F47738]/10 px-3 py-2 text-xs font-bold text-[#F47738]">
                            {totalCalories} kcal recorded
                          </span>
                        </div>

                        <div className="space-y-2">
                          {(log.meals || []).map((food, index) => (
                            <div
                              key={food._id || index}
                              className="flex flex-wrap items-center justify-between gap-2 border-t border-[#363D47] pt-2 text-sm"
                            >
                              <div>
                                <span className="font-medium">
                                  {food.name}
                                </span>
                                <span className="ml-2 text-xs text-[#9CA3AF]">
                                  {food.quantity}
                                </span>
                              </div>

                              <span className="text-xs text-[#9CA3AF]">
                                {food.calories || 0} kcal
                              </span>
                            </div>
                          ))}
                        </div>

                        {log.notes && (
                          <div className="mt-4 border-t border-[#363D47] pt-3">
                            <p className="text-xs font-semibold text-[#9CA3AF]">
                              Notes
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-[#D1D5DB]">
                              {log.notes}
                            </p>
                          </div>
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
  );
}
