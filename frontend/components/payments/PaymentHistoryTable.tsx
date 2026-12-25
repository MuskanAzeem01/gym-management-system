
import {
  FiCalendar,
  FiUser,
  FiDollarSign,
  FiRotateCcw,
} from "react-icons/fi";

// Individual transaction ka interface
interface Transaction {
  amount: number;
  paymentMethod: string;
  paymentDate: string;
}

// Payment record ka interface
export interface Payment {
  _id: string;
  member: {
    _id: string;
    name: string;
    email: string;
  };
  membership: {
  _id: string;
  plan: {
    name: string;
  };
};
  totalAmount: number;
  discount: number;
  finalAmount: number;
  transactions: Transaction[];
  refunds: {
    amount: number;
    reason?: string;
  }[];
  createdAt: string;
}

// Component props
interface PaymentHistoryTableProps {
  payments: Payment[];
  onReceivePayment: (payment: Payment) => void;
  onRefund: (payment: Payment) => void;
}

// Currency formatter
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function PaymentHistoryTable({
  payments,
  onReceivePayment,
  onRefund,
}: PaymentHistoryTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#363D47] bg-[#252B33]">
      {/* Table heading */}
      <div className="border-b border-[#363D47] p-5">
        <h2 className="text-lg font-semibold text-[#F4F5F7]">
          Payment History
        </h2>

        <p className="mt-1 text-sm text-[#9CA3AF]">
          Recent member payment records
        </p>
      </div>

      {/* Responsive table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-262.5 text-left">
          <thead className="bg-[#1D232B] text-xs uppercase text-[#9CA3AF]">
            <tr>
              <th className="px-5 py-4">Member</th>
              <th className="px-5 py-4">Membership</th>
              <th className="px-5 py-4">Total Amount</th>
              <th className="px-5 py-4">Discount</th>
              <th className="px-5 py-4">Received</th>
              <th className="px-5 py-4">Date</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#363D47]">
            {payments.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-10 text-center text-sm text-[#9CA3AF]"
                >
                  No payment records found.
                </td>
              </tr>
            ) : (
              payments.map((payment) => {
                // Total received amount calculate karna
                const totalReceived = payment.transactions.reduce(
                  (total, transaction) => total + transaction.amount,
                  0
                );

                // Total refunded amount calculate karna
                const totalRefunded = payment.refunds.reduce(
                  (total, refund) => total + refund.amount,
                  0
                );

                // Remaining dues calculate karna
                const remainingDues =
                  payment.finalAmount - totalReceived + totalRefunded;

                // Refund ke liye available amount
                const refundableAmount = totalReceived - totalRefunded;

                return (
                  <tr
                    key={payment._id}
                    className="transition hover:bg-[#303741]"
                  >
                    {/* Member details */}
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

                    {/* Original amount */}
                    <td className="px-5 py-4 text-sm text-[#F4F5F7]">
                      {formatCurrency(payment.totalAmount)}
                    </td>

                    {/* Discount */}
                    <td className="px-5 py-4 text-sm text-green-400">
                      {formatCurrency(payment.discount)}
                    </td>

                    {/* Net received amount */}
                    <td className="px-5 py-4 text-sm font-medium text-[#F4F5F7]">
                      {formatCurrency(totalReceived - totalRefunded)}
                    </td>

                    {/* Payment date */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-[#9CA3AF]">
                        <FiCalendar className="h-4 w-4" />

                        {new Date(payment.createdAt).toLocaleDateString(
                          "en-PK"
                        )}
                      </div>
                    </td>

                    {/* Payment status */}
                    <td className="px-5 py-4">
                      {remainingDues <= 0 ? (
                        <span className="rounded-full bg-green-400/10 px-3 py-1 text-xs font-medium text-green-400">
                          Paid
                        </span>
                      ) : totalReceived > 0 ? (
                        <span className="rounded-full bg-yellow-400/10 px-3 py-1 text-xs font-medium text-yellow-400">
                          Partial
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-400/10 px-3 py-1 text-xs font-medium text-red-400">
                          Pending
                        </span>
                      )}
                    </td>

                    {/* Payment actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {/* Receive payment button */}
                        <button
                          type="button"
                          disabled={remainingDues <= 0}
                          onClick={() => onReceivePayment(payment)}
                          title="Receive Payment"
                          className="flex items-center gap-2 rounded-lg bg-[#F47738]/10 px-3 py-2 text-xs font-medium text-[#F47738] transition hover:bg-[#F47738]/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <FiDollarSign size={14} />
                          Receive
                        </button>

                        {/* Refund button */}
                        <button
                          type="button"
                          disabled={refundableAmount <= 0}
                          onClick={() => onRefund(payment)}
                          title="Record Refund"
                          className="flex items-center gap-2 rounded-lg bg-red-400/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-400/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <FiRotateCcw size={14} />
                          Refund
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
