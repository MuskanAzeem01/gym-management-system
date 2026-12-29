
import { apiRequest } from "@/services/api";

// ================================
// TYPES
// ================================

export interface AssignmentTrainer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "trainer";
}

export interface AssignedMember {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: "member";
  isActive: boolean;
  assignmentId: string;
  assignedAt: string;
}

export interface TrainersResponse {
  success: boolean;
  trainers: AssignmentTrainer[];
}

export interface TrainerMembersResponse {
  success: boolean;
  trainerId: string;
  members: AssignedMember[];
}

export interface AssignmentResponse {
  success: boolean;
  message: string;
  assignment: {
    _id: string;
    trainer: string;
    member: string;
    status: "Active" | "Inactive";
    createdAt?: string;
  };
}

// ================================
// GET ACTIVE TRAINERS
// ================================

export async function getAssignmentTrainers(): Promise<TrainersResponse> {
  return apiRequest<TrainersResponse>("/trainer-assignments/trainers", {
    method: "GET",
  });
}

// ================================
// GET TRAINER'S ASSIGNED MEMBERS
// ================================

export async function getTrainerAssignedMembers(
  trainerId: string
): Promise<TrainerMembersResponse> {
  return apiRequest<TrainerMembersResponse>(
    `/trainer-assignments/trainer/${encodeURIComponent(trainerId)}/members`,
    {
      method: "GET",
    }
  );
}

// ================================
// ASSIGN MEMBER TO TRAINER
// ================================

export async function assignMemberToTrainer(
  trainerId: string,
  memberId: string
): Promise<AssignmentResponse> {
  return apiRequest<AssignmentResponse>(
    `/trainer-assignments/trainer/${encodeURIComponent(trainerId)}/members`,
    {
      method: "POST",
      body: JSON.stringify({ memberId }),
    }
  );
}

// ================================
// UNASSIGN MEMBER FROM TRAINER
// ================================

export async function unassignMemberFromTrainer(
  trainerId: string,
  memberId: string
): Promise<AssignmentResponse> {
  return apiRequest<AssignmentResponse>(
    `/trainer-assignments/trainer/${encodeURIComponent(trainerId)}/members/${encodeURIComponent(memberId)}`,
    {
      method: "DELETE",
    }
  );
}
