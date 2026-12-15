
import api from "./api";

// Membership plan interface
export interface MembershipPlan {
  _id: string;
  name: string;
  description: string;
  durationDays: number;
  price: number;
  features: string[];
  status: "Active" | "Inactive";
  createdAt?: string;
}

// Member interface
export interface MembershipMember {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

// Membership interface
export interface Membership {
  _id: string;
  member: MembershipMember;
  plan: MembershipPlan;
  startDate: string;
  endDate: string;
  status: "Active" | "Expired" | "Cancelled";
  renewalHistory: {
    renewedAt: string;
    previousEndDate: string;
    newEndDate: string;
  }[];
}

// Get all membership plans
export const getMembershipPlans = async () => {
  const response = await api.get("/membership-plans");
  return response.data;
};

// Get single membership plan
export const getMembershipPlanById = async (id: string) => {
  const response = await api.get(`/membership-plans/${id}`);
  return response.data;
};

// Create membership plan
export const createMembershipPlan = async (data: Partial<MembershipPlan>) => {
  const response = await api.post("/membership-plans", data);
  return response.data;
};

// Update membership plan
export const updateMembershipPlan = async (
  id: string,
  data: Partial<MembershipPlan>
) => {
  const response = await api.put(`/membership-plans/${id}`, data);
  return response.data;
};

// Delete membership plan
export const deleteMembershipPlan = async (id: string) => {
  const response = await api.delete(`/membership-plans/${id}`);
  return response.data;
};

// Assign membership to member
export const assignMembership = async (
  memberId: string,
  planId: string
) => {
  const response = await api.post("/memberships/assign", {
    memberId,
    planId,
  });
  return response.data;
};

// Get all memberships
export const getAllMemberships = async () => {
  const response = await api.get("/memberships");
  return response.data;
};

// Get memberships of a specific member
export const getMemberMemberships = async (memberId: string) => {
  const response = await api.get(`/memberships/member/${memberId}`);
  return response.data;
};

// Renew membership
export const renewMembership = async (id: string) => {
  const response = await api.patch(`/memberships/${id}/renew`);
  return response.data;
};

// Cancel membership
export const cancelMembership = async (id: string) => {
  const response = await api.patch(`/memberships/${id}/cancel`);
  return response.data;
};
