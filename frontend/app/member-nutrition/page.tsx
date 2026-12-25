
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Sidebar from "@/components/layout/Sidebar";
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
  FiTarget,
  FiCalendar,
  FiClipboard,
  FiPlus,
  FiTrash2,
  FiRefreshCw,
} from "react-icons/fi";

// API response se array safely extract karna
function getArray<T>(response: unknown, keys: string[] = []): T[] {
  if (Array.isArray(response)) {
    return response as T[];
  }

  let current: unknown = response;

  for (let i = 0; i < 4 && current; i++) {
    if (Array.isArray(current)) {
      return current as T[];
    }

    if (typeof current !== "object") {
      break;
    }

    const record = current as Record<string, unknown>;

    for (const key of keys) {
      if (Array.isArray(record[key])) {
        return record[key] as T[];
      }
    }

    current = record.data;
  }

  return [];
}

// API errors ko safely handle karna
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

// Local date ko YYYY-MM-DD format mein convert karna
function getLocalDate(): string {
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
  const [logs, setLogs] = useState<FoodLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Food log form states
  const [logDate, setLogDate] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("");
  const [foods, setFoods] = useState<ConsumedFood[]>([
    { ...emptyFood },
  ]);
  const [notes, setNotes] = useState("");

  // Plans aur food logs load karna
  const fetchData = useCallback(async () => {
    setError("");

    try {
      const [plansResponse, logsResponse] = await Promise.all([
        getMyNutritionPlans(),
        getMyFoodLogs(),
      ]);

      const planList = getArray<NutritionPlan>(plansResponse, [
        "plans",
        "nutritionPlans",
      ]);

      const logList = getArray<FoodLog>(logsResponse, [
        "logs",
        "foodLogs",
      ]);

      setPlans(planList);
      setLogs(logList);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial data fetch
 useEffect(() => {
  const timer = window.setTimeout(() => {
    setLogDate(getLocalDate());
    void fetchData();
  }, 0);

  return () => window.clearTimeout(timer);
}, [fetchData]);

  // Food field update
  const updateFood = (
    index: number,
    field: keyof ConsumedFood,
    value: string
  ) => {
    setFoods((previous) =>
      previous.map((food, i) =>
        i === index
          ? {
              ...food,
              [field]:
                field === "name" || field === "quantity"
                  ? value
                  : Number(value),
            }
          : food
      )
    );
  };

  // New food row add karna
  const addFood = () => {
    setFoods((previous) => [
      ...previous,
      { ...emptyFood },
    ]);
  };

  // Food row remove karna
  const removeFood = (index: number) => {
    setFoods((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // Food log save karna
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const validFoods = foods.filter(
      (food) => food.name.trim() && food.quantity.trim()
    );

    if (validFoods.length === 0) {
      setError("Please add at least one food item with its quantity.");
      return;
    }

    try {
      setSaving(true);

      await saveFoodLog({
        logDate,
        meals: validFoods,
        notes,
        nutritionPlan: selectedPlan || null,
      });

      setSuccess("Your daily food log has been saved successfully.");

      setFoods([{ ...emptyFood }]);
      setNotes("");

      await fetchData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Date formatting
  const formatDate = (date: string) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Active nutrition plans
  const activePlans = plans.filter(
    (plan) => plan.status === "Active"
  );

  const currentPlan = activePlans[0] || null;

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
                GYMFLOW MEMBER PORTAL
              </p>

              <h1 className="text-3xl font-bold">
                My Nutrition
              </h1>

              <p className="mt-2 text-sm text-[#9CA3AF]">
                View your trainer&apos;s nutrition plan and record your daily food.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void fetchData()}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#363D47] bg-[#252B33] px-4 py-3 text-sm font-medium hover:bg-[#303741]"
            >
              <FiRefreshCw />
              Refresh
            </button>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
              {success}
            </div>
          )}

          {/* Statistics */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <FiTarget className="text-xl text-[#22C58B]" />
              </div>

              <h2 className="text-3xl font-bold">
                {activePlans.length}
              </h2>
            </div>

            <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-[#9CA3AF]">Food Logs</p>
                <FiActivity className="text-xl text-[#F47738]" />
              </div>

              <h2 className="text-3xl font-bold">{logs.length}</h2>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-10 text-center text-[#9CA3AF]">
              Loading your nutrition information...
            </div>
          ) : (
            <>
              {/* Current nutrition plan */}
              <section className="mb-8">
                <div className="mb-5">
                  <h2 className="text-xl font-bold">
                    Current Nutrition Plan
                  </h2>

                  <p className="mt-1 text-sm text-[#9CA3AF]">
                    Nutrition targets and meals assigned by your trainer.
                  </p>
                </div>

                {!currentPlan ? (
                  <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-10 text-center">
                    <FiTarget className="mx-auto mb-3 text-3xl text-[#9CA3AF]" />

                    <h3 className="font-semibold">
                      No active nutrition plan
                    </h3>

                    <p className="mt-2 text-sm text-[#9CA3AF]">
                      Your trainer&apos;s assigned plan will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6">
                    <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="text-lg font-bold">
                          Your Daily Targets
                        </h3>

                        <p className="mt-1 text-xs text-[#9CA3AF]">
                          {formatDate(currentPlan.startDate)} –{" "}
                          {formatDate(currentPlan.endDate)}
                        </p>
                      </div>

                      <span className="w-fit rounded-full bg-green-500/15 px-3 py-1 text-xs font-semibold text-[#22C58B]">
                        {currentPlan.status}
                      </span>
                    </div>

                    {/* Daily targets */}
                    <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {[
                        {
                          label: "Calories",
                          value: currentPlan.dailyTargets?.calories ?? 0,
                          unit: "kcal",
                        },
                        {
                          label: "Protein",
                          value: currentPlan.dailyTargets?.protein ?? 0,
                          unit: "g",
                        },
                        {
                          label: "Carbs",
                          value: currentPlan.dailyTargets?.carbs ?? 0,
                          unit: "g",
                        },
                        {
                          label: "Fats",
                          value: currentPlan.dailyTargets?.fats ?? 0,
                          unit: "g",
                        },
                      ].map((target) => (
                        <div
                          key={target.label}
                          className="rounded-xl border border-[#363D47] bg-[#1D232B] p-4"
                        >
                          <p className="text-xs text-[#9CA3AF]">
                            {target.label}
                          </p>

                          <p className="mt-2 text-2xl font-bold">
                            {target.value}
                          </p>

                          <p className="mt-1 text-xs text-[#9CA3AF]">
                            {target.unit} / day
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Meals */}
                    <h3 className="mb-4 font-semibold">
                      Meal Schedule
                    </h3>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {(currentPlan.meals || []).map((meal, index) => (
                        <div
                          key={meal._id || `${meal.type}-${index}`}
                          className="rounded-xl border border-[#363D47] bg-[#1D232B] p-4"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <h4 className="font-semibold text-[#F47738]">
                              {meal.type}
                            </h4>

                            {meal.time && (
                              <span className="text-xs text-[#9CA3AF]">
                                {meal.time}
                              </span>
                            )}
                          </div>

                          {meal.foods?.length ? (
                            <div className="space-y-3">
                              {meal.foods.map((food, foodIndex) => (
                                <div
                                  key={food._id || foodIndex}
                                  className="flex justify-between gap-3 text-sm"
                                >
                                  <div>
                                    <p className="font-medium">
                                      {food.name}
                                    </p>

                                    <p className="mt-1 text-xs text-[#9CA3AF]">
                                      {food.quantity}
                                    </p>
                                  </div>

                                  <span className="whitespace-nowrap text-xs text-[#9CA3AF]">
                                    {food.calories || 0} kcal
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#9CA3AF]">
                              No food items added.
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Trainer instructions */}
                    {currentPlan.instructions && (
                      <div className="mt-5 rounded-xl border border-[#F47738]/20 bg-[#F47738]/5 p-4">
                        <h4 className="mb-2 text-sm font-semibold text-[#F47738]">
                          Trainer Instructions
                        </h4>

                        <p className="whitespace-pre-wrap text-sm leading-6 text-[#D1D5DB]">
                          {currentPlan.instructions}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Daily food log form */}
              <section className="mb-8">
                <div className="mb-5">
                  <h2 className="text-xl font-bold">Daily Food Log</h2>

                  <p className="mt-1 text-sm text-[#9CA3AF]">
                    Record the food you consumed during the day.
                  </p>
                </div>

                <form
                  onSubmit={handleSubmit}
                  className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6"
                >
                  <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Log Date
                      </label>

                      <input
                        type="date"
                        value={logDate}
                        max={getLocalDate()}
                        onChange={(event) => setLogDate(event.target.value)}
                        required
                        className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Nutrition Plan
                      </label>

                      <select
                        value={selectedPlan}
                        onChange={(event) =>
                          setSelectedPlan(event.target.value)
                        }
                        className="w-full rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                      >
                        <option value="">No plan selected</option>

                        {activePlans.map((plan) => (
                          <option key={plan._id} value={plan._id}>
                            Plan - {formatDate(plan.startDate)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Food entries */}
                  <div className="mb-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-semibold">Food Items</h3>

                      <button
                        type="button"
                        onClick={addFood}
                        className="flex items-center gap-2 text-xs font-semibold text-[#F47738] hover:text-[#ff9868]"
                      >
                        <FiPlus />
                        Add Food
                      </button>
                    </div>

                    <div className="space-y-3">
                      {foods.map((food, index) => (
                        <div
                          key={index}
                          className="rounded-xl border border-[#363D47] bg-[#1D232B] p-4"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm font-semibold">
                              Food Item {index + 1}
                            </p>

                            {foods.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeFood(index)}
                                className="text-red-400 hover:text-red-300"
                                title="Remove food"
                              >
                                <FiTrash2 />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {(
                              [
                                ["name", "Food Name", "text"],
                                ["quantity", "Quantity", "text"],
                                ["calories", "Calories (kcal)", "number"],
                                ["protein", "Protein (g)", "number"],
                                ["carbs", "Carbs (g)", "number"],
                                ["fats", "Fats (g)", "number"],
                              ] as [keyof ConsumedFood, string, string][]
                            ).map(([field, label, type]) => (
                              <div key={field}>
                                <label className="mb-2 block text-xs text-[#9CA3AF]">
                                  {label}
                                </label>

                                <input
                                  type={type}
                                  min={type === "number" ? "0" : undefined}
                                  step={type === "number" ? "any" : undefined}
                                  required={
                                    field === "name" || field === "quantity"
                                  }
                                  value={food[field]}
                                  onChange={(event) =>
                                    updateFood(index, field, event.target.value)
                                  }
                                  placeholder={label}
                                  className="w-full rounded-lg border border-[#363D47] bg-[#252B33] px-3 py-2.5 text-sm outline-none focus:border-[#F47738]"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium">
                      Daily Notes
                    </label>

                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Add optional notes about your day..."
                      className="w-full resize-y rounded-xl border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm outline-none focus:border-[#F47738]"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#F47738] px-6 py-3 text-sm font-semibold text-white hover:bg-[#e5682c] disabled:opacity-60"
                    >
                      <FiPlus />
                      {saving ? "Saving..." : "Save Food Log"}
                    </button>
                  </div>
                </form>
              </section>

              {/* Food log history */}
              <section>
                <div className="mb-5">
                  <h2 className="text-xl font-bold">Food Log History</h2>

                  <p className="mt-1 text-sm text-[#9CA3AF]">
                    Review the food entries you have submitted.
                  </p>
                </div>

                {logs.length === 0 ? (
                  <div className="rounded-2xl border border-[#363D47] bg-[#252B33] p-10 text-center">
                    <FiCalendar className="mx-auto mb-3 text-3xl text-[#9CA3AF]" />

                    <h3 className="font-semibold">No food logs yet</h3>

                    <p className="mt-2 text-sm text-[#9CA3AF]">
                      Your submitted daily food logs will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {logs.map((log) => {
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
                            <div className="flex items-center gap-3">
                              <div className="rounded-xl bg-[#F47738]/15 p-3 text-[#F47738]">
                                <FiCalendar size={20} />
                              </div>

                              <div>
                                <h3 className="font-semibold">
                                  {formatDate(log.logDate)}
                                </h3>

                                <p className="text-xs text-[#9CA3AF]">
                                  {log.meals?.length || 0} food items
                                </p>
                              </div>
                            </div>

                            <span className="rounded-full bg-[#F47738]/15 px-3 py-1.5 text-xs font-semibold text-[#F47738]">
                              {totalCalories} kcal
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {(log.meals || []).map((food, index) => (
                              <div
                                key={food._id || index}
                                className="rounded-lg border border-[#363D47] bg-[#1D232B] p-3"
                              >
                                <div className="flex justify-between gap-3">
                                  <div>
                                    <p className="text-sm font-medium">
                                      {food.name}
                                    </p>

                                    <p className="mt-1 text-xs text-[#9CA3AF]">
                                      {food.quantity}
                                    </p>
                                  </div>

                                  <p className="whitespace-nowrap text-xs text-[#9CA3AF]">
                                    {food.calories || 0} kcal
                                  </p>
                                </div>

                                <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#9CA3AF]">
                                  <span>Protein: {food.protein || 0}g</span>
                                  <span>Carbs: {food.carbs || 0}g</span>
                                  <span>Fats: {food.fats || 0}g</span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {log.notes && (
                            <div className="mt-4 border-t border-[#363D47] pt-3">
                              <p className="text-xs text-[#9CA3AF]">Notes</p>

                              <p className="mt-1 text-sm">{log.notes}</p>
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
    </div>
  );
}
