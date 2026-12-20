
import { apiRequest } from "@/services/api";

// =====================================
// TYPES
// =====================================

export type MuscleGroup =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Arms"
  | "Legs"
  | "Core"
  | "Cardio"
  | "Full Body";

export type WorkoutDifficulty =
  | "Beginner"
  | "Intermediate"
  | "Advanced";

export type AssignmentStatus =
  | "active"
  | "completed"
  | "cancelled";

export interface Exercise {
  _id: string;
  name: string;
  description: string;
  muscleGroup: MuscleGroup;
  equipment: string[];
  difficulty: WorkoutDifficulty;
  instructions: string[];
  isActive: boolean;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkoutPlanExercise {
  exercise: Exercise | string;
  sets: number;
  reps: number;
  restSeconds?: number;
  notes?: string;
}

export interface WorkoutPlan {
  _id: string;
  name: string;
  description: string;
  exercises: WorkoutPlanExercise[];
  durationWeeks: number;
  difficulty: WorkoutDifficulty;
  createdBy: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface TrainerAssignedMember {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  isActive: boolean;
}

export interface WorkoutAssignment {
  _id: string;
  member: {
    _id: string;
    name: string;
    email?: string;
  } | string;
  workoutPlan: WorkoutPlan | string;
  assignedBy: string;
  startDate: string;
  endDate: string | null;
  status: AssignmentStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkoutLog {
  _id: string;
  member: string;
  assignment: string;
  exercise: Exercise | string;
  setsCompleted: number;
  repsCompleted: number;
  weightUsed?: number;
  durationMinutes?: number;
  notes?: string;
  workoutDate: string;
  createdAt?: string;
  updatedAt?: string;
}

// =====================================
// RESPONSE TYPES
// =====================================

export interface ExerciseListResponse {
  success: boolean;
  count: number;
  exercises: Exercise[];
}

export interface ExerciseResponse {
  success: boolean;
  message: string;
  exercise: Exercise;
}

export interface WorkoutPlanListResponse {
  success: boolean;
  count: number;
  plans: WorkoutPlan[];
}

export interface WorkoutPlanResponse {
  success: boolean;
  message: string;
  plan: WorkoutPlan;
}

export interface WorkoutAssignmentResponse {
  success: boolean;
  message: string;
  count?: number;
  assignment: WorkoutAssignment | WorkoutAssignment[];
}

export interface TrainerAssignedMembersResponse {
  success: boolean;
  count: number;
  members: TrainerAssignedMember[];
}

export interface MemberWorkoutResponse {
  success: boolean;
  count: number;
  workouts: WorkoutAssignment[];
}

export interface WorkoutLogListResponse {
  success: boolean;
  count: number;
  logs: WorkoutLog[];
}

export interface WorkoutLogResponse {
  success: boolean;
  message: string;
  log: WorkoutLog;
}

// =====================================
// EXERCISES
// =====================================

export function createExercise(payload: {
  name: string;
  description?: string;
  muscleGroup: MuscleGroup;
  equipment?: string[];
  difficulty?: WorkoutDifficulty;
  instructions?: string[];
}) {
  return apiRequest<ExerciseResponse>("/workouts/exercises", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getExercises(params: {
  muscleGroup?: MuscleGroup | "";
  difficulty?: WorkoutDifficulty | "";
} = {}) {
  const query = new URLSearchParams();

  if (params.muscleGroup) {
    query.set("muscleGroup", params.muscleGroup);
  }

  if (params.difficulty) {
    query.set("difficulty", params.difficulty);
  }

  const queryString = query.toString();

  return apiRequest<ExerciseListResponse>(
    `/workouts/exercises${queryString ? `?${queryString}` : ""}`
  );
}

export function updateExercise(
  id: string,
  payload: Partial<{
    name: string;
    description: string;
    muscleGroup: MuscleGroup;
    equipment: string[];
    difficulty: WorkoutDifficulty;
    instructions: string[];
  }>
) {
  return apiRequest<ExerciseResponse>(
    `/workouts/exercises/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export function deleteExercise(id: string) {
  return apiRequest<{ success: boolean; message: string }>(
    `/workouts/exercises/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}

// =====================================
// WORKOUT PLANS
// =====================================

export function createWorkoutPlan(payload: {
  name: string;
  description?: string;
  exercises: {
    exercise: string;
    sets: number;
    reps: number;
    restSeconds?: number;
    notes?: string;
  }[];
  durationWeeks: number;
  difficulty?: WorkoutDifficulty;
}) {
  return apiRequest<WorkoutPlanResponse>("/workouts/plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getWorkoutPlans() {
  return apiRequest<WorkoutPlanListResponse>("/workouts/plans");
}

export function updateWorkoutPlan(
  id: string,
  payload: Partial<{
    name: string;
    description: string;
    exercises: {
      exercise: string;
      sets: number;
      reps: number;
      restSeconds?: number;
      notes?: string;
    }[];
    durationWeeks: number;
    difficulty: WorkoutDifficulty;
  }>
) {
  return apiRequest<WorkoutPlanResponse>(
    `/workouts/plans/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export function deleteWorkoutPlan(id: string) {
  return apiRequest<{ success: boolean; message: string }>(
    `/workouts/plans/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    }
  );
}

// =====================================
// TRAINER ASSIGNED MEMBERS
// =====================================

export function getMyAssignedMembers() {
  return apiRequest<TrainerAssignedMembersResponse>(
    "/workouts/my-members"
  );
}

// =====================================
// ASSIGN WORKOUT
// SINGLE OR MULTIPLE MEMBERS
// =====================================

export function assignWorkout(payload: {
  member?: string;
  members?: string[];
  workoutPlan: string;
  startDate?: string;
  endDate?: string;
  notes?: string;
}) {
  return apiRequest<WorkoutAssignmentResponse>("/workouts/assign", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// =====================================
// MEMBER WORKOUTS
// =====================================

export function getMyWorkouts() {
  return apiRequest<MemberWorkoutResponse>("/workouts/my-workouts");
}

// =====================================
// WORKOUT LOGS
// =====================================

export function createWorkoutLog(payload: {
  assignment: string;
  exercise: string;
  setsCompleted: number;
  repsCompleted: number;
  weightUsed?: number;
  durationMinutes?: number;
  notes?: string;
}) {
  return apiRequest<WorkoutLogResponse>("/workouts/logs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getMyWorkoutLogs() {
  return apiRequest<WorkoutLogListResponse>("/workouts/my-logs");
}
