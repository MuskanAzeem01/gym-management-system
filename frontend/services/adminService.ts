
import { apiRequest } from "@/services/api";

export interface CreateMemberPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface UpdateMemberPayload {
  name: string;
  email: string;
  phone: string;
}

export interface AdminMember {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  phone: string;
  role: "member";
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface MembersPagination {
  currentPage: number;
  pageSize: number;
  totalMembers: number;
  totalPages: number;
}

export interface AdminMembersResponse {
  success: boolean;
  members: AdminMember[];
  pagination: MembersPagination;
}

export interface CreateMemberResponse {
  success: boolean;
  message: string;
  member: AdminMember;
}

export interface UpdateMemberResponse {
  success: boolean;
  message: string;
  member: AdminMember;
}

export interface GetMembersParams {
  search?: string;
  status?: "all" | "active" | "inactive";
  page?: number;
  limit?: number;
}

export async function getAllMembers(
  params: GetMembersParams = {}
): Promise<AdminMembersResponse> {
  const query = new URLSearchParams();

  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }

  if (params.status) {
    query.set("status", params.status);
  }

  if (params.page !== undefined) {
    query.set("page", String(params.page));
  }

  if (params.limit !== undefined) {
    query.set("limit", String(params.limit));
  }

  const queryString = query.toString();

  const endpoint = queryString
    ? `/admin/members?${queryString}`
    : "/admin/members";

  return apiRequest<AdminMembersResponse>(endpoint, {
    method: "GET",
  });
}

export async function createMember(
  payload: CreateMemberPayload
): Promise<CreateMemberResponse> {
  return apiRequest<CreateMemberResponse>("/admin/members", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getMemberById(
  id: string
): Promise<{ success: boolean; member: AdminMember }> {
  return apiRequest<{ success: boolean; member: AdminMember }>(
    `/admin/members/${encodeURIComponent(id)}`,
    {
      method: "GET",
    }
  );
}

export async function updateMember(
  id: string,
  payload: UpdateMemberPayload
): Promise<UpdateMemberResponse> {
  return apiRequest<UpdateMemberResponse>(
    `/admin/members/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export async function deactivateMember(id: string) {
  return apiRequest<{
    success: boolean;
    message: string;
    member: AdminMember;
  }>(`/admin/members/${encodeURIComponent(id)}/deactivate`, {
    method: "PATCH",
  });
}

export async function reactivateMember(id: string) {
  return apiRequest<{
    success: boolean;
    message: string;
    member: AdminMember;
  }>(`/admin/members/${encodeURIComponent(id)}/reactivate`, {
    method: "PATCH",
  });
}

export interface MemberActivity {
  _id: string;
  member: string;
  performedBy: {
    _id: string;
    name: string;
    email: string;
  } | null;
  action:
    | "MEMBER_CREATED"
    | "MEMBER_UPDATED"
    | "MEMBER_DEACTIVATED"
    | "MEMBER_REACTIVATED";
  description: string;
  changedFields: string[];
  createdAt: string;
}

export interface MemberActivityResponse {
  success: boolean;
  activities: MemberActivity[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalActivities: number;
    limit: number;
  };
}

export const getMemberActivity = async (
  memberId: string,
  page = 1,
  limit = 10
): Promise<MemberActivityResponse> => {
  return apiRequest(
    `/admin/members/${encodeURIComponent(memberId)}/activities?page=${page}&limit=${limit}`,
    {
      method: "GET",
    }
  );
};

// ================================
// TRAINER MANAGEMENT
// ================================

export interface AdminTrainer {
  _id: string;
  userId: string | null;
  profileId: string | null;

  name: string;
  fullName: string;
  email: string;
  phone: string;
  role: "trainer";

  isActive: boolean;
  isEmailVerified: boolean;

  // Separate admin approval status
  isVerified: boolean;

  accountExists: boolean;
  profileExists: boolean;

  specialization: string;
  experience: number | null;
  salary: number | null;
  joiningDate: string | null;
  status: "Active" | "Inactive";

  availableDays: string[];
  workingHours: {
    startTime: string;
    endTime: string;
  };
  availabilityStatus: "Available" | "Unavailable";

  createdAt: string;
}

export interface CreateTrainerPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  specialization: string;
  experience: number;
  salary: number;
  joiningDate?: string;
  availableDays?: string[];
  workingHours?: {
    startTime: string;
    endTime: string;
  };
  availabilityStatus?: "Available" | "Unavailable";
  status?: "Active" | "Inactive";
}

export interface CreateTrainerResponse {
  success: boolean;
  message: string;
  trainer: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    role: "trainer";
    isActive: boolean;
    isEmailVerified: boolean;
    createdAt: string;
  };
  profile?: {
    _id: string;
    specialization: string;
  };
}

export interface AdminTrainersResponse {
  success: boolean;
  count: number;
  trainers: AdminTrainer[];
}

export interface VerifyTrainerEmailResponse {
  success: boolean;
  message: string;
  trainer: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    role: "trainer";
    isActive: boolean;
    isEmailVerified: boolean;
    createdAt: string;
  };
}

// ================================
// TRAINER EMAIL VERIFICATION
// ================================

export async function createTrainer(
  payload: CreateTrainerPayload
): Promise<CreateTrainerResponse> {
  return apiRequest<CreateTrainerResponse>("/admin/trainers", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAllTrainers(): Promise<AdminTrainersResponse> {
  return apiRequest<AdminTrainersResponse>("/admin/trainers", {
    method: "GET",
  });
}

export async function verifyTrainerEmailByAdmin(
  trainerId: string,
  otp: string
): Promise<VerifyTrainerEmailResponse> {
  return apiRequest<VerifyTrainerEmailResponse>(
    `/admin/trainers/${encodeURIComponent(trainerId)}/verify-email`,
    {
      method: "POST",
      body: JSON.stringify({ otp }),
    }
  );
}

// ================================
// TRAINER ADMIN APPROVAL
// ================================

export interface TrainerApprovalResponse {
  success: boolean;
  message: string;
  trainer: {
    userId: string;
    profileId: string;
    isEmailVerified: boolean;
    isVerified: boolean;
    isActive: boolean;
    status: "Active" | "Inactive";
  };
}

export async function setTrainerApproval(
  userId: string,
  isVerified: boolean
): Promise<TrainerApprovalResponse> {
  return apiRequest<TrainerApprovalResponse>(
    `/admin/trainers/${encodeURIComponent(userId)}/approval`,
    {
      method: "PATCH",
      body: JSON.stringify({ isVerified }),
    }
  );
}

// ================================
// UPDATE TRAINER PROFILE
// ================================

export interface UpdateTrainerPayload {
  fullName?: string;
  phone?: string;
  specialization?: string;
  experience?: number;
  salary?: number;
  joiningDate?: string;
  availableDays?: string[];
  workingHours?: {
    startTime: string;
    endTime: string;
  };
  availabilityStatus?: "Available" | "Unavailable";
  status?: "Active" | "Inactive";
}

export interface TrainerMutationResponse {
  success: boolean;
  message?: string;
  trainer?: Partial<AdminTrainer>;
  profile?: Partial<AdminTrainer>;
}

export async function updateTrainer(
  trainerId: string,
  payload: UpdateTrainerPayload
): Promise<TrainerMutationResponse> {
  return apiRequest<TrainerMutationResponse>(
    `/admin/trainers/${encodeURIComponent(trainerId)}/profile`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

// ================================
// DEACTIVATE TRAINER
// ================================

export async function deactivateTrainer(
  trainerId: string
): Promise<TrainerMutationResponse> {
  return apiRequest<TrainerMutationResponse>(
    `/admin/trainers/${encodeURIComponent(trainerId)}/deactivate`,
    {
      method: "PATCH",
    }
  );
}
