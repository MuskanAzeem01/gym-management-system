
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  FiActivity,
  FiCalendar,
  FiClock,
  FiRefreshCw,
  FiTarget,
  FiCoffee,
  FiPlus,
  FiCheckCircle,
  FiAlertCircle,
  FiXCircle,
  FiBookOpen,
} from "react-icons/fi";

import Sidebar from "@/components/layout/Sidebar";

import {
  type NutritionPlan,
  type FoodLog,
  type ConsumedFood,
  getMyNutritionPlans,
  getMyFoodLogs,
  saveFoodLog,
} from "@/lib/nutritionApi";

const emptyFood: ConsumedFood = {
  name: "",
  quantity: "",
  calories: 0,
  protein: 0,
  carbs: 0,
  fats: 0,
};

// Safely extract arrays from API responses.
function extractArray<T>(response: unknown, keys: string[]): T[] {
  if (Array.isArray(response)) return response as T[];

  if (typeof response === "object" && response !== null) {
    const result = response as Record<string, unknown>;

    for (const key of keys) {
      if (Array.isArray(result[key])) {
        return result[key] as T[];
      }
    }

    if (typeof result.data === "object" && result.data !== null) {
      const nested = result.data as Record<string, unknown>;

      for (const key of keys) {
        if (Array.isArray(nested[key])) {
          return nested[key] as T[];
        }
      }
    }
  }

  return [];
}

export default function MemberNutritionPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [logs, setLogs] = useState<FoodLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [logDate, setLogDate] = useState("");

  const [selectedPlan, setSelectedPlan] = useState("");
  const [foods, setFoods] = useState<ConsumedFood[]>([
    { ...emptyFood },
  ]);
  const [notes, setNotes] = useState("");

  const formatDate = (date: string) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const fetchNutritionData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [planResponse, logResponse] = await Promise.all([
        getMyNutritionPlans(),
        getMyFoodLogs(),
      ]);

      const fetchedPlans = extractArray<NutritionPlan>(
        planResponse,
        ["plans", "nutritionPlans"]
      );

      const fetchedLogs = extractArray<FoodLog>(
        logResponse,
        ["logs", "foodLogs"]
      );

      setPlans(fetchedPlans);
      setLogs(fetchedLogs);

      const activePlan = fetchedPlans.find(
        (plan) => plan.status === "Active"
      );

      setSelectedPlan(activePlan?._id || "");
    } catch {
      setError("Unable to load nutrition details. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

 useEffect(() => {
  const timer = window.setTimeout(() => {
    setLogDate(new Date().toISOString().slice(0, 10));
    void fetchNutritionData();
  }, 0);

  return () => window.clearTimeout(timer);
}, [fetchNutritionData]);

  const activePlans = plans.filter(
    (plan) => plan.status === "Active"
  );

  const currentPlan =
    activePlans[0] || plans[0] || null;

  const updateFood = (
    index: number,
    field: keyof ConsumedFood,
    value: string
  ) => {
    setFoods((previous) =>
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
            [field]: Number(value) || 0,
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
    setFoods((previous) => [
      ...previous,
      { ...emptyFood },
    ]);
  };

  const removeFood = (index: number) => {
    setFoods((previous) =>
      previous.filter((_, foodIndex) => foodIndex !== index)
    );
  };

  const handleSaveLog = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validFoods = foods.filter(
      (food) => food.name.trim() && food.quantity.trim()
    );

    if (validFoods.length === 0) {
      setError("Please add at least one food item and quantity.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await saveFoodLog({
        logDate,
        meals: validFoods,
        notes,
        nutritionPlan: selectedPlan || null,
      });

      setSuccess("Daily food log saved successfully!");

      setFoods([{ ...emptyFood }]);
      setNotes("");

      await fetchNutritionData();
    } catch {
      setError("Unable to save your food log. Please try again.");
    } finally {
      setSaving(false);
    }
  };

 

  if (loading) {
    return (
      <div className="min-h-screen bg-[#15191F] flex items-center justify-center">
        <div className="text-center">
          <FiRefreshCw className="animate-spin text-3xl text-[#F47738] mx-auto mb-3" />
          <p className="text-[#9CA3AF]">
            Loading nutrition portal...
          </p>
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
              My Nutrition
            </h1>

            <p className="text-[#9CA3AF] mt-2">
              View your trainer&aposs nutrition plan and record your daily food.
            </p>
          </div>

          <button
            onClick={() => void fetchNutritionData()}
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

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
          <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5">
            <FiBookOpen className="text-[#F47738] text-2xl mb-4" />
            <p className="text-[#9CA3AF] text-sm">Total Plans</p>
            <h2 className="text-3xl font-bold mt-1">{plans.length}</h2>
          </div>

          <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5">
            <FiActivity className="text-green-400 text-2xl mb-4" />
            <p className="text-[#9CA3AF] text-sm">Active Plans</p>
            <h2 className="text-3xl font-bold mt-1">{activePlans.length}</h2>
          </div>

          <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5">
            <FiCalendar className="text-blue-400 text-2xl mb-4" />
            <p className="text-[#9CA3AF] text-sm">Food Logs</p>
            <h2 className="text-3xl font-bold mt-1">{logs.length}</h2>
          </div>
        </div>

        {/* Current Nutrition Plan */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-2xl font-bold">My Nutrition Plan</h2>
            <p className="text-[#9CA3AF] text-sm mt-1">
              Your trainer&aposs assigned nutrition details and instructions.
            </p>
          </div>

          {!currentPlan ? (
            <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-10 text-center">
              <FiTarget className="text-4xl text-[#F47738] mx-auto mb-3" />
              <h3 className="text-lg font-bold mb-2">
                No Nutrition Plan Found
              </h3>
              <p className="text-[#9CA3AF] text-sm">
                Your trainer has not assigned a nutrition plan yet.
                Please contact your trainer for assistance.
              </p>
            </div>
          ) : (
            <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-6 md:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
                <div>
                  <h3 className="text-xl font-bold">
                    Assigned Nutrition Plan
                  </h3>
                  <p className="text-sm text-[#9CA3AF] mt-2">
                    {formatDate(currentPlan.startDate)} – {formatDate(currentPlan.endDate)}
                  </p>
                </div>

                <span
                  className={`px-4 py-2 rounded-full text-sm font-semibold w-fit ${
                    currentPlan.status === "Active"
                      ? "bg-green-500/10 text-green-400"
                      : currentPlan.status === "Completed"
                      ? "bg-blue-500/10 text-blue-400"
                      : "bg-red-500/10 text-red-400"
                  }`}
                >
                  {currentPlan.status}
                </span>
              </div>

              {/* Daily Targets */}
              <h4 className="font-semibold mb-4 flex items-center gap-2">
                <FiTarget className="text-[#F47738]" />
                Daily Targets
              </h4>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {[
                  { label: "Calories", value: currentPlan.dailyTargets.calories, unit: "kcal" },
                  { label: "Protein", value: currentPlan.dailyTargets.protein, unit: "g" },
                  { label: "Carbs", value: currentPlan.dailyTargets.carbs, unit: "g" },
                  { label: "Fats", value: currentPlan.dailyTargets.fats, unit: "g" },
                ].map((target) => (
                  <div
                    key={target.label}
                    className="bg-[#15191F] rounded-xl p-4"
                  >
                    <p className="text-sm text-[#9CA3AF] mb-2">
                      {target.label}
                    </p>
                    <p className="text-2xl font-bold">
                      {target.value}
                      <span className="text-sm text-[#9CA3AF] ml-1">
                        {target.unit}
                      </span>
                    </p>
                  </div>
                ))}
              </div>

              {/* Meals */}
              <h4 className="font-semibold mb-4 flex items-center gap-2">
                <FiCoffee className="text-[#F47738]" />
                Meal Schedule
              </h4>

              {currentPlan.meals.length === 0 ? (
                <p className="text-sm text-[#9CA3AF]">
                  No meals have been added to this plan.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  {currentPlan.meals.map((meal, index) => (
                    <div
                      key={meal._id || index}
                      className="bg-[#15191F] border border-[#363D47] rounded-xl p-5"
                    >
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <h5 className="font-bold">{meal.type}</h5>
                        {meal.time && (
                          <span className="text-xs text-[#F47738] flex items-center gap-1">
                            <FiClock />
                            {meal.time}
                          </span>
                        )}
                      </div>

                      <div className="space-y-3">
                        {meal.foods.map((food, foodIndex) => (
                          <div
                            key={food._id || foodIndex}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <div>
                              <p className="font-medium">{food.name}</p>
                              <p className="text-xs text-[#9CA3AF]">
                                {food.quantity}
                              </p>
                            </div>
                            <span className="text-[#9CA3AF]">
                              {food.calories} kcal
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Trainer Instructions */}
              {currentPlan.instructions && (
                <div className="bg-[#F47738]/10 border border-[#F47738]/20 rounded-xl p-5">
                  <h4 className="font-semibold text-[#F47738] mb-2">
                    Trainer Instructions
                  </h4>
                  <p className="text-sm text-[#D1D5DB] whitespace-pre-wrap">
                    {currentPlan.instructions}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Daily Food Log */}
        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-2xl font-bold">Daily Food Log</h2>
            <p className="text-[#9CA3AF] text-sm mt-1">
              Record the food you consumed during the day.
            </p>
          </div>

          <form
            onSubmit={handleSaveLog}
            className="bg-[#252B33] border border-[#363D47] rounded-2xl p-6 md:p-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              <div>
                <label className="block text-sm text-[#9CA3AF] mb-2">
                  Log Date
                </label>
                <input
                  type="date"
                  required
                  value={logDate}
                  onChange={(event) => setLogDate(event.target.value)}
                  className="w-full bg-[#15191F] border border-[#363D47] rounded-xl px-4 py-3 text-[#F4F5F7] outline-none focus:border-[#F47738]"
                />
              </div>

              <div>
                <label className="block text-sm text-[#9CA3AF] mb-2">
                  Nutrition Plan
                </label>
                <select
                  value={selectedPlan}
                  onChange={(event) => setSelectedPlan(event.target.value)}
                  className="w-full bg-[#15191F] border border-[#363D47] rounded-xl px-4 py-3 text-[#F4F5F7] outline-none focus:border-[#F47738]"
                >
                  <option value="">No plan selected</option>
                  {plans.map((plan) => (
                    <option key={plan._id} value={plan._id}>
                      {formatDate(plan.startDate)} – {plan.status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 mb-5">
              <h3 className="font-bold">Food Items</h3>

              <button
                type="button"
                onClick={addFood}
                className="flex items-center gap-2 text-sm text-[#F47738] hover:text-white font-semibold"
              >
                <FiPlus />
                Add Food
              </button>
            </div>

            <div className="space-y-5">
              {foods.map((food, index) => (
                <div
                  key={index}
                  className="bg-[#15191F] border border-[#363D47] rounded-xl p-5"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold">
                      Food Item {index + 1}
                    </h4>

                    {foods.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeFood(index)}
                        className="text-red-400 text-sm hover:text-red-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: "Food Name", field: "name", type: "text" },
                      { label: "Quantity", field: "quantity", type: "text" },
                      { label: "Calories (kcal)", field: "calories", type: "number" },
                      { label: "Protein (g)", field: "protein", type: "number" },
                      { label: "Carbs (g)", field: "carbs", type: "number" },
                      { label: "Fats (g)", field: "fats", type: "number" },
                    ].map((field) => (
                      <div key={field.field}>
                        <label className="block text-xs text-[#9CA3AF] mb-2">
                          {field.label}
                        </label>

                        <input
                          type={field.type}
                          min={field.type === "number" ? "0" : undefined}
                          step={field.type === "number" ? "any" : undefined}
                          required={field.field === "name" || field.field === "quantity"}
                          value={food[field.field as keyof ConsumedFood] ?? ""}
                          onChange={(event) =>
                            updateFood(
                              index,
                              field.field as keyof ConsumedFood,
                              event.target.value
                            )
                          }
                          className="w-full bg-[#252B33] border border-[#363D47] rounded-lg px-3 py-2.5 text-sm text-[#F4F5F7] outline-none focus:border-[#F47738]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <label className="block text-sm text-[#9CA3AF] mb-2">
                Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Add any notes about your daily food log..."
                className="w-full bg-[#15191F] border border-[#363D47] rounded-xl px-4 py-3 text-sm text-[#F4F5F7] outline-none focus:border-[#F47738] resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-6 w-full md:w-auto px-7 py-3 rounded-xl bg-[#F47738] hover:bg-[#e5672b] text-white font-semibold disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Daily Food Log"}
            </button>
          </form>
        </section>

        {/* Food Log History */}
        <section>
          <div className="mb-6">
            <h2 className="text-2xl font-bold">Food Log History</h2>
            <p className="text-[#9CA3AF] text-sm mt-1">
              Review your previously recorded food entries.
            </p>
          </div>

          {logs.length === 0 ? (
            <div className="bg-[#252B33] border border-[#363D47] rounded-2xl p-10 text-center">
              <FiCalendar className="text-4xl text-[#9CA3AF] mx-auto mb-3" />
              <p className="text-[#9CA3AF]">
                You have not recorded any food logs yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log) => {
                const calories = log.meals.reduce(
                  (total, food) => total + (food.calories || 0),
                  0
                );

                return (
                  <div
                    key={log._id}
                    className="bg-[#252B33] border border-[#363D47] rounded-2xl p-5 md:p-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#F47738]/10 flex items-center justify-center">
                          <FiCalendar className="text-[#F47738] text-xl" />
                        </div>

                        <div>
                          <h3 className="font-bold">
                            {formatDate(log.logDate)}
                          </h3>
                          <p className="text-xs text-[#9CA3AF]">
                            {log.meals.length} food item(s)
                          </p>
                        </div>
                      </div>

                      <span className="text-sm font-semibold text-[#F47738]">
                        {calories} kcal recorded
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {log.meals.map((food, index) => (
                        <div
                          key={food._id || index}
                          className="bg-[#15191F] rounded-xl p-4 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-medium text-sm">
                              {food.name}
                            </p>
                            <p className="text-xs text-[#9CA3AF] mt-1">
                              {food.quantity}
                            </p>
                          </div>

                          <span className="text-xs text-[#9CA3AF] whitespace-nowrap">
                            {food.calories} kcal
                          </span>
                        </div>
                      ))}
                    </div>

                    {log.notes && (
                      <div className="mt-4 pt-4 border-t border-[#363D47]">
                        <p className="text-xs text-[#9CA3AF] mb-1">Notes</p>
                        <p className="text-sm text-[#D1D5DB]">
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

        <p className="text-xs text-[#6B7280] mt-8 flex items-center gap-2">
          <FiAlertCircle />
          Nutrition targets and meal guidance are provided by your trainer.
        </p>
      </main>
    </div>
  );
}
