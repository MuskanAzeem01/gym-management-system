
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  FiActivity,
  FiHome,
  FiMenu,
  FiX,
  FiTarget,
  FiUser,
} from "react-icons/fi";

export default function TrainerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigation = [
   
  {
    name: "Dashboard",
    href: "/trainer",
    icon: FiHome,
  },
  {
    name: "Nutrition",
    href: "/trainer/nutrition",
    icon: FiTarget,
  },
];


  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* Mobile Header */}
      <header className="flex items-center justify-between border-b border-border bg-surface px-5 py-4 lg:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
            <FiActivity className="text-xl text-background" />
          </div>

          <span className="text-lg font-bold">GymFlow</span>
        </div>

        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg border border-border p-2 text-muted"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <FiX size={20} /> : <FiMenu size={20} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center gap-3 border-b border-border px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <FiActivity className="text-2xl text-background" />
          </div>

          <div>
            <h1 className="text-xl font-bold">GymFlow</h1>
            <p className="text-[10px] tracking-widest text-muted">
              TRAINER PORTAL
            </p>
          </div>
        </div>

        {/* Navigation */}
        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                    active
                      ? "border border-primary/20 bg-primary/10 font-semibold text-primary"
                      : "text-muted hover:bg-background hover:text-foreground"
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="mt-auto border-t border-border p-5">
          <div className="flex items-center gap-3 rounded-xl bg-background p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
              <FiUser size={20} />
            </div>

            <div>
              <p className="text-sm font-semibold">Trainer Account</p>
              <p className="text-xs text-muted">Trainer</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          aria-label="Close navigation"
        />
      )}

      {/* Main Content */}
      <main className="min-h-screen lg:ml-64">
        {children}
      </main>
    </div>
  );
}
