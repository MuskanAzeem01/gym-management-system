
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
