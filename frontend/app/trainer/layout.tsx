
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ApiError } from "@/services/api";
import { getMyProfile, logout } from "@/services/authService";
import type { ProfileUser } from "@/types/auth";
import Image from "next/image";

type NavigationItem = {
    label: string;
    href: string;
    description: string;
    icon: string;
};

const navigation: NavigationItem[] = [
    {
        label: "Dashboard",
        href: "/trainer",
        description: "Overview of your activities",
        icon: "📊",
    },

{
    label: "My Classes",
    href: "/trainer/classes",
    description: "View your assigned gym classes",
    icon: "🏋️",
},

    {
        label: "Nutrition",
        href: "/trainer/nutrition",
        description: "Manage member nutrition plans",
        icon: "🥗",
    },
    {
        label: "My Members",
        href: "/trainer/members",
        description: "View your assigned members",
        icon: "👥",
    },
    {
        label: "Member Progress",
        href: "/trainer/progress",
        description: "Track member progress",
        icon: "📈",
    },
    {
        label: "Workout Plans",
        href: "/trainer/workouts/plans",
        description: "Manage workout plans",
        icon: "💪",
    },
    {
        label: "Assign Workouts",
        href: "/trainer/workouts/assign",
        description: "Assign workouts to members",
        icon: "📋",
    },
];

function isNavActive(pathname: string, href: string) {
    if (href === "/trainer") {
        return pathname === "/trainer";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
}

function TrainerSidebarContent({
    pathname,
    profile,
    onNavigate,
    onLogout,
    loggingOut,
    logoutError,
}: {
    pathname: string;
    profile: ProfileUser | null;
    onNavigate?: () => void;
    onLogout: () => void;
    loggingOut: boolean;
    logoutError: string;
}) {
    return (
        <div className="flex h-full flex-col bg-[#252B33] text-[#F4F5F7]">
            {/* Logo */}
            <div className="border-b border-[#363D47] px-6 py-6">
                <Link
                    href="/trainer"
                    onClick={onNavigate}
                    className="flex items-center gap-3"
                >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl">
  <Image
    src="/GymLogo-white-orange.png"
    alt="GymFlow GF Logo"
    width={44}
    height={44}
    className="h-full w-full object-contain"
  />
</span>

                    <div>
                        <h1 className="text-xl font-bold tracking-wide">
                            GymFlow
                        </h1>
                        <p className="text-xs text-[#9CA3AF]">
                            Trainer Portal
                        </p>
                    </div>
                </Link>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
                <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                    Trainer Menu
                </p>

                {navigation.map((item) => {
                    const active = isNavActive(pathname, item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            aria-current={active ? "page" : undefined}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 transition ${
                                active
                                    ? "bg-[#F47738] text-white shadow-lg shadow-orange-950/20"
                                    : "text-[#9CA3AF] hover:bg-[#363D47] hover:text-white"
                            }`}
                        >
                            <span className="text-xl">{item.icon}</span>

                            <div className="min-w-0">
                                <p className="text-sm font-semibold">
                                    {item.label}
                                </p>

                                <p
                                    className={`truncate text-xs ${
                                        active
                                            ? "text-orange-100"
                                            : "text-[#9CA3AF]"
                                    }`}
                                >
                                    {item.description}
                                </p>
                            </div>
                        </Link>
                    );
                })}
            </nav>

            {/* Trainer Profile */}
            <div className="border-t border-[#363D47] p-4">
                <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#15191F] p-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F47738] font-bold text-white">
                        {profile?.name?.charAt(0)?.toUpperCase() || "T"}
                    </div>

                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                            {profile?.name || "Trainer"}
                        </p>

                        <p className="truncate text-xs text-[#9CA3AF]">
                            {profile?.email || "Trainer Account"}
                        </p>
                    </div>
                </div>

                {logoutError && (
                    <p className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-400">
                        {logoutError}
                    </p>
                )}

                <button
                    type="button"
                    onClick={onLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <span>↪</span>
                    {loggingOut ? "Logging out..." : "Logout"}
                </button>
            </div>
        </div>
    );
}

function TrainerLayoutContent({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const router = useRouter();

    const [profile, setProfile] = useState<ProfileUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    // Verify authenticated user and trainer role
    useEffect(() => {
        let isMounted = true;

        const verifyTrainer = async () => {
            try {
                const response = await getMyProfile();

                if (!isMounted) return;

                const user = response?.user;

                if (!user || !user.role) {
                    throw new Error("Invalid profile response.");
                }

                if (user.role !== "trainer") {
                    if (user.role === "admin") {
                        router.replace("/admin/dashboard");
                    } else {
                        router.replace("/dashboard");
                    }

                    return;
                }

                setProfile(user);
                setLoading(false);
            } catch (error) {
                if (!isMounted) return;

                console.error("Trainer authentication error:", error);

                if (error instanceof ApiError && error.status === 401) {
                    router.replace("/login");
                    return;
                }

                router.replace("/login");
            }
        };

        const frame = requestAnimationFrame(() => {
            void verifyTrainer();
        });

        return () => {
            isMounted = false;
            cancelAnimationFrame(frame);
        };
    }, [router]);

    // Logout
    const handleLogout = useCallback(async () => {
        if (loggingOut) return;

        try {
            setLoggingOut(true);
            setLogoutError("");

            await logout();

            router.replace("/login");
            router.refresh();
        } catch (error) {
            console.error("Trainer logout error:", error);

            setLogoutError("Logout failed. Please try again.");
            setLoggingOut(false);
        }
    }, [loggingOut, router]);

    const currentPage =
        navigation.find((item) =>
            isNavActive(pathname, item.href)
        )?.label || "Trainer Portal";

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#15191F]">
                <div className="text-center">
                    <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#363D47] border-t-[#F47738]" />
                    <p className="text-sm text-[#9CA3AF]">
                        Verifying trainer account...
                    </p>
                </div>
            </div>
        );
    }

    if (!profile || profile.role !== "trainer") {
        return null;
    }

    return (
        <div className="min-h-screen bg-[#15191F] text-[#F4F5F7]">
            {/* Desktop Sidebar */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
                <TrainerSidebarContent
                    pathname={pathname}
                    profile={profile}
                    onLogout={handleLogout}
                    loggingOut={loggingOut}
                    logoutError={logoutError}
                />
            </aside>

            {/* Mobile Overlay */}
            {sidebarOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-40 bg-black/60 lg:hidden"
                />
            )}

            {/* Mobile Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 lg:hidden ${
                    sidebarOpen
                        ? "translate-x-0"
                        : "-translate-x-full"
                }`}
            >
                <TrainerSidebarContent
                    pathname={pathname}
                    profile={profile}
                    onNavigate={() => setSidebarOpen(false)}
                    onLogout={handleLogout}
                    loggingOut={loggingOut}
                    logoutError={logoutError}
                />
            </aside>

            {/* Main Area */}
            <div className="min-h-screen lg:ml-64">
                {/* Header */}
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#363D47] bg-[#252B33] px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() =>
                                setSidebarOpen(!sidebarOpen)
                            }
                            aria-label="Toggle sidebar"
                            className="rounded-lg p-2 text-xl text-[#F4F5F7] hover:bg-[#363D47] lg:hidden"
                        >
                            ☰
                        </button>

                        <div>
                            <h2 className="text-lg font-bold text-white">
                                {currentPage}
                            </h2>

                            <p className="hidden text-xs text-[#9CA3AF] sm:block">
                                Welcome to your trainer workspace
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-[#9CA3AF] sm:block">
                            Trainer
                        </span>

                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F47738] font-bold text-white">
                            {profile.name?.charAt(0)?.toUpperCase() || "T"}
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}

export default function TrainerLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-[#15191F]">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#363D47] border-t-[#F47738]" />
                </div>
            }
        >
            <TrainerLayoutContent>
                {children}
            </TrainerLayoutContent>
        </Suspense>
    );
}
