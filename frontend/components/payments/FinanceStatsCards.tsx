
import {
  FiDollarSign,
  FiTrendingUp,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";

// Finance overview API ka data structure
interface FinanceStats {
  totalReceived: number;
  totalRefunds: number;
  netRevenue: number;
  pendingDues: number;
}

// Component ko reusable banane ke liye props
interface FinanceStatsCardsProps {
  stats: FinanceStats;
}

// Currency ko Pakistani Rupees mein format karne ka function
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function FinanceStatsCards({
  stats,
}: FinanceStatsCardsProps) {
  // Cards ka data ek array mein organize kiya gaya hai
  const cards = [
    {
      title: "Total Revenue",
      value: formatCurrency(stats.totalReceived),
      icon: FiDollarSign,
      description: "Total payments received",
      iconColor: "text-green-400",
      iconBg: "bg-green-400/10",
    },
    {
      title: "Total Refunds",
      value: formatCurrency(stats.totalRefunds),
      icon: FiRefreshCw,
      description: "Total refunded amount",
      iconColor: "text-yellow-400",
      iconBg: "bg-yellow-400/10",
    },
    {
      title: "Net Revenue",
      value: formatCurrency(stats.netRevenue),
      icon: FiTrendingUp,
      description: "Revenue after refunds",
      iconColor: "text-orange-400",
      iconBg: "bg-orange-400/10",
    },
    {
      title: "Pending Dues",
      value: formatCurrency(stats.pendingDues),
      icon: FiAlertCircle,
      description: "Outstanding payments",
      iconColor: "text-red-400",
      iconBg: "bg-red-400/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="rounded-xl border border-[#363D47] bg-[#252B33] p-5 transition hover:border-[#F47738]/50"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#9CA3AF]">{card.title}</p>

                <h3 className="mt-3 text-xl font-bold text-[#F4F5F7]">
                  {card.value}
                </h3>
              </div>

              <div className={`rounded-lg p-3 ${card.iconBg}`}>
                <Icon className={`h-5 w-5 ${card.iconColor}`} />
              </div>
            </div>

            <p className="mt-4 text-xs text-[#9CA3AF]">
              {card.description}
            </p>
          </div>
        );
      })}
    </div>
  );
}
