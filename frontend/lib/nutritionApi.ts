
import api from "./api";

// Member information
export interface NutritionMember {
  _id: string;
  name: string;
  email: string;
  phone: string;
}

// Trainer information
export interface NutritionTrainer {
  _id: string;
  fullName: string;
  email: string;
}

// Daily nutrition targets
export interface DailyTargets {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

// Food item in a planned meal
export interface PlannedFood {
  _id?: string;
  name: string;
  quantity: string;
  calories: number;
}

// Meal structure
export interface NutritionMeal {
  _id?: string;
  type: "Breakfast" | "Lunch" | "Dinner" | "Snacks";
  time?: string;
  foods: PlannedFood[];
}

// Nutrition plan
export interface NutritionPlan {
  _id: string;
  trainer: NutritionTrainer | string;
  member: NutritionMember | string;
  dailyTargets: DailyTargets;
  meals: NutritionMeal[];
  instructions: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Completed" | "Cancelled";
  createdAt?: string;
  updatedAt?: string;
}

// Create or update plan data
export interface NutritionPlanInput {
  member: string;
  dailyTargets: DailyTargets;
  meals: NutritionMeal[];
  instructions?: string;
  startDate: string;
  endDate: string;
}

// Food consumed by member
export interface ConsumedFood {
  _id?: string;
  name: string;
  quantity: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

// Daily food log
export interface FoodLog {
  _id: string;
  member: NutritionMember | string;
  nutritionPlan: NutritionPlan | string | null;
  logDate: string;
  meals: ConsumedFood[];
  notes: string;
  createdAt?: string;
}

// ==================== TRAINER API ====================

// Get trainer's assigned members
export const getAssignedNutritionMembers = async () => {
  const response = await api.get("/nutrition/trainer/members");
  return response.data;
};

// Create nutrition plan
export const createNutritionPlan = async (
  data: NutritionPlanInput
) => {
  const response = await api.post("/nutrition/trainer/plans", data);
  return response.data;
};

// Get all nutrition plans created by trainer
export const getTrainerNutritionPlans = async () => {
  const response = await api.get("/nutrition/trainer/plans");
  return response.data;
};

// Get nutrition plans of a specific member
export const getMemberNutritionPlans = async (memberId: string) => {
  const response = await api.get(
    `/nutrition/trainer/members/${memberId}/plans`
  );
  return response.data;
};

// Update nutrition plan
export const updateNutritionPlan = async (
  id: string,
  data: Partial<NutritionPlanInput> & {
    status?: "Active" | "Completed" | "Cancelled";
  }
) => {
  const response = await api.put(
    `/nutrition/trainer/plans/${id}`,
    data
  );
  return response.data;
};

// Get food logs of a specific member
export const getMemberFoodLogs = async (memberId: string) => {
  const response = await api.get(
    `/nutrition/trainer/members/${memberId}/logs`
  );
  return response.data;
};

// ==================== MEMBER API ====================

// Get logged-in member's nutrition plans
export const getMyNutritionPlans = async () => {
  const response = await api.get("/nutrition/member/plans");
  return response.data;
};

// Save daily food log
export const saveFoodLog = async (data: {
  logDate: string;
  meals: ConsumedFood[];
  notes?: string;
  nutritionPlan?: string | null;
}) => {
  const response = await api.post(
    "/nutrition/member/logs",
    data
  );
  return response.data;
};

// Get logged-in member's food logs
export const getMyFoodLogs = async () => {
  const response = await api.get("/nutrition/member/logs");
  return response.data;
};
