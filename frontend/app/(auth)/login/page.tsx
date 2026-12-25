
import { Suspense } from "react";
import LoginForm from "./LoginForm";

interface LoginPageProps {
  searchParams: Promise<{
    verified?: string | string[];
    reset?: string | string[];
  }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  const verified = Array.isArray(params.verified)
    ? params.verified[0] === "1"
    : params.verified === "1";

  const reset = Array.isArray(params.reset)
    ? params.reset[0] === "1"
    : params.reset === "1";

  return <LoginForm verified={verified} reset={reset} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-muted">Loading login...</p>
        </main>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
