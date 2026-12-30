
"use client";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ApiError } from "@/services/api";
import { getMyProfile, logout } from "@/services/authService";
import type { ProfileUser } from "@/types/auth";


const navigation = [
  {
    label: "Overview",
    href: "/admin/dashboard",
    description: "Dashboard home",
    icon: "⌂",
  },
  {
    label: "Members",
    href: "/admin/members",
    description: "Manage gym members",
    icon: "♙",
  },
  {
    label: "Trainers",
    href: "/admin/trainers",
    description: "Manage gym trainers",
    icon: "♟",
  },
    {
    label: "Trainer Assignments",
    href: "/admin/trainer-assignments",
    description: "Assign members to trainers",
    icon: "♙",
  },
  {
    label: "Memberships",
    href: "/admin/memberships",
    description: "Manage membership plans",
    icon: "▣",
  },
  {
    label: "Payments",
    href: "/admin/payments",
    description: "Payments and finance",
    icon: "$",
  },
  {
    label: "Bookings",
    href: "/admin/booking",
    description: "Manage class bookings",
    icon: "▦",
  },
  {
    label: "Equipment",
    href: "/admin/equipment",
    description: "Manage gym equipment",
    icon: "⚙",
  },
  {
    label: "Attendance",
    href: "/admin/attendance",
    description: "Attendance records",
    icon: "◷",
  },
  {
    label: "Exercise Library",
    href: "/admin/exercises",
    description: "Manage gym exercises",
    icon: "✦",
  },
  {
    label: "Progress",
    href: "/admin/progress",
    description: "Member progress",
    icon: "↗",
  },
  {
    label: "Notifications",
    href: "/admin/notifications",
    description: "Notifications center",
    icon: "♧",
  },
];


type AdminSidebarContentProps = {
  user: ProfileUser;
  pathname: string;
  onNavigate: () => void;
  handleLogout: () => void;
  loggingOut: boolean;
};

function AdminSidebarContent({
  user,
  pathname,
  onNavigate,
  handleLogout,
  loggingOut,
}: AdminSidebarContentProps) {
  return (
    <>
      <div className="border-b border-border px-6 py-6">
        <Link
          href="/admin/dashboard"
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

          <span>
            <span className="block text-xl font-black tracking-wide">
              GYM<span className="text-primary">FLOW</span>
            </span>
            <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
              Admin workspace
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-2 p-4">
        <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
          Main Navigation
        </p>

        {navigation.map((item) => {
          const active =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-xl border px-3 py-3 transition duration-200 ${
                active
                  ? "border-primary/20 bg-primary/10 text-primary"
                  : "border-transparent text-muted hover:border-border hover:bg-background hover:text-foreground"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl transition ${
                  active
                    ? "bg-primary text-white"
                    : "bg-background text-muted group-hover:text-primary"
                }`}
              >
                {item.icon}
              </span>

              <span className="min-w-0">
                <span className="block text-sm font-bold">
                  {item.label}
                </span>
                <span className="mt-1 block text-xs text-muted">
                  {item.description}
                </span>
              </span>

              {active && (
                <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-4">
        <div className="mb-4 rounded-xl border border-border bg-background p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 font-bold text-primary">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user.name}</p>
              <p className="mt-1 truncate text-xs text-muted">
                {user.email}
              </p>
            </div>
          </div>

          <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-teal-400">
            Administrator
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full rounded-xl border border-red-500/20 px-4 py-3 text-left text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
        >
          {loggingOut ? "Logging out..." : "↪  Logout"}
        </button>
      </div>
    </>
  );
}

function AdminLayoutContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const verifyAdmin = async () => {
      try {
        const response = await getMyProfile();

        if (!isMounted) return;

        if (response.user.role !== "admin") {
          router.replace("/dashboard");
          return;
        }

        setUser(response.user);
      } catch (error) {
        if (!isMounted) return;

        if (error instanceof ApiError && error.status === 401) {
          router.replace("/login");
          return;
        }

        router.replace("/login");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void verifyAdmin();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const currentPage =
    [...navigation]
      .sort((a, b) => b.href.length - a.href.length)
      .find(
        (item) =>
          pathname === item.href ||
          pathname.startsWith(`${item.href}/`)
      )?.label || "Admin Portal";


return (
    <div className="min-h-screen bg-background text-foreground md:flex">
        {/* Desktop Sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden h-screen w-72 flex-col overflow-y-auto border-r border-border bg-surface md:flex">
            {user && (
                <AdminSidebarContent
                    user={user}
                    pathname={pathname}
                    onNavigate={closeMobileMenu}
                    handleLogout={handleLogout}
                    loggingOut={loggingOut}
                />
            )}
        </aside>

        {/* Mobile Navigation */}
        {mobileMenuOpen && user && (
            <>
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={closeMobileMenu}
                    className="fixed inset-0 z-40 bg-black/70 md:hidden"
                />

                <aside className="fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-col overflow-y-auto border-r border-border bg-surface shadow-2xl md:hidden">
                    <div className="flex items-center justify-end px-4 pt-3">
                        <button
                            type="button"
                            onClick={closeMobileMenu}
                            aria-label="Close menu"
                            className="rounded-lg border border-border px-3 py-2 text-muted hover:border-primary hover:text-primary"
                        >
                            ✕
                        </button>
                    </div>

                    <AdminSidebarContent
                        user={user}
                        pathname={pathname}
                        onNavigate={closeMobileMenu}
                        handleLogout={handleLogout}
                        loggingOut={loggingOut}
                    />
                </aside>
            </>
        )}

        <main className="min-w-0 flex-1 md:ml-72">
            <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        aria-label="Open navigation"
                        aria-expanded={mobileMenuOpen}
                        className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-border text-muted transition hover:border-primary hover:text-primary md:hidden"
                    >
                        <span className="h-0.5 w-5 rounded bg-current" />
                        <span className="h-0.5 w-5 rounded bg-current" />
                        <span className="h-0.5 w-5 rounded bg-current" />
                    </button>

                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                            GYMFLOW / ADMINISTRATION
                        </p>
                        <h1 className="mt-1 text-lg font-bold sm:text-xl">
                            {currentPage}
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 rounded-full border border-success/20 bg-success/10 px-3 py-2">
                        <span className="h-2 w-2 rounded-full bg-success" />
                        <span className="text-xs font-bold text-success">
                            Admin
                        </span>
                    </div>

                    {user && (
                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={loggingOut}
                            className="rounded-xl border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                        >
                            {loggingOut ? "Logging out..." : "↪ Logout"}
                        </button>
                    )}
                </div>
            </header>

            {/* Page content always remains rendered */}
            <div className="p-4 sm:p-6 lg:p-8">
                {children}
            </div>
        </main>

        {/* Authentication loading overlay */}
        {loading && (
            <div className="fixed inset-0 z-100 flex items-center justify-center bg-background">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
                    <p className="mt-4 text-sm text-muted">
                        Verifying admin access...
                    </p>
                </div>
            </div>
        )}
    </div>
);
}


export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted">Loading admin portal...</p>
        </main>
      }
    >
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}
