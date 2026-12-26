
"use client";

import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  FiUsers,
  FiUserCheck,
  FiActivity,
  FiTrendingUp,
  FiPackage,
  FiTool,
  FiAlertCircle,
  FiRefreshCw,
  FiCalendar,
  FiCheckCircle,
  FiDollarSign,
} from "react-icons/fi";

import type { IconType } from "react-icons";
import api from "@/lib/api";
import { getAttendanceRecords } from "@/services/attendanceService";

const CURRENT_YEAR = 2026;

// ==========================================
// TYPES
// ==========================================

interface MonthlyIncomeItem {
  month: string;
  year: number;
  amount: number;
}

interface RevenueRefundItem {
  month: string;
  year: number;
  revenue: number;
  refunds: number;
}

interface DashboardData {
  members: {
    total: number;
    active: number;
    inactive: number;
  };
  trainers: {
    total: number;
  };
  memberships: {
    total: number;
    active: number;
  };
  equipment: {
    total: number;
    available: number;
    inMaintenance: number;
    outOfService: number;
  };
  finance: {
    totalRevenue: number;
    totalRefunds: number;
    netRevenue: number;
    pendingDues: number;
    monthlyIncome: MonthlyIncomeItem[];
    revenueRefundTrend: RevenueRefundItem[];
  };
}

interface WeeklyAttendanceItem {
  date: string;
  label: string;
  count: number;
}

const initialData: DashboardData = {
  members: { total: 0, active: 0, inactive: 0 },
  trainers: { total: 0 },
  memberships: { total: 0, active: 0 },
  equipment: {
    total: 0,
    available: 0,
    inMaintenance: 0,
    outOfService: 0,
  },
  finance: {
    totalRevenue: 0,
    totalRefunds: 0,
    netRevenue: 0,
    pendingDues: 0,
    monthlyIncome: [],
    revenueRefundTrend: [],
  },
};

// ==========================================
// FORMATTERS
// ==========================================

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-PK").format(value || 0);

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(value || 0);

// ==========================================
// LAST 7 DAYS DATE HELPER
// ==========================================

function getLastSevenAttendanceDays(): WeeklyAttendanceItem[] {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = Number(
    parts.find((part) => part.type === "year")?.value
  );
  const month = Number(
    parts.find((part) => part.type === "month")?.value
  );
  const day = Number(
    parts.find((part) => part.type === "day")?.value
  );

  return Array.from({ length: 7 }, (_, index) => {
    const currentDate = new Date(
      Date.UTC(year, month - 1, day - 6 + index)
    );

    const date = [
      currentDate.getUTCFullYear(),
      String(currentDate.getUTCMonth() + 1).padStart(2, "0"),
      String(currentDate.getUTCDate()).padStart(2, "0"),
    ].join("-");

    return {
      date,
      label: new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        timeZone: "UTC",
      }).format(currentDate),
      count: 0,
    };
  });
}

// ==========================================
// STAT CARD
// ==========================================

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: IconType;
  accent: string;
  iconBg: string;
  delay: string;
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
  iconBg,
  delay,
}: StatCardProps) {
  return (
    <div
      style={{ animationDelay: delay }}
      className="dashboard-card group relative overflow-hidden rounded-2xl border border-[#363D47] bg-[#252B33] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#F47738]/50 hover:shadow-xl hover:shadow-black/20"
    >
      <div
        className={`absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.07] blur-2xl ${accent}`}
      />

      <div className="relative flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#9CA3AF]">
            {title}
          </p>

          <h3 className="mt-4 wrap-break-word text-2xl font-bold tracking-tight text-[#F4F5F7] sm:text-3xl">
            {value}
          </h3>

          <p className="mt-2 text-xs text-[#9CA3AF]">
            {subtitle}
          </p>
        </div>

        <div className={`shrink-0 rounded-xl p-3 ${iconBg}`}>
          <Icon size={22} />
        </div>
      </div>

      <div
        className={`absolute bottom-0 left-0 h-1 w-0 transition-all duration-500 group-hover:w-full ${accent}`}
      />
    </div>
  );
}

// ==========================================
// SKELETON CARD
// ==========================================

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-[#363D47] bg-[#252B33] p-5">
      <div className="flex justify-between">
        <div className="h-4 w-28 rounded bg-[#363D47]" />
        <div className="h-11 w-11 rounded-xl bg-[#363D47]" />
      </div>
      <div className="mt-6 h-8 w-32 rounded bg-[#363D47]" />
      <div className="mt-3 h-3 w-24 rounded bg-[#363D47]" />
    </div>
  );
}

// ==========================================
// FINANCE LINE CHART
// ==========================================

interface ChartSeries {
  key: string;
  label: string;
  color: string;
}

interface FinanceChartProps {
  title: string;
  subtitle: string;
  icon: IconType;
  labels: string[];
  series: ChartSeries[];
  values: number[][];
}

function FinanceLineChart({
  title,
  subtitle,
  icon: Icon,
  labels,
  series,
  values,
}: FinanceChartProps) {
  const width = 600;
  const height = 230;
  const left = 55;
  const right = 575;
  const top = 20;
  const bottom = 185;

  const allValues = values.flat();
  const maxValue = Math.max(...allValues, 0);
  const chartMax = maxValue > 0 ? maxValue * 1.2 : 100;

  const getX = (index: number) =>
    labels.length <= 1
      ? (left + right) / 2
      : left + (index / (labels.length - 1)) * (right - left);

  const getY = (value: number) =>
    bottom - (value / chartMax) * (bottom - top);

  return (
    <div className="dashboard-card rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="font-bold">{title}</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            {subtitle}
          </p>
        </div>

        <div className="rounded-xl bg-[#F47738]/10 p-3 text-[#F47738]">
          <Icon size={21} />
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-4">
        {series.map((item) => (
          <div key={item.key} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs text-[#B7BBC3]">
              {item.label}
            </span>
          </div>
        ))}
      </div>

      {labels.length === 0 ? (
        <div className="flex h-56 items-center justify-center text-sm text-[#9CA3AF]">
          No monthly finance data available.
        </div>
      ) : (
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={title}
          >
            {[0, 1, 2, 3, 4].map((step) => {
              const y = top + (step / 4) * (bottom - top);

              return (
                <g key={step}>
                  <line
                    x1={left}
                    y1={y}
                    x2={right}
                    y2={y}
                    stroke="#363D47"
                    strokeDasharray="4 5"
                  />

                  <text
                    x={left - 9}
                    y={y + 4}
                    fill="#9CA3AF"
                    fontSize="10"
                    textAnchor="end"
                  >
                    {formatNumber(
                      Math.round(chartMax * (1 - step / 4))
                    )}
                  </text>
                </g>
              );
            })}

            {series.map((item, seriesIndex) => {
              const points = values[seriesIndex] || [];

              const coordinates = points.map((value, index) => ({
                x: getX(index),
                y: getY(value),
              }));

              const path = coordinates
                .map(
                  (point, index) =>
                    `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
                )
                .join(" ");

              return (
                <g key={item.key}>
                  <path
                    d={path}
                    fill="none"
                    stroke={item.color}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pathLength="1000"
                    strokeDasharray="1000"
                    strokeDashoffset="1000"
                    className="finance-line-animation"
                    style={{
                      animationDelay: `${seriesIndex * 250}ms`,
                    }}
                  />

                  {coordinates.map((point, index) => (
                    <g key={`${item.key}-${index}`}>
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="8"
                        fill={item.color}
                        opacity="0.12"
                      />

                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="4"
                        fill={item.color}
                        stroke="#252B33"
                        strokeWidth="2"
                      >
                        <title>
                          {labels[index]}:{" "}
                          {formatCurrency(points[index])}
                        </title>
                      </circle>
                    </g>
                  ))}
                </g>
              );
            })}

            {labels.map((label, index) => (
              <text
                key={`${label}-${index}`}
                x={getX(index)}
                y="211"
                fill="#9CA3AF"
                fontSize="11"
                textAnchor="middle"
              >
                {label}
              </text>
            ))}
          </svg>
        </div>
      )}

      <div
        className="mt-4 grid gap-3 border-t border-[#363D47] pt-4"
        style={{
          gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
        }}
      >
        {series.map((item, index) => {
          const latestValue =
            values[index]?.[values[index].length - 1] || 0;

          return (
            <div key={item.key}>
              <p className="text-xs text-[#9CA3AF]">
                {item.label}
              </p>

              <p
                className="mt-1 wrap-break-word text-sm font-bold sm:text-base"
                style={{ color: item.color }}
              >
                {formatCurrency(latestValue)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData>(initialData);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Attendance states
  const [weeklyAttendance, setWeeklyAttendance] = useState<
    WeeklyAttendanceItem[]
  >([]);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState("");
  const [attendanceRefreshKey, setAttendanceRefreshKey] = useState(0);

  // ----------------------------------------
  // FETCH DASHBOARD
  // ----------------------------------------

  const fetchDashboard = useCallback(async () => {
    try {
      setRefreshing(true);
      setError("");

      const response = await api.get("/dashboard/overview");
      const result = response.data?.data;

      if (!result) {
        throw new Error("Invalid dashboard response.");
      }

      setData({
        members: {
          ...initialData.members,
          ...result.members,
        },
        trainers: {
          ...initialData.trainers,
          ...result.trainers,
        },
        memberships: {
          ...initialData.memberships,
          ...result.memberships,
        },
        equipment: {
          ...initialData.equipment,
          ...result.equipment,
        },
        finance: {
          ...initialData.finance,
          ...result.finance,
        },
      });
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(
        "Unable to refresh dashboard data. Please try again."
      );
    } finally {
      setRefreshing(false);
      setAttendanceRefreshKey((previous) => previous + 1);
    }
  }, []);

  // ----------------------------------------
  // INITIAL DASHBOARD LOADING
  // ----------------------------------------

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        const response = await api.get("/dashboard/overview");
        const result = response.data?.data;

        if (!result) {
          throw new Error("Invalid dashboard response.");
        }

        if (!cancelled) {
          setData({
            members: {
              ...initialData.members,
              ...result.members,
            },
            trainers: {
              ...initialData.trainers,
              ...result.trainers,
            },
            memberships: {
              ...initialData.memberships,
              ...result.memberships,
            },
            equipment: {
              ...initialData.equipment,
              ...result.equipment,
            },
            finance: {
              ...initialData.finance,
              ...result.finance,
            },
          });

          setError("");
        }
      } catch (err) {
        console.error("Dashboard error:", err);

        if (!cancelled) {
          setError(
            "Unable to load dashboard data. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  // ----------------------------------------
  // LAST 7 DAYS OVERALL ATTENDANCE
  // ----------------------------------------

  useEffect(() => {
    let cancelled = false;

    const loadWeeklyAttendance = async () => {
      setAttendanceLoading(true);
      setAttendanceError("");

      try {
        const days = getLastSevenAttendanceDays();

        const results = await Promise.all(
          days.map(async (day) => {
            const response = await getAttendanceRecords({
              attendanceDate: day.date,
              page: 1,
              limit: 50,
            });

            return {
              ...day,
              count: response.pagination.totalRecords,
            };
          })
        );

        if (!cancelled) {
          setWeeklyAttendance(results);
        }
      } catch (err) {
        console.error("Weekly attendance error:", err);

        if (!cancelled) {
          setAttendanceError(
            "Unable to load weekly attendance. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setAttendanceLoading(false);
        }
      }
    };

    void loadWeeklyAttendance();

    return () => {
      cancelled = true;
    };
  }, [attendanceRefreshKey]);

  // ----------------------------------------
  // MEMBER ANALYTICS
  // ----------------------------------------

  const activePercentage =
    data.members.total > 0
      ? Math.min(
          100,
          (data.members.active / data.members.total) * 100
        )
      : 0;

  const membershipPercentage =
    data.memberships.total > 0
      ? Math.min(
          100,
          (data.memberships.active / data.memberships.total) * 100
        )
      : 0;

  const inactivePercentage = Math.max(
    0,
    100 - activePercentage
  );

  const circumference = 2 * Math.PI * 64;

  const chartOffset =
    circumference * (1 - activePercentage / 100);

  // ----------------------------------------
  // EQUIPMENT ITEMS
  // ----------------------------------------

  const equipmentItems = [
    {
      label: "Available",
      value: data.equipment.available,
      color: "bg-[#22C58B]",
      text: "text-[#22C58B]",
    },
    {
      label: "In Maintenance",
      value: data.equipment.inMaintenance,
      color: "bg-[#E6A23C]",
      text: "text-[#E6A23C]",
    },
    {
      label: "Out of Service",
      value: data.equipment.outOfService,
      color: "bg-red-400",
      text: "text-red-400",
    },
  ];

  // ----------------------------------------
  // KPI CARDS
  // ----------------------------------------

  const statCards: StatCardProps[] = [
    {
      title: "Total Members",
      value: formatNumber(data.members.total),
      subtitle: `${formatNumber(data.members.active)} active members`,
      icon: FiUsers,
      accent: "bg-[#F47738]",
      iconBg: "bg-[#F47738]/10 text-[#F47738]",
      delay: "0ms",
    },
    {
      title: "Total Trainers",
      value: formatNumber(data.trainers.total),
      subtitle: "Registered trainers",
      icon: FiUserCheck,
      accent: "bg-blue-500",
      iconBg: "bg-blue-500/10 text-blue-400",
      delay: "100ms",
    },
    {
      title: "Active Memberships",
      value: formatNumber(data.memberships.active),
      subtitle: `${formatNumber(data.memberships.total)} total memberships`,
      icon: FiActivity,
      accent: "bg-[#22C58B]",
      iconBg: "bg-[#22C58B]/10 text-[#22C58B]",
      delay: "200ms",
    },
    {
      title: "Net Revenue",
      value: formatCurrency(data.finance.netRevenue),
      subtitle: "Revenue after refunds",
      icon: FiTrendingUp,
      accent: "bg-purple-500",
      iconBg: "bg-purple-500/10 text-purple-400",
      delay: "300ms",
    },
  ];

  // ----------------------------------------
  // FINANCE CHART DATA
  // ----------------------------------------

  const monthlyIncomeLabels =
    data.finance.monthlyIncome.map((item) => item.month);

  const monthlyIncomeValues = [
    data.finance.monthlyIncome.map((item) => item.amount),
  ];

  const revenueRefundLabels =
    data.finance.revenueRefundTrend.map((item) => item.month);

  const revenueRefundValues = [
    data.finance.revenueRefundTrend.map(
      (item) => item.revenue
    ),
    data.finance.revenueRefundTrend.map(
      (item) => item.refunds
    ),
  ];

  // ----------------------------------------
  // ATTENDANCE SUMMARY
  // ----------------------------------------

  const totalWeeklyAttendance = weeklyAttendance.reduce(
    (total, day) => total + day.count,
    0
  );

  const highestDailyAttendance = Math.max(
    0,
    ...weeklyAttendance.map((day) => day.count)
  );

  const highestAttendanceDay = weeklyAttendance.find(
    (day) => day.count === highestDailyAttendance && day.count > 0
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-[#15191F] text-[#F4F5F7]">
      <main className="min-h-screen w-full">
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-19 items-center justify-between border-b border-[#363D47] bg-[#15191F]/95 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-lg font-bold sm:text-xl">
                Dashboard Overview
              </h1>

              <p className="hidden text-xs text-[#9CA3AF] sm:block">
                Welcome to your GymFlow admin panel
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchDashboard}
            disabled={refreshing || loading}
            className="flex items-center gap-2 rounded-xl bg-[#F47738] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e5672b] disabled:opacity-60"
          >
            <FiRefreshCw
              className={refreshing ? "animate-spin" : ""}
              size={16}
            />

            <span className="hidden sm:inline">
              {refreshing ? "Refreshing..." : "Refresh"}
            </span>
          </button>
        </header>

        <div className="space-y-7 p-4 sm:p-6 lg:p-8">
          {/* Welcome Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-[#F47738]/20 bg-linear-to-r from-[#30251F] via-[#252B33] to-[#252B33] p-6 sm:p-8">
            <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#F47738]/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F47738]/30 bg-[#F47738]/10 px-3 py-1.5 text-xs font-semibold text-[#F47738]">
                  <FiActivity />
                  GYMFLOW ADMIN PANEL
                </div>

                <h2 className="text-2xl font-bold sm:text-3xl">
                  Welcome Back, Admin!
                </h2>

                <p className="mt-2 max-w-lg text-sm leading-6 text-[#B7BBC3]">
                  Manage your gym, monitor performance and keep
                  everything running smoothly.
                </p>
              </div>

              <div className="hidden h-24 w-24 items-center justify-center rounded-2xl border border-[#F47738]/20 bg-[#F47738]/10 sm:flex">
                <FiTrendingUp
                  className="text-[#F47738]"
                  size={48}
                />
              </div>
            </div>
          </section>

          {/* Dashboard Error */}
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
              <FiAlertCircle
                className="mt-0.5 shrink-0"
                size={19}
              />

              <div className="flex-1">{error}</div>

              <button
                type="button"
                onClick={fetchDashboard}
                className="font-semibold text-[#F47738] hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* KPI Cards */}
          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">
                  Gym Statistics
                </h2>

                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Your gym performance at a glance
                </p>
              </div>

              <span className="flex items-center gap-2 text-xs text-[#22C58B]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#22C58B]" />
                Live data
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {loading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <SkeletonCard key={index} />
                  ))
                : statCards.map((card) => (
                    <StatCard key={card.title} {...card} />
                  ))}
            </div>
          </section>

          {/* Member and Membership Analytics */}
          {loading ? (
            <section className="grid gap-5 xl:grid-cols-2">
              <div className="h-72 animate-pulse rounded-2xl bg-[#252B33]" />
              <div className="h-72 animate-pulse rounded-2xl bg-[#252B33]" />
            </section>
          ) : (
            <section className="grid gap-5 xl:grid-cols-2">
              {/* Member Donut Chart */}
              <div
                style={{ animationDelay: "150ms" }}
                className="dashboard-card rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6"
              >
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold">
                      Member Activity
                    </h2>

                    <p className="mt-1 text-xs text-[#9CA3AF]">
                      Active and inactive member distribution
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F47738]/10 p-3 text-[#F47738]">
                    <FiUsers size={21} />
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center gap-7 sm:flex-row">
                  <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
                    <svg
                      viewBox="0 0 160 160"
                      className="h-full w-full -rotate-90 overflow-visible"
                    >
                      <circle
                        cx="80"
                        cy="80"
                        r="64"
                        fill="none"
                        stroke="#3C4653"
                        strokeWidth="15"
                      />

                      <circle
                        key={data.members.active}
                        cx="80"
                        cy="80"
                        r="64"
                        fill="none"
                        stroke="#F47738"
                        strokeWidth="15"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference}
                        style={
                          {
                            "--chart-offset": `${chartOffset}`,
                          } as CSSProperties
                        }
                        className="member-chart-animation"
                      />
                    </svg>

                    <div className="absolute flex flex-col items-center">
                      <span className="text-3xl font-bold">
                        {Math.round(activePercentage)}%
                      </span>

                      <span className="mt-1 text-xs text-[#9CA3AF]">
                        Active members
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-5">
                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-[#B7BBC3]">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#F47738]" />
                          Active
                        </span>

                        <span className="font-bold">
                          {formatNumber(data.members.active)}
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#363D47]">
                        <div
                          className="member-mini-bar h-full rounded-full bg-[#F47738]"
                          style={
                            {
                              "--bar-width": `${activePercentage}%`,
                              animationDelay: "300ms",
                            } as CSSProperties
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-[#B7BBC3]">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#667085]" />
                          Inactive
                        </span>

                        <span className="font-bold">
                          {formatNumber(data.members.inactive)}
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#363D47]">
                        <div
                          className="member-mini-bar h-full rounded-full bg-[#667085]"
                          style={
                            {
                              "--bar-width": `${inactivePercentage}%`,
                              animationDelay: "450ms",
                            } as CSSProperties
                          }
                        />
                      </div>
                    </div>

                    <div className="border-t border-[#363D47] pt-4">
                      <p className="text-xs text-[#9CA3AF]">
                        Total registered members
                      </p>

                      <p className="mt-1 text-xl font-bold">
                        {formatNumber(data.members.total)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Membership Report */}
              <div
                style={{ animationDelay: "250ms" }}
                className="dashboard-card rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6"
              >
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold">
                      Membership Report
                    </h2>

                    <p className="mt-1 text-xs text-[#9CA3AF]">
                      Current membership status
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#22C58B]/10 p-3 text-[#22C58B]">
                    <FiActivity size={21} />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-[#9CA3AF]">
                      Active Memberships
                    </p>

                    <h3 className="mt-2 text-4xl font-bold">
                      {formatNumber(data.memberships.active)}
                    </h3>
                  </div>

                  <div className="relative flex h-24 w-24 items-center justify-center">
                    <svg
                      viewBox="0 0 100 100"
                      className="-rotate-90"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        stroke="#363D47"
                        strokeWidth="8"
                      />

                      <circle
                        key={data.memberships.active}
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        stroke="#22C58B"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray="251.33"
                        strokeDashoffset="251.33"
                        style={
                          {
                            "--membership-offset": `${251.33 * (1 - membershipPercentage / 100)}`,
                          } as CSSProperties
                        }
                        className="membership-circle-animation"
                      />
                    </svg>

                    <span className="absolute text-sm font-bold text-[#22C58B]">
                      {Math.round(membershipPercentage)}%
                    </span>
                  </div>
                </div>

                <div className="mt-7">
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-[#9CA3AF]">
                      Active membership ratio
                    </span>

                    <span className="font-semibold text-[#22C58B]">
                      {Math.round(membershipPercentage)}%
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-[#363D47]">
                    <div
                      className="membership-bar-animation h-full rounded-full bg-[#22C58B]"
                      style={
                        {
                          "--bar-width": `${membershipPercentage}%`,
                        } as CSSProperties
                      }
                    />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#1B2027] p-4">
                    <p className="text-xs text-[#9CA3AF]">
                      Total Memberships
                    </p>

                    <p className="mt-2 text-xl font-bold">
                      {formatNumber(data.memberships.total)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#1B2027] p-4">
                    <p className="text-xs text-[#9CA3AF]">
                      Active
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#22C58B]">
                      {formatNumber(data.memberships.active)}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Finance Analytics Charts */}
          <section>
            <div className="mb-5">
              <h2 className="text-lg font-bold">
                Finance Analytics
              </h2>

              <p className="mt-1 text-xs text-[#9CA3AF]">
                Monthly income and revenue performance over the last 6 months
              </p>
            </div>

            {loading ? (
              <div className="grid gap-5 xl:grid-cols-2">
                <div className="h-80 animate-pulse rounded-2xl bg-[#252B33]" />
                <div className="h-80 animate-pulse rounded-2xl bg-[#252B33]" />
              </div>
            ) : (
              <div className="grid gap-5 xl:grid-cols-2">
                <FinanceLineChart
                  title="Monthly Income"
                  subtitle="Actual payments received each month"
                  icon={FiTrendingUp}
                  labels={monthlyIncomeLabels}
                  series={[
                    {
                      key: "income",
                      label: "Monthly Income",
                      color: "#F47738",
                    },
                  ]}
                  values={monthlyIncomeValues}
                />

                <FinanceLineChart
                  title="Revenue vs Refunds"
                  subtitle="Monthly comparison of received payments and refunds"
                  icon={FiDollarSign}
                  labels={revenueRefundLabels}
                  series={[
                    {
                      key: "revenue",
                      label: "Revenue",
                      color: "#22C58B",
                    },
                    {
                      key: "refunds",
                      label: "Refunds",
                      color: "#F47738",
                    },
                  ]}
                  values={revenueRefundValues}
                />
              </div>
            )}
          </section>

          {/* Equipment Overview */}
          <section className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-bold">
                  Equipment Overview
                </h2>

                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Gym equipment inventory and condition
                </p>
              </div>

              <div className="rounded-xl bg-[#F47738]/10 p-3 text-[#F47738]">
                <FiPackage size={22} />
              </div>
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl bg-[#1B2027] p-5">
                    <p className="text-sm text-[#9CA3AF]">
                      Total Equipment
                    </p>

                    <p className="mt-3 text-2xl font-bold">
                      {formatNumber(data.equipment.total)}
                    </p>
                  </div>

                  {equipmentItems.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-[#1B2027] p-5"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${item.color}`}
                        />

                        <p className="text-sm text-[#9CA3AF]">
                          {item.label}
                        </p>
                      </div>

                      <p
                        className={`mt-3 text-2xl font-bold ${item.text}`}
                      >
                        {formatNumber(item.value)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-[#9CA3AF]">
                  <FiTool />
                  Equipment status is based on saved inventory records.
                </div>
              </>
            )}
          </section>

          {/* ======================================
              WEEKLY OVERALL ATTENDANCE ANALYTICS
          ====================================== */}

          <section className="rounded-2xl border border-[#363D47] bg-[#252B33] p-5 sm:p-6">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold">
                  Weekly Attendance Analytics
                </h2>

                <p className="mt-1 text-xs text-[#9CA3AF]">
                  Overall gym attendance during the last 7 days
                </p>
              </div>

              <div className="rounded-xl bg-[#F47738]/10 p-3 text-[#F47738]">
                <FiCalendar size={22} />
              </div>
            </div>

            {attendanceLoading ? (
              <div className="flex h-64 animate-pulse items-end justify-around gap-3 rounded-xl bg-[#1B2027] p-5">
                {Array.from({ length: 7 }).map((_, index) => (
                  <div
                    key={index}
                    className="w-full rounded-t-lg bg-[#363D47]"
                    style={{ height: `${30 + index * 8}%` }}
                  />
                ))}
              </div>
            ) : attendanceError ? (
              <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-5 text-sm text-red-300">
                <div className="flex items-center gap-2">
                  <FiAlertCircle />
                  {attendanceError}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setAttendanceRefreshKey((previous) => previous + 1)
                  }
                  className="mt-3 font-semibold text-[#F47738] hover:underline"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                {/* Attendance Summary */}
                <div className="mb-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#1B2027] p-4">
                    <p className="text-xs text-[#9CA3AF]">
                      Total Attendance
                    </p>

                    <p className="mt-2 text-2xl font-bold text-[#F47738]">
                      {formatNumber(totalWeeklyAttendance)}
                    </p>

                    <p className="mt-1 text-xs text-[#9CA3AF]">
                      Last 7 days
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#1B2027] p-4">
                    <p className="text-xs text-[#9CA3AF]">
                      Highest Daily Attendance
                    </p>

                    <p className="mt-2 text-2xl font-bold text-[#22C58B]">
                      {formatNumber(highestDailyAttendance)}
                    </p>

                    <p className="mt-1 text-xs text-[#9CA3AF]">
                      {highestAttendanceDay
                        ? highestAttendanceDay.date
                        : "No attendance recorded"}
                    </p>
                  </div>
                </div>

                {/* Attendance Bar Chart */}
                <div className="rounded-xl bg-[#1B2027] p-4 sm:p-6">
                  {(() => {
                    const maxCount = Math.max(
                      1,
                      ...weeklyAttendance.map((day) => day.count)
                    );

                    return (
                      <div className="flex h-64 items-end justify-around gap-2 sm:gap-5">
                        {weeklyAttendance.map((day) => {
                          const barHeight =
                            day.count > 0
                              ? Math.max(
                                  8,
                                  (day.count / maxCount) * 100
                                )
                              : 0;

                          return (
                            <div
                              key={day.date}
                              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                            >
                              <span className="mb-2 text-xs font-semibold text-[#F4F5F7]">
                                {formatNumber(day.count)}
                              </span>

                              <div className="flex h-[75%] w-full items-end justify-center">
                                <div
                                  title={`${day.date}: ${day.count} attendance records`}
                                  className="w-full max-w-12 rounded-t-lg bg-[#F47738] transition-all duration-500 hover:bg-[#ff925b]"
                                  style={{
                                    height: `${barHeight}%`,
                                    minHeight:
                                      day.count > 0 ? "5px" : "0",
                                  }}
                                />
                              </div>

                              <span className="mt-3 text-xs text-[#9CA3AF]">
                                {day.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-[#9CA3AF]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#F47738]" />
                  Total member check-in records per day
                </div>
              </>
            )}
          </section>

          {/* Footer */}
          <footer className="flex flex-col justify-between gap-2 border-t border-[#363D47] pt-5 text-xs text-[#777F8B] sm:flex-row">
            <p>
              © {CURRENT_YEAR} GymFlow. All rights reserved.
            </p>

            <p className="flex items-center gap-2">
              <FiCheckCircle className="text-[#22C58B]" />
              Dashboard connected to live data
            </p>
          </footer>
        </div>
      </main>

      {/* Chart and Dashboard Animations */}
      <style jsx global>{`
        @keyframes drawMemberChart {
          from {
            stroke-dashoffset: 402.12;
          }

          to {
            stroke-dashoffset: var(--chart-offset);
          }
        }

        .member-chart-animation {
          animation: drawMemberChart 1.8s
            cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes drawMembershipCircle {
          from {
            stroke-dashoffset: 251.33;
          }

          to {
            stroke-dashoffset: var(--membership-offset);
          }
        }

        .membership-circle-animation {
          animation: drawMembershipCircle 1.7s
            cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes growMembershipBar {
          from {
            width: 0%;
          }

          to {
            width: var(--bar-width);
          }
        }

        .membership-bar-animation,
        .member-mini-bar {
          animation: growMembershipBar 1.5s
            cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes drawFinanceLine {
          to {
            stroke-dashoffset: 0;
          }
        }

        .finance-line-animation {
          animation: drawFinanceLine 2s
            cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes dashboardFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .dashboard-card {
          opacity: 0;
          animation: dashboardFadeUp 0.7s ease-out forwards;
        }

        @media (prefers-reduced-motion: reduce) {
          .dashboard-card,
          .member-chart-animation,
          .membership-circle-animation,
          .membership-bar-animation,
          .member-mini-bar,
          .finance-line-animation {
            animation: none !important;
            opacity: 1;
          }

          .finance-line-animation {
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
}
