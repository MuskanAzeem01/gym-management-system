
export interface AdminMember {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: "member";
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MembersPagination {
  currentPage: number;
  pageSize: number;
  totalMembers: number;
  totalPages: number;
}

export interface GetMembersResponse {
  success: boolean;
  members: AdminMember[];
  pagination: MembersPagination;
}

export interface GetMembersParams {
  search?: string;
  status?: "all" | "active" | "inactive";
  page?: number;
  limit?: number;
}
