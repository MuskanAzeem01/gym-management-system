
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/services/api";
import {
  verifyEmail,
  resendVerificationOTP,
} from "@/services/authService";

interface VerificationFormProps {
  email: string;
}

export default function VerificationForm({
  email,
}: VerificationFormProps) {
  const router = useRouter();

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => {
      setCooldown((previous) => previous - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!email) {
      setError("Email address is missing. Please register again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const response = await verifyEmail({ email, otp });

      setMessage(response.message);

      router.push("/login?verified=1");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Email verification failed. Please try again."
      );

      if (err instanceof ApiError && err.status === 429) {
        setCooldown(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");

    if (!email) {
      setError("Email address is missing. Please register again.");
      return;
    }

    setResending(true);

    try {
      const response = await resendVerificationOTP({ email });

      setMessage(response.message);
      setCooldown(60);
      setOtp("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to request a new code. Please try again."
      );
    } finally {
      setResending(false);
    }
  };

  if (!email) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
          <h1 className="text-2xl font-bold">Email required</h1>
          <p className="mt-3 text-sm text-muted">
            Please register first to receive your verification code.
          </p>
          <Link
            href="/signup"
            className="mt-6 inline-block rounded-xl bg-primary px-6 py-3 font-semibold text-white"
          >
            Go to signup
          </Link>
        </section>
      </main>
    );
  }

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
        </div>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-2xl sm:p-8">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-3xl">
              <span aria-hidden="true">✉</span>
            </div>

            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Email verification
            </p>

            <h1 className="text-2xl font-bold">
              Verify your email
            </h1>

            <p className="mt-3 text-sm leading-6 text-muted">
              We sent a 6-digit verification code to
            </p>

            <p className="mt-1 break-all text-sm font-semibold text-foreground">
              {email}
            </p>
          </div>

          <form onSubmit={handleVerify} className="space-y-5">
            <div>
              <label
                htmlFor="otp"
                className="mb-3 block text-center text-sm font-medium"
              >
                Enter verification code
              </label>

              <input
                id="otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                value={otp}
                onChange={(event) => {
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                  setError("");
                }}
                maxLength={6}
                required
                className="w-full rounded-xl border border-border bg-background px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-foreground outline-none transition placeholder:text-muted/40 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              >
                {error}
              </div>
            )}

            {message && (
              <div
                role="status"
                className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full rounded-xl bg-primary px-4 py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify email"}
            </button>
          </form>

          <div className="mt-7 border-t border-border pt-6 text-center">
            <p className="text-sm text-muted">
              Didn&apos;t receive the code?
            </p>

            <button
              type="button"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="mt-3 text-sm font-semibold text-primary transition hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending
                ? "Sending..."
                : cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : "Resend verification code"}
            </button>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-muted">
          Verification codes expire after 10 minutes.
        </p>
      </div>
    </main>
  );
}
