
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { ApiError } from "@/services/api";
import { login } from "@/services/authService";

interface LoginFormProps {
  verified: boolean;
  reset?: boolean;
}

export default function LoginForm({
  verified,
  reset = false,
}: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);

    try {
      const response = await login({
        email: normalizedEmail,
        password,
      });

      // Authentication cookies are set automatically by the backend.
      // JWT is never stored in localStorage or sessionStorage.

      switch (response.user.role) {
        case "admin":
          router.replace("/admin/dashboard");
          return;

        case "trainer":
          router.replace("/trainer");
          return;

        case "member":
        case "user": {
          const redirect = searchParams.get("redirect");

          // Return to membership plans after login.
          if (redirect === "plans") {
            router.replace("/#plans");
            return;
          }

          // Preserve the selected membership plan after login.
          if (
            redirect &&
            redirect.startsWith("/membership/purchase/") &&
            !redirect.startsWith("//")
          ) {
            router.replace(redirect);
          } else {
            // Members and normal users return to the public homepage.
            router.replace("/");
          }

          return;
        }

        default:
          setError(
            "Your account role is not recognized. Please contact support."
          );
          setLoading(false);
          return;
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        err.code === "EMAIL_NOT_VERIFIED"
      ) {
        router.push(
          `/verify-email?email=${encodeURIComponent(normalizedEmail)}`
        );
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-background px-4 py-3.5 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-xl font-black text-white">
              G
            </span>

            <span className="text-2xl font-bold tracking-tight">
              Gym<span className="text-primary">Flow</span>
            </span>
          </Link>

          <p className="mt-3 text-sm text-muted">
            Welcome back. Your fitness journey continues here.
          </p>
        </div>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-2xl sm:p-8">
          <div className="mb-7">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Welcome back
            </p>

            <h1 className="text-2xl font-bold">
              Sign in to GymFlow
            </h1>

            <p className="mt-2 text-sm text-muted">
              Enter your account details to continue.
            </p>
          </div>

          {verified && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
            >
              Your email has been verified successfully. You can now log in.
            </div>
          )}

          {reset && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm leading-6 text-success"
            >
              Password reset successful. Please login with your new password.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                maxLength={254}
                required
                className={inputClass}
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-sm font-medium"
                >
                  Password
                </label>

                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  required
                  className={`${inputClass} pr-16`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  className="absolute inset-y-0 right-4 text-xs font-semibold text-muted transition hover:text-primary"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !email.trim() || !password}
              className="w-full rounded-xl bg-primary px-4 py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-primary hover:underline"
            >
              Create account
            </Link>
          </p>
        </section>

        <p className="mt-6 text-center text-xs text-muted">
          Secure access to your GymFlow account.
        </p>
      </div>
    </main>
  );
}
