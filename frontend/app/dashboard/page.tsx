
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/services/api";
import {
  getMyProfile,
  logout,
  updateMyProfile,
} from "@/services/authService";
import type { ProfileUser } from "@/types/auth";

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [editing, setEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        const response = await getMyProfile();

        if (isMounted) {
          setUser(response.user);
          setName(response.user.name);
          setPhone(response.user.phone);
        }
      } catch (err) {
        if (!isMounted) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your profile."
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleEdit = () => {
    if (!user) return;

    setName(user.name);
    setPhone(user.phone);
    setError("");
    setSuccess("");
    setEditing(true);
  };

  const handleCancel = () => {
    if (!user) return;

    setName(user.name);
    setPhone(user.phone);
    setError("");
    setEditing(false);
  };

  const handleUpdateProfile = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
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

    setSavingProfile(true);

    try {
      const response = await updateMyProfile({
        name: cleanName,
        phone: cleanPhone,
      });

      setUser((previousUser) =>
        previousUser
          ? { ...previousUser, ...response.user }
          : previousUser
      );

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");
    setSuccess("");

    try {
      await logout();

      // Reset state before navigating to login.
      setLoggingOut(false);

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Logout failed. Please try again."
      );

      setLoggingOut(false);
    }
  };

  const inputClass =
    "mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="mt-4 text-sm text-muted">
            Verifying your session...
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6">
        <p className="text-sm text-muted">
          {error || "Unable to load dashboard."}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-sm font-semibold tracking-widest text-primary">
              GYMFLOW
            </p>

            <h1 className="mt-2 text-2xl font-bold">
              Dashboard
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </header>

        <section className="mt-10 rounded-2xl border border-border bg-surface p-7 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-muted">
                Welcome back,
              </p>

              <h2 className="mt-2 text-3xl font-bold">
                {user.name}
              </h2>
            </div>

            {!editing && (
              <button
                type="button"
                onClick={handleEdit}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
              >
                Edit Profile
              </button>
            )}
          </div>

          {editing ? (
            <form
              onSubmit={handleUpdateProfile}
              className="mt-8 space-y-5"
            >
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium"
                >
                  Full Name
                </label>

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium"
                >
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
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={savingProfile}
                  className="rounded-xl border border-border px-6 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-border p-5">
                <p className="text-sm text-muted">Email</p>
                <p className="mt-2 break-all font-medium">
                  {user.email}
                </p>
              </div>

              <div className="rounded-xl border border-border p-5">
                <p className="text-sm text-muted">Phone</p>
                <p className="mt-2 font-medium">
                  {user.phone}
                </p>
              </div>

              <div className="rounded-xl border border-border p-5">
                <p className="text-sm text-muted">Account Role</p>
                <p className="mt-2 font-medium capitalize">
                  {user.role}
                </p>
              </div>

              <div className="rounded-xl border border-border p-5">
                <p className="text-sm text-muted">Account Status</p>
                <p className="mt-2 font-medium text-success">
                  {user.isActive ? "Active" : "Inactive"}
                </p>
              </div>
            </div>
          )}
        </section>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="mt-5 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success"
          >
            {success}
          </p>
        )}
      </div>
    </main>
  );
}
