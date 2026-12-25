
import { Suspense } from "react";
import VerificationForm from "./VerificationForm";

interface VerifyEmailPageProps {
  searchParams: Promise<{
    email?: string | string[];
  }>;
}

async function VerificationContent({
  searchParams,
}: VerifyEmailPageProps) {
  const params = await searchParams;

  const email = Array.isArray(params.email)
    ? params.email[0] ?? ""
    : params.email ?? "";

  return <VerificationForm email={email} />;
}

export default function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background px-4">
          <div className="text-center">
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary" />
            <p className="text-sm text-muted">
              Loading email verification...
            </p>
          </div>
        </main>
      }
    >
      <VerificationContent searchParams={searchParams} />
    </Suspense>
  );
}
