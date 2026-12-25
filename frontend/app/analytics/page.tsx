"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMyProfile } from "@/services/authService";
import AdminDashboard from "../dashboard/AdminDashboard";

export default function AnalyticsPage() {
    const router = useRouter();
    const [authorized, setAuthorized] = useState(false);

    useEffect(() => {
        let active = true;

        const verifyAdmin = async () => {
            try {
                const response = await getMyProfile();

                if (!active) return;

                if (response.user.role === "admin") {
                    setAuthorized(true);
                } else if (response.user.role === "trainer") {
                    router.replace("/trainer");
                } else {
                    router.replace("/dashboard");
                }
            } catch {
                if (active) {
                    router.replace("/login");
                }
            }
        };

        verifyAdmin();

        return () => {
            active = false;
        };
    }, [router]);

    if (!authorized) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#15191F] text-white">
                Verifying access...
            </div>
        );
    }

    return <AdminDashboard />;
}