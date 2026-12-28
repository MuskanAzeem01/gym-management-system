
import api from "./api";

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

export interface MembershipMember {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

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

export const getMembershipPlans = async () =>
  (await api.get("/membership-plans")).data;

export const getMembershipPlanById = async (id: string) =>
  (await api.get(`/membership-plans/${id}`)).data;

export const createMembershipPlan = async (
  data: Partial<MembershipPlan>
) => (await api.post("/membership-plans", data)).data;

export const updateMembershipPlan = async (
  id: string,
  data: Partial<MembershipPlan>
) => (await api.put(`/membership-plans/${id}`, data)).data;

export const deleteMembershipPlan = async (id: string) =>
  (await api.delete(`/membership-plans/${id}`)).data;

export const assignMembership = async (
  memberId: string,
  planId: string
) =>
  (await api.post("/memberships/assign", { memberId, planId })).data;

export const getAllMemberships = async () =>
  (await api.get("/memberships")).data;

export const getMemberMemberships = async (memberId: string) =>
  (await api.get(`/memberships/member/${memberId}`)).data;

export const renewMembership = async (id: string) =>
  (await api.patch(`/memberships/${id}/renew`)).data;

export const cancelMembership = async (id: string) =>
  (await api.patch(`/memberships/${id}/cancel`)).data;

// ADMIN: CREATE UPGRADE
export const createMembershipUpgrade = async (
  membershipId: string,
  newPlanId: string
) =>
  (
    await api.post(`/memberships/${membershipId}/upgrade`, {
      newPlanId,
    })
  ).data;
