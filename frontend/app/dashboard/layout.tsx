
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { ApiError } from "@/services/api";
import { getMyProfile } from "@/services/authService";

import {
  getMyMemberships,
  hasActiveMembership,
} from "@/services/membershipService";

import type { ProfileUser } from "@/types/auth";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const router = useRouter();

  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const verifyAccess = async () => {
      try {
        const response = await getMyProfile();

        const user: ProfileUser = response.user;

        if (!isMounted) return;

        // Redirect according to role
        if (user.role === "admin") {
          router.replace("/admin/dashboard");
          return;
        }

        if (user.role === "trainer") {
          router.replace("/trainer");
          return;
        }

        if (user.role === "user") {
          router.replace("/account");
          return;
        }

        if (user.role !== "member") {
          router.replace("/login");
          return;
        }

        // Validate member ID
        const memberId = user.id;

        if (!memberId) {
          router.replace("/login");
          return;
        }

        // Fetch memberships
        const membershipResponse =
          await getMyMemberships(memberId);

        if (!isMounted) return;

        // Check active membership
        const hasAccess =
          membershipResponse.success &&
          hasActiveMembership(
            membershipResponse.memberships
          );

        if (!hasAccess) {
          router.replace("/account");
          return;
        }

        setIsVerified(true);

      } catch (error) {
        if (!isMounted) return;

        if (
          error instanceof ApiError &&
          error.status === 401
        ) {
          router.replace("/login");
          return;
        }

        console.error(
          "Dashboard access verification error:",
          error
        );

        router.replace("/account");
      }
    };

    verifyAccess();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (!isVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#15191f]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#363d47] border-t-[#f47738] rounded-full animate-spin mx-auto mb-4" />

          <p className="text-gray-300 text-sm">
            Verifying your membership...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
