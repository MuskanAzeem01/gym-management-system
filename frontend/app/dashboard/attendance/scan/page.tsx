
import Link from "next/link";
import QRScanner from "../QRScanner";

export default function AttendanceScanPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center justify-between gap-3 border-b border-border pb-5">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-primary">
              GYMFLOW
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              QR Attendance
            </h1>
          </div>

          <Link
            href="/dashboard"
            className="rounded-lg border border-border px-3 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary"
          >
            Dashboard
          </Link>
        </header>

        <QRScanner />
      </div>
    </main>
  );
}
