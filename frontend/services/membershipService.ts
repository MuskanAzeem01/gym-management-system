
import { apiRequest } from "@/services/api";

export interface MembershipPlan {
  _id: string;
  name: string;
  durationDays: number;
  price: number;
}

export interface Membership {
  _id: string;
  status: "Active" | "Expired" | "Cancelled";
  startDate: string;
  endDate: string;
  plan?: MembershipPlan;
}

interface GetMemberMembershipsResponse {
  success: boolean;
  count: number;
  memberships: Membership[];
}

export async function getMyMemberships(
  memberId: string
): Promise<GetMemberMembershipsResponse> {
  return apiRequest<GetMemberMembershipsResponse>(
    `/memberships/member/${memberId}`,
    {
      method: "GET",
    }
  );
}

export function hasActiveMembership(
  memberships: Membership[]
): boolean {
  const now = new Date();

  return memberships.some((membership) => {
    const startDate = new Date(membership.startDate);
    const endDate = new Date(membership.endDate);

    return (
      membership.status === "Active" &&
      startDate <= now &&
      endDate > now
    );
  });
}
