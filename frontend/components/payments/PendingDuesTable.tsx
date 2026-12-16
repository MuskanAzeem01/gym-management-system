
import { FiAlertCircle, FiUser } from "react-icons/fi";

// Pending dues API ka data structure
export interface PendingPayment {
  _id: string;
  member: {
    _id: string;
    name: string;
    email: string;
  };
  membership: {
    plan?: {
      name: string;
    };
  };
  finalAmount: number;
  totalReceived: number;
  totalRefunded: number;
  remainingDues: number;
}

// Component props
interface PendingDuesTableProps {
  payments: PendingPayment[];
}

// Currency formatter
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function PendingDuesTable({
  payments,
}: PendingDuesTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#363D47] bg-[#252B33]">
      {/* Section heading */}
      <div className="flex items-center justify-between border-b border-[#363D47] p-5">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F5F7]">
            Pending Dues
          </h2>

          <p className="mt-1 text-sm text-[#9CA3AF]">
            Members with outstanding payments
          </p>
        </div>

        <div className="rounded-lg bg-yellow-400/10 p-3">
          <FiAlertCircle className="h-5 w-5 text-yellow-400" />
        </div>
      </div>

      {/* Responsive table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-187.5 text-left">
          <thead className="bg-[#1D232B] text-xs uppercase text-[#9CA3AF]">
            <tr>
              <th className="px-5 py-4">Member</th>
              <th className="px-5 py-4">Membership</th>
              <th className="px-5 py-4">Final Amount</th>
              <th className="px-5 py-4">Received</th>
              <th className="px-5 py-4">Refunded</th>
              <th className="px-5 py-4">Remaining Dues</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#363D47]">
            {payments.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-10 text-center text-sm text-[#9CA3AF]"
                >
                  No pending dues found.
                </td>
              </tr>
            ) : (
              payments.map((payment) => (
                <tr
                  key={payment._id}
                  className="transition hover:bg-[#303741]"
                >
                  {/* Member information */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-[#F47738]/10 p-2">
                        <FiUser className="h-4 w-4 text-[#F47738]" />
                      </div>

                      <div>
                        <p className="text-sm font-medium text-[#F4F5F7]">
                          {payment.member?.name || "Unknown Member"}
                        </p>

                        <p className="text-xs text-[#9CA3AF]">
                          {payment.member?.email || "No email"}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Membership plan */}
                  <td className="px-5 py-4 text-sm text-[#F4F5F7]">
                    {payment.membership?.plan?.name || "N/A"}
                  </td>

                  {/* Final amount */}
                  <td className="px-5 py-4 text-sm text-[#F4F5F7]">
                    {formatCurrency(payment.finalAmount)}
                  </td>

                  {/* Total received */}
                  <td className="px-5 py-4 text-sm text-green-400">
                    {formatCurrency(payment.totalReceived)}
                  </td>

                  {/* Total refunded */}
                  <td className="px-5 py-4 text-sm text-yellow-400">
                    {formatCurrency(payment.totalRefunded)}
                  </td>

                  {/* Remaining dues */}
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-red-400/10 px-3 py-1 text-xs font-semibold text-red-400">
                      {formatCurrency(payment.remainingDues)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
