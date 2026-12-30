"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";

import {
  FiActivity,
  FiArrowUpRight,
  FiCalendar,
  FiChevronRight,
  FiClock,
  FiCode,
  FiGrid,
   FiHeart,
  FiLogOut,
  FiMenu,
  FiTrendingUp,
  FiUser,
  FiX,
  FiZap,
  FiBookOpen,
FiBookmark,
} from "react-icons/fi";

import { ApiError } from "@/services/api";
import { getMyProfile, logout } from "@/services/authService";
import type { ProfileUser } from "@/types/auth";
import NotificationBell from "@/components/NotificationBell";

const VIDEO_START_TIME = 1.5;

const navigation = [
  { href: "/dashboard", label: "Overview", icon: FiGrid },
  { href: "/dashboard/profile", label: "My Profile", icon: FiUser },
  { href: "/dashboard/attendance", label: "Attendance", icon: FiCalendar },
  { href: "/dashboard/attendance/scan", label: "QR Check-in", icon: FiCode },
  { href: "/dashboard/workouts", label: "My Workouts", icon: FiActivity },
  { href: "/dashboard/nutrition", label: "My Nutrition", icon: FiHeart, },
   { href: "/dashboard/classes", label: "Gym Classes", icon: FiBookOpen },
  { href: "/dashboard/bookings", label: "My Bookings", icon: FiBookmark },
  { href: "/dashboard/progress", label: "My Progress", icon: FiTrendingUp },
];

const quickLinks = [
  {
    href: "/dashboard/workouts",
    title: "My Workouts",
    description: "Explore your assigned training plans and exercises.",
    icon: FiActivity,
    number: "01",
    label: "Explore workouts",
  },
  {
    href: "/dashboard/attendance",
    title: "Attendance",
    description: "Review your gym visit history and activity.",
    icon: FiCalendar,
    number: "02",
    label: "View attendance",
  },
  {
    href: "/dashboard/progress",
    title: "My Progress",
    description: "Explore your fitness progress and achievements.",
    icon: FiTrendingUp,
    number: "03",
    label: "View progress",
  },
  {
    href: "/dashboard/profile",
    title: "My Profile",
    description: "Manage your personal account information.",
    icon: FiUser,
    number: "04",
    label: "Manage profile",
  },
    {
    href: "/dashboard/nutrition",
    title: "My Nutrition",
    description: "View your trainer-assigned nutrition plan and daily meals.",
    icon: FiHeart,
    number: "05",
    label: "View nutrition",
  },
    {
    href: "/dashboard/classes",
    title: "Gym Classes",
    description: "Explore available gym classes and reserve your spot.",
    icon: FiBookOpen,
    number: "06",
    label: "Explore classes",
  },
  {
    href: "/dashboard/bookings",
    title: "My Bookings",
    description: "View your class bookings and manage reservations.",
    icon: FiBookmark,
    number: "07",
    label: "View bookings",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.12,
    },
  },
};

const revealVariants = {
  hidden: {
    opacity: 0,
    y: 35,
    filter: "blur(8px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
};

export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await getMyProfile();

        if (active) {
          setUser(response.user);
        }
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Logout failed."
      );
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <div className="relative mx-auto h-14 w-14">
            <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
            <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-border border-t-primary" />
            <div className="absolute inset-3 rounded-full bg-primary/10" />
          </div>

          <p className="mt-6 text-sm font-medium tracking-wide text-muted">
            Preparing your experience...
          </p>
        </motion.div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <p role="alert" className="text-sm text-red-400">
          {error || "Dashboard unavailable."}
        </p>
      </main>
    );
  }

  const firstName = user.name.trim().split(" ")[0] || user.name;
  const initial = user.name.charAt(0).toUpperCase();

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Ambient background */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          animate={
            reduceMotion
              ? {}
              : {
                  x: [0, 45, -20, 0],
                  y: [0, 35, -15, 0],
                  scale: [1, 1.12, 0.95, 1],
                }
          }
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="gymflow-glow -right-48 -top-48 h-130 w-130"
        />

        <motion.div
          animate={
            reduceMotion
              ? {}
              : {
                  x: [0, -35, 25, 0],
                  y: [0, -25, 30, 0],
                  scale: [1, 0.9, 1.1, 1],
                }
          }
          transition={{
            duration: 27,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="gymflow-glow -bottom-64 -left-48 h-130 w-130"
        />

        <div className="gymflow-grid absolute inset-0 opacity-40" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(244,119,56,0.055),transparent_55%)]" />
      </div>

      {/* Mobile navigation drawer */}

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-40 cursor-default bg-black/75 backdrop-blur-sm"
            />

            <motion.aside
              initial={reduceMotion ? false : { x: -320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -320, opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 30,
              }}
              className="fixed inset-y-0 left-0 z-50 flex w-72.5 max-w-[85vw] flex-col border-r border-white/8 bg-[#191e25]/95 shadow-2xl backdrop-blur-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-7">
                <div>
                  <p className="text-xl font-black tracking-[0.22em] text-primary">
                    GYMFLOW
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted">
                    Member workspace
                  </p>
                </div>

                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-xl border border-white/10 p-2.5 text-muted transition duration-300 hover:border-primary hover:bg-primary/10 hover:text-primary"
                >
                  <FiX size={18} />
                </button>
              </div>

              <div className="border-b border-white/[0.07] p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-lg font-black text-primary">
                    {initial}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">
                      {user.name}
                    </p>
                    <p className="mt-1 text-xs capitalize text-primary">
                      {user.role}
                    </p>
                  </div>
                </div>
              </div>

              <nav className="flex-1 space-y-2 overflow-y-auto p-4">
                <p className="px-3 pb-3 pt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
                  Workspace
                </p>

                {navigation.map((item, index) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;

                  return (
                    <motion.div
                      key={item.href}
                      initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.055 }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-all duration-300 ${
                          active
                            ? "border-primary/25 bg-primary/10 text-primary shadow-[0_0_25px_rgba(244,119,56,0.08)]"
                            : "border-transparent text-muted hover:border-white/[0.07] hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <Icon
                          size={18}
                          className="transition-transform duration-300 group-hover:scale-110"
                        />

                        {item.label}

                        {active && (
                          <motion.span
                            layoutId="active-navigation"
                            className="ml-auto h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_10px_#F47738]"
                          />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>

              <div className="border-t border-white/[0.07] p-4">
                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-xl border border-red-500/20 px-4 py-3 text-sm font-semibold text-red-400 transition duration-300 hover:border-red-500/40 hover:bg-red-500/10 disabled:opacity-50"
                >
                  <FiLogOut size={18} />
                  {loggingOut ? "Logging out..." : "Logout"}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Dashboard content */}

      <div className="relative z-10 mx-auto max-w-360 px-4 py-5 sm:px-6 lg:px-10 lg:py-7">
        {/* Header */}

        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="gymflow-glass flex items-center justify-between rounded-2xl px-4 py-4 shadow-xl shadow-black/10 sm:px-6"
        >
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={reduceMotion ? undefined : { scale: 1.07 }}
              whileTap={reduceMotion ? undefined : { scale: 0.94 }}
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-muted transition duration-300 hover:border-primary hover:bg-primary/10 hover:text-primary"
            >
              <FiMenu size={21} />
            </motion.button>

            <div>
              <p className="text-xs font-black tracking-[0.22em] text-primary">
                GYMFLOW
              </p>
              <p className="text-xs font-medium text-muted sm:text-sm">
                Member workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-white/8 bg-white/3 px-3 py-2 sm:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>

              <span className="text-[11px] font-medium text-muted">
                Your workspace
              </span>
            </div>

            <NotificationBell />

            <Link
              href="/dashboard/profile"
              className="group flex items-center gap-2 rounded-xl border border-white/10 p-1.5 pr-3 transition-all duration-300 hover:border-primary/50 hover:bg-primary/6"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-sm font-black text-primary transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
                {initial}
              </span>

              <span className="hidden text-xs font-semibold sm:inline">
                Profile
              </span>
            </Link>
          </div>
        </motion.header>

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </motion.p>
        )}

        {/* Cinematic video hero */}

        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 35, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 1,
            delay: 0.12,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="group relative mt-7 min-h-107.5 overflow-hidden rounded-[28px] border border-white/10 bg-[#101827] shadow-2xl shadow-black/30 sm:min-h-120 lg:min-h-127.5"
        >
          <video
            autoPlay
            muted
            playsInline
            loop
            preload="auto"
            aria-hidden="true"
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;

              if (video.duration > VIDEO_START_TIME) {
                video.currentTime = VIDEO_START_TIME;
                void video.play().catch(() => {});
              }
            }}
            className="absolute inset-0 h-full w-full object-cover object-center"
            src="/videos/gym-background.mp4"
          />

          <div className="absolute inset-0 bg-linear-to-r from-[#0b1019] via-[#101827]/85 to-[#101827]/30" />
          <div className="absolute inset-0 bg-linear-to-t from-[#0b1019]/90 via-transparent to-[#0b1019]/25" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_40%,rgba(56,189,248,0.13),transparent_42%)]" />

          <motion.div
            animate={reduceMotion ? {} : { rotate: 360 }}
            transition={{
              duration: 48,
              repeat: Infinity,
              ease: "linear",
            }}
            className="pointer-events-none absolute -right-36 -top-56 h-130 w-130 rounded-full border border-primary/20"
          />

          <motion.div
            animate={
              reduceMotion
                ? {}
                : { rotate: -360, scale: [1, 1.06, 1] }
            }
            transition={{
              duration: 58,
              repeat: Infinity,
              ease: "linear",
            }}
            className="pointer-events-none absolute -right-20 -top-36 h-100 w-100 rounded-full border border-sky-200/10"
          />

          <div className="relative flex min-h-107.5 items-center px-6 py-14 sm:min-h-120 sm:px-10 lg:min-h-127.5 lg:px-16">
            <div className="max-w-2xl">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.7 }}
                className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-black/30 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300 backdrop-blur-md sm:text-xs"
              >
                <FiZap size={14} />
                Your fitness journey continues
              </motion.div>

              <motion.h1
                initial={reduceMotion ? false : { opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.52, duration: 0.8 }}
                className="mt-7 text-4xl font-black leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-7xl"
              >
                Welcome back,
                <span className="gymflow-gradient-text mt-2 block">
                  {firstName}.
                </span>
              </motion.h1>

              <motion.p
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7, duration: 0.7 }}
                className="mt-6 max-w-lg text-sm leading-7 text-slate-200 sm:text-base"
              >
                Every visit is progress. Every workout is a step forward.
                Your personal fitness space is ready.
              </motion.p>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.86, duration: 0.7 }}
                className="mt-9 flex flex-wrap gap-3"
              >
                <Link
                  href="/dashboard/attendance/scan"
                  className="gymflow-shine group/button inline-flex items-center gap-3 rounded-xl bg-primary px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/35"
                >
                  <FiCode size={18} />
                  Scan QR
                  <FiArrowUpRight className="transition-transform duration-300 group-hover/button:translate-x-1 group-hover/button:-translate-y-1" />
                </Link>

                <Link
                  href="/dashboard/workouts"
                  className="inline-flex items-center gap-3 rounded-xl border border-white/25 bg-slate-950/35 px-5 py-3.5 text-sm font-bold text-white backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-white/50 hover:bg-slate-950/55"
                >
                  Explore Workouts
                  <FiChevronRight size={17} />
                </Link>
              </motion.div>
            </div>
          </div>

          <div className="absolute bottom-7 right-8 hidden items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70 lg:flex">
            <span className="h-px w-10 bg-primary" />
            Stay consistent
          </div>

          <div className="pointer-events-none absolute bottom-0 left-0 h-1 w-full origin-left bg-linear-to-r from-primary via-sky-300 to-transparent opacity-90" />
        </motion.section>

        {/* Section heading */}

        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
          className="mb-6 mt-14 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-primary">
              Your personal space
            </p>

            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Explore your workspace
              <span className="text-primary">.</span>
            </h2>

            <p className="mt-2 text-sm text-muted">
              Everything you need to stay connected with your fitness journey.
            </p>
          </div>

          <div className="hidden items-center gap-2 text-xs text-muted sm:flex">
            <FiClock className="text-primary" />
            Your fitness, your pace
          </div>
        </motion.section>

        {/* Animated feature cards */}

        <motion.section
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.href}
                variants={revealVariants}
                whileHover={
                  reduceMotion
                    ? undefined
                    : {
                        y: -10,
                        scale: 1.015,
                        transition: {
                          type: "spring",
                          stiffness: 260,
                          damping: 18,
                        },
                      }
                }
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                className="h-full"
              >
                <Link
                  href={item.href}
                  className="gymflow-card gymflow-shine group relative flex h-full min-h-62.5 flex-col rounded-2xl p-6 shadow-lg shadow-black/10"
                >
                  <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/4.5 blur-3xl transition-all duration-700 group-hover:bg-primary/17" />

                  <div className="relative flex items-center justify-between">
                    <motion.div
                      whileHover={
                        reduceMotion ? undefined : { rotate: -8, scale: 1.1 }
                      }
                      className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-[0_0_25px_rgba(244,119,56,0.06)]"
                    >
                      <Icon size={22} />
                    </motion.div>

                    <span className="text-xs font-bold tracking-[0.15em] text-white/25 transition-colors group-hover:text-primary/70">
                      {item.number}
                    </span>
                  </div>

                  <div className="relative mt-8">
                    <h3 className="text-lg font-bold text-white transition-colors duration-300 group-hover:text-primary">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-muted">
                      {item.description}
                    </p>
                  </div>

                  <div className="relative mt-auto flex items-center justify-between pt-6">
                    <span className="text-xs font-bold text-primary">
                      {item.label}
                    </span>

                    <motion.span
                      whileHover={reduceMotion ? undefined : { rotate: 45 }}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-muted transition-all duration-300 group-hover:border-primary/40 group-hover:bg-primary/10 group-hover:text-primary"
                    >
                      <FiArrowUpRight size={16} />
                    </motion.span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.section>

        {/* Bottom feature banner */}

        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
          className="gymflow-shine relative mt-9 overflow-hidden rounded-2xl border border-primary/20 bg-linear-to-r from-[#29231f] via-[#24262a] to-[#20262e] p-6 sm:p-9"
        >
          <motion.div
            animate={reduceMotion ? {} : { rotate: 360 }}
            transition={{
              duration: 38,
              repeat: Infinity,
              ease: "linear",
            }}
            className="pointer-events-none absolute -right-24 -top-40 h-80 w-80 rounded-full border border-primary/15"
          />

          <div className="pointer-events-none absolute -right-10 bottom-0 h-44 w-44 rounded-full bg-primary/8 blur-[70px]" />

          <div className="relative flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">
                <FiZap size={15} />
                Keep moving forward
              </div>

              <h2 className="mt-3 text-2xl font-black tracking-tight text-white">
                Small steps. Stronger you.
              </h2>

              <p className="mt-3 text-sm leading-7 text-gray-400">
                Build consistency, show up for yourself, and keep working
                towards your fitness goals. Your journey is yours to own.
              </p>
            </div>

            <Link
              href="/dashboard/progress"
              className="gymflow-shine inline-flex shrink-0 items-center justify-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-5 py-3.5 text-sm font-bold text-orange-300 transition duration-300 hover:-translate-y-1 hover:bg-primary/20"
            >
              Explore progress
              <FiArrowUpRight size={17} />
            </Link>
          </div>
        </motion.section>

        <motion.footer
          initial={reduceMotion ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="py-10 text-center text-[11px] tracking-wide text-muted/70"
        >
          © {new Date().getFullYear()} GYMFLOW. Built for your fitness journey.
        </motion.footer>
      </div>
    </main>
  );
}