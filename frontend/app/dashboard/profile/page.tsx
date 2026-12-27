"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { ApiError } from "@/services/api";
import {
  getMyProfile,
  logout,
  updateMyProfile,
} from "@/services/authService";
import type { ProfileUser } from "@/types/auth";

export default function ProfilePage() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fadeUp = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 22 },
    visible: { opacity: 1, y: 0 },
  };

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await getMyProfile();

        if (active) {
          setUser(response.user);
          setName(response.user.name);
          setPhone(response.user.phone);
        }
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error ? err.message : "Unable to load profile."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || cleanName.length > 80) {
      setError("Name must be between 1 and 80 characters.");
      return;
    }

    if (!cleanPhone || cleanPhone.length > 20) {
      setError("Please enter a valid phone number.");
      return;
    }

    setSaving(true);

    try {
      const response = await updateMyProfile({
        name: cleanName,
        phone: cleanPhone,
      });

      setUser((previous) =>
        previous ? { ...previous, ...response.user } : previous
      );
      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error ? err.message : "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed.");
      setLoggingOut(false);
    }
  };

  const inputClass =
    "mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  const buttonMotion = {
    whileHover: shouldReduceMotion ? {} : { y: -2, scale: 1.02 },
    whileTap: shouldReduceMotion ? {} : { scale: 0.97 },
    transition: { duration: 0.2 },
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <motion.div
            animate={shouldReduceMotion ? {} : { rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="mx-auto h-10 w-10 rounded-full border-4 border-border border-t-primary"
          />
          <p className="mt-4 text-sm text-muted">Loading profile...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-red-400"
        >
          {error || "Profile unavailable."}
        </motion.p>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-primary/10 blur-[110px]" />
      <div className="pointer-events-none absolute -right-32 bottom-10 h-72 w-72 rounded-full bg-teal-500/5 blur-[110px]" />

      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: {
            transition: {
              staggerChildren: shouldReduceMotion ? 0 : 0.12,
            },
          },
        }}
        className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10"
      >
        {/* Header */}
        <motion.header
          variants={fadeUp}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface/90 p-4 shadow-lg backdrop-blur-xl sm:p-5"
        >
          {/* Left Side: Back Arrow + Profile Title */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <motion.div {...buttonMotion}>
              <Link
                href="/dashboard"
                aria-label="Back to Dashboard"
                title="Back to Dashboard"
                className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background/60 text-muted transition-all duration-300 hover:border-primary hover:bg-primary/10 hover:text-primary"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="transition-transform duration-300 group-hover:-translate-x-1"
                >
                  <path d="M19 12H5" />
                  <path d="m12 19-7-7 7-7" />
                </svg>
              </Link>
            </motion.div>

            <div className="min-w-0">
              <Link
                href="/dashboard"
                className="text-xs font-extrabold tracking-[0.2em] text-primary"
              >
                GYMFLOW
              </Link>

              <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                My Profile
              </h1>

              <p className="mt-1 hidden text-sm text-muted sm:block">
                Manage your personal account details.
              </p>
            </div>
          </div>

          {/* Right Side: Logout */}
          <motion.button
            {...buttonMotion}
            onClick={handleLogout}
            disabled={loggingOut}
            className="shrink-0 rounded-xl border border-red-500/30 px-3 py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50 sm:px-4 sm:text-sm"
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </motion.button>
        </motion.header>

        {/* Profile Card */}
        <motion.section
          variants={fadeUp}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="mt-7 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-black/10"
        >
          <div className="relative h-2 overflow-hidden bg-border">
            <motion.div
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-primary via-orange-400 to-teal-400"
            />
          </div>

          <div className="p-6 sm:p-8">
            {/* Profile Heading */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
              <div className="flex items-center gap-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, type: "spring" }}
                  whileHover={shouldReduceMotion ? {} : { rotate: -5, scale: 1.06 }}
                  className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-2xl font-extrabold text-primary ring-1 ring-primary/20"
                >
                  {user.name.charAt(0).toUpperCase()}
                </motion.div>

                <div>
                  <h2 className="text-xl font-bold">{user.name}</h2>
                  <p className="mt-1 text-sm capitalize text-teal-400">
                    {user.role} Account
                  </p>
                </div>
              </div>

              {!editing && (
                <motion.button
                  {...buttonMotion}
                  onClick={() => {
                    setName(user.name);
                    setPhone(user.phone);
                    setError("");
                    setSuccess("");
                    setEditing(true);
                  }}
                  className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:brightness-110"
                >
                  Edit Profile
                </motion.button>
              )}
            </div>

            {/* Feedback Messages */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.p
                  key="error"
                  role="alert"
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  className="mt-5 overflow-hidden rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
                >
                  {error}
                </motion.p>
              )}

              {success && (
                <motion.p
                  key="success"
                  role="status"
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  className="mt-5 overflow-hidden rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success"
                >
                  {success}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Edit Form / Profile Details */}
            <AnimatePresence mode="wait">
              {editing ? (
                <motion.form
                  key="edit-form"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleSave}
                  className="mt-6 space-y-5"
                >
                  <div>
                    <label htmlFor="name" className="text-sm font-medium">
                      Full Name
                    </label>
                    <input
                      id="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={80}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="phone" className="text-sm font-medium">
                      Phone Number
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      maxLength={20}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <motion.button
                      {...buttonMotion}
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </motion.button>

                    <motion.button
                      {...buttonMotion}
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setName(user.name);
                        setPhone(user.phone);
                        setEditing(false);
                        setError("");
                      }}
                      className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-muted transition hover:border-primary hover:text-primary"
                    >
                      Cancel
                    </motion.button>
                  </div>
                </motion.form>
              ) : (
                <motion.div
                  key="profile-details"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35 }}
                  className="mt-6 grid gap-4 sm:grid-cols-2"
                >
                  {[
                    {
                      label: "Email Address",
                      value: user.email,
                      breakAll: true,
                    },
                    {
                      label: "Phone Number",
                      value: user.phone || "Not provided",
                    },
                    {
                      label: "Account Role",
                      value: user.role,
                      color: "text-teal-400",
                    },
                    {
                      label: "Account Status",
                      value: user.isActive ? "Active" : "Inactive",
                      color: user.isActive ? "text-success" : "text-red-400",
                    },
                  ].map((item, index) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: shouldReduceMotion ? 0 : index * 0.08,
                      }}
                      whileHover={
                        shouldReduceMotion
                          ? {}
                          : { y: -4, borderColor: "rgba(244,119,56,0.45)" }
                      }
                      className="rounded-xl border border-border bg-background/60 p-5 transition-colors"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        {item.label}
                      </p>

                      <p
                        className={`mt-2 text-sm font-semibold ${
                          item.color || ""
                        } ${item.breakAll ? "break-all" : ""}`}
                      >
                        {item.value}
                      </p>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        <motion.p
          variants={fadeUp}
          className="mt-6 text-center text-xs text-muted"
        >
          Your account information is securely managed by GymFlow.
        </motion.p>
      </motion.div>
    </main>
  );
}