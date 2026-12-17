
import Link from "next/link";

const sections = [
  {
    title: "Member Management",
    description: "View members, manage their accounts and access member profiles.",
    href: "/admin/members",
    label: "Manage Members",
    icon: "♙",
    accent: "text-orange-400",
    iconBg: "bg-orange-500/10",
  },
  {
    title: "Attendance Management",
    description: "Manage attendance records, manual check-in and QR attendance.",
    href: "/admin/attendance",
    label: "Manage Attendance",
    icon: "◷",
    accent: "text-teal-400",
    iconBg: "bg-teal-500/10",
  },
  {
    title: "Workout Management",
    description: "Manage exercises and create workout plans for members.",
    href: "/admin/workouts",
    label: "Manage Workouts",
    icon: "✦",
    accent: "text-violet-400",
    iconBg: "bg-violet-500/10",
  },
  {
    title: "Progress Tracking",
    description: "Track member progress, measurements and progress history.",
    href: "/admin/progress",
    label: "View Progress",
    icon: "↗",
    accent: "text-sky-400",
    iconBg: "bg-sky-500/10",
  },
  {
    title: "Notifications",
    description: "Create notifications and manage member updates.",
    href: "/admin/notifications",
    label: "Open Notifications",
    icon: "♧",
    accent: "text-amber-400",
    iconBg: "bg-amber-500/10",
  },
];

export default function AdminDashboardPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">

      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-xl sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-52 h-56 w-56 rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-7">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Admin Workspace
            </span>

            <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">
              Welcome to <span className="text-primary">GYMFLOW</span>
            </h2>

            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              Your central workspace for managing gym operations,
              members, attendance and fitness activities.
            </p>
          </div>

          <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-primary/20 bg-primary/10 text-5xl shadow-lg shadow-primary/5">
            🏋️
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Control Center
            </p>
            <h3 className="mt-2 text-2xl font-bold">
              Management Modules
            </h3>
            <p className="mt-1 text-sm text-muted">
              Access and manage your gym departments.
            </p>
          </div>

          <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted">
            {sections.length} Modules
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {sections.map((section, index) => (
            <article
              key={section.href}
              className="group flex flex-col rounded-2xl border border-border bg-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${section.iconBg} ${section.accent}`}
                >
                  {section.icon}
                </div>

                <span className="text-xs font-bold tracking-widest text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <h4 className="mt-6 text-lg font-bold transition group-hover:text-primary">
                {section.title}
              </h4>

              <p className="mt-2 flex-1 text-sm leading-6 text-muted">
                {section.description}
              </p>

              <Link
                href={section.href}
                className={`mt-6 inline-flex w-fit items-center gap-2 text-sm font-bold transition-all group-hover:gap-3 ${section.accent}`}
              >
                {section.label}
                <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-5 text-center text-xs text-muted">
        GYMFLOW Admin Workspace · Manage smarter. Train stronger.
      </footer>
    </div>
  );
}
