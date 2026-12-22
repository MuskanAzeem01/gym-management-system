
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError } from "@/services/api";
import {
  getMyProfile,
  logout,
  updateMyProfile,
} from "@/services/authService";
import type { ProfileUser } from "@/types/auth";

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary" />
          <p className="mt-4 text-sm text-muted">Loading profile...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <p className="text-sm text-red-400">{error || "Profile unavailable."}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
          <div>
            <Link href="/dashboard" className="text-xs font-extrabold tracking-[0.2em] text-primary">
              GYMFLOW
            </Link>
            <h1 className="mt-2 text-2xl font-bold">My Profile</h1>
            <p className="mt-1 text-sm text-muted">Manage your personal account details.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-muted transition hover:border-primary hover:text-primary"
            >
              Back to Dashboard
            </Link>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>

        <section className="mt-7 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
          <div className="h-2 bg-gradient-to-r from-primary via-orange-400 to-teal-400" />

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-2xl font-extrabold text-primary">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{user.name}</h2>
                  <p className="mt-1 text-sm capitalize text-teal-400">
                    {user.role} Account
                  </p>
                </div>
              </div>

              {!editing && (
                <button
                  onClick={() => {
                    setName(user.name);
                    setPhone(user.phone);
                    setError("");
                    setSuccess("");
                    setEditing(true);
                  }}
                  className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"
                >
                  Edit Profile
                </button>
              )}
            </div>

            {error && (
              <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            {success && (
              <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success">
                {success}
              </p>
            )}

            {editing ? (
              <form onSubmit={handleSave} className="mt-6 space-y-5">
                <div>
                  <label htmlFor="name" className="text-sm font-medium">Full Name</label>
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
                  <label htmlFor="phone" className="text-sm font-medium">Phone Number</label>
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
                    disabled={saving}
                    className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                  <button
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
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-background/60 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Email Address</p>
                  <p className="mt-2 break-all text-sm font-semibold">{user.email}</p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Phone Number</p>
                  <p className="mt-2 text-sm font-semibold">{user.phone || "Not provided"}</p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Account Role</p>
                  <p className="mt-2 text-sm font-semibold capitalize text-teal-400">{user.role}</p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Account Status</p>
                  <p className={`mt-2 text-sm font-semibold ${user.isActive ? "text-success" : "text-red-400"}`}>
                    {user.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
