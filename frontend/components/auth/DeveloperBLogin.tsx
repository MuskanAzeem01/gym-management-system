
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

import {
  FiActivity,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiArrowRight,
} from "react-icons/fi";

import api from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/auth/login", {
        email,
        password,
      });

      if (!response.data.success) {
        setError(response.data.message || "Login failed.");
        return;
      }

      const userResponse = await api.get("/auth/me");

      const payload = userResponse.data;

      const user =
        payload.user ||
        payload.data?.user ||
        payload.data ||
        payload;

      const role = user?.role?.toLowerCase();

      const params = new URLSearchParams(window.location.search);
      const redirectUrl = params.get("redirect");

      const isValidPurchaseRedirect =
        !!redirectUrl &&
        redirectUrl.startsWith("/membership/purchase/") &&
        !redirectUrl.startsWith("//");

      if (role === "admin") {
        router.replace("/dashboard");
      } else if (role === "trainer") {
        router.replace("/trainer");
      } else if (role === "member") {
        router.replace("/member-booking");
      } else if (role === "user") {
        if (isValidPurchaseRedirect) {
          router.replace(redirectUrl);
        } else {
          router.replace("/");
        }
      } else {
        setError("Your account role is not authorized.");
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Login failed. Please check your credentials."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background lg:grid lg:grid-cols-2">
      {/* LEFT SIDE - LOGIN FORM */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="mb-12 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary">
              <FiActivity className="text-2xl text-background" />
            </div>

            <span className="text-2xl font-bold tracking-wide text-foreground">
              GYMFLOW
            </span>
          </div>

          <div className="mb-8">
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">
              Secure Portal Access
            </p>

            <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
              Welcome Back!
            </h1>

            <p className="mt-3 text-sm leading-6 text-muted">
              Sign in to access your GymFlow account.
              You will be redirected to your dashboard.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Email Address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 transition focus-within:border-primary">
                <FiMail className="shrink-0 text-muted" />

                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent py-4 text-sm text-foreground outline-none placeholder:text-muted"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 transition focus-within:border-primary">
                <FiLock className="shrink-0 text-muted" />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent py-4 text-sm text-foreground outline-none placeholder:text-muted"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-muted hover:text-primary"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-primary py-4 font-semibold text-background transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <FiArrowRight />}
            </button>
          </form>

          <p className="mt-10 text-center text-xs text-muted">
            Secure Access · GymFlow © 2026
          </p>
        </div>
      </section>

      {/* RIGHT SIDE - VISUAL PANEL */}
      <section className="relative hidden min-h-screen overflow-hidden bg-surface lg:flex lg:items-center lg:justify-center">
        <div className="absolute inset-0 bg-linear-to-br from-primary/20 via-transparent to-background/90" />

        <div className="relative z-10 mx-auto max-w-lg px-10">
          <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/40 bg-primary/10">
            <FiActivity className="text-4xl text-primary" />
          </div>

          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-primary">
            Welcome to GymFlow
          </p>

          <h2 className="text-5xl font-bold leading-tight text-foreground">
            BUILD
            <span className="block text-primary">STRONGER.</span>
            MANAGE
            <span className="block">SMARTER.</span>
          </h2>

          <p className="mt-6 max-w-md text-base leading-7 text-muted">
            Your complete gym management platform.
            Access your personalized dashboard and
            manage your gym activities.
          </p>

          <div className="mt-12 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-background/60 p-5">
              <FiActivity className="mb-3 text-2xl text-primary" />

              <p className="font-semibold text-foreground">
                Smart Management
              </p>

              <p className="mt-1 text-xs text-muted">
                Everything organized.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-background/60 p-5">
              <FiLock className="mb-3 text-2xl text-primary" />

              <p className="font-semibold text-foreground">
                Secure Access
              </p>

              <p className="mt-1 text-xs text-muted">
                Protected user portals.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}