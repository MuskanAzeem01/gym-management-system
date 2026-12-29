"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  FiArrowLeft,
  FiCamera,
  FiShield,
  FiZap,
} from "react-icons/fi";

import QRScanner from "../QRScanner";

export default function AttendanceScanPage() {
  const reduceMotion = useReducedMotion();

  const fadeUp = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary/10 blur-[110px]" />
        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-orange-500/5 blur-[110px]" />
        <div className="gymflow-grid absolute inset-0 opacity-20" />
      </div>

      <div className="relative mx-auto max-w-4xl">

        {/* Header */}
        <motion.header
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="mb-10 flex items-center justify-between gap-4"
        >
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              aria-label="Back to dashboard"
              className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface/80 transition-all duration-300 hover:border-primary hover:bg-primary hover:text-white"
            >
              <FiArrowLeft
                size={19}
                className="transition-transform duration-300 group-hover:-translate-x-1"
              />
            </Link>

            <div className="min-w-0">
              <p className="text-[10px] font-extrabold tracking-[0.3em] text-primary sm:text-xs">
                GYMFLOW / ATTENDANCE
              </p>
              <h1 className="mt-1 truncate text-xl font-black tracking-tight sm:text-2xl">
                QR Check-in
              </h1>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 sm:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="text-xs font-semibold text-emerald-400">
              Secure Scanner
            </span>
          </div>
        </motion.header>

        {/* Hero */}
        <motion.section
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          transition={{ duration: 0.65, delay: 0.1, ease: "easeOut" }}
          className="mb-8 text-center"
        >
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-[0_0_45px_rgba(244,119,56,0.12)]">
            <FiCamera size={29} />
          </div>

          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-primary">
            Fast · Simple · Secure
          </p>

          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            Mark Your <span className="gymflow-gradient-text">Attendance</span>
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted sm:text-base">
            Scan your GymFlow QR code to record your attendance quickly and securely.
          </p>
        </motion.section>

        {/* Scanner container */}
        <motion.section
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
          className="gymflow-glass gymflow-shine relative overflow-hidden rounded-3xl border border-border p-3 shadow-2xl sm:p-6"
        >
          <div className="pointer-events-none absolute left-0 top-0 h-32 w-32 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-32 w-32 rounded-full bg-orange-500/5 blur-3xl" />

          <div className="relative mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h3 className="text-base font-bold sm:text-lg">
                Attendance Scanner
              </h3>
              <p className="mt-1 text-xs text-muted">
                Position the QR code inside the scanning area.
              </p>
            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FiZap size={19} />
            </div>
          </div>

          <div className="relative rounded-2xl border border-border bg-background/60 p-2 sm:p-4">
            <QRScanner />
          </div>

          <div className="relative mt-5 flex items-start gap-3 rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-4">
            <FiShield className="mt-0.5 shrink-0 text-emerald-400" size={18} />
            <div>
              <p className="text-sm font-semibold text-foreground">
                Secure Attendance Verification
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                Your attendance is processed through GymFlow's secure verification system.
              </p>
            </div>
          </div>
        </motion.section>

        {/* Bottom information */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="mt-7 text-center"
        >
          <p className="text-xs text-muted">
            Need help? Contact your gym administrator.
          </p>
          <p className="mt-3 text-[10px] font-bold tracking-[0.25em] text-muted/50">
            GYMFLOW · YOUR FITNESS JOURNEY
          </p>
        </motion.div>

      </div>
    </main>
  );
}