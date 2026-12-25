
"use client";

import { useState } from "react";
import { FiX, FiCreditCard } from "react-icons/fi";

// Payment record interface
interface PaymentRecord {
  _id: string;
  member: {
    name: string;
  };
  finalAmount: number;
  transactions: {
    amount: number;
  }[];
  refunds: {
    amount: number;
  }[];
}

// Component props
interface PaymentTransactionModalProps {
  payment: PaymentRecord;
  onClose: () => void;
  onSubmit: (
    paymentId: string,
    transactionData: {
      amount: number;
      paymentMethod: "Cash" | "Card" | "Bank Transfer";
      transactionId: string;
      notes: string;
    }
  ) => Promise<void>;
}

export default function PaymentTransactionModal({
  payment,
  onClose,
  onSubmit,
}: PaymentTransactionModalProps) {
  // Form states
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "Cash" | "Card" | "Bank Transfer"
  >("Cash");
  const [transactionId, setTransactionId] = useState("");
  const [notes, setNotes] = useState("");

  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Already received amount calculate karna
  const totalReceived = payment.transactions.reduce(
    (total, transaction) => total + transaction.amount,
    0
  );

  // Already refunded amount calculate karna
  const totalRefunded = payment.refunds.reduce(
    (total, refund) => total + refund.amount,
    0
  );

  // Remaining dues calculate karna
  const remainingDues =
    payment.finalAmount - totalReceived + totalRefunded;

  // Form submit handler
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setError("Please enter a valid payment amount.");
      return;
    }

    if (paymentAmount > remainingDues) {
      setError(
        `Amount cannot exceed remaining dues of Rs. ${remainingDues}.`
      );
      return;
    }

    try {
      setLoading(true);

      await onSubmit(payment._id, {
        amount: paymentAmount,
        paymentMethod,
        transactionId: transactionId.trim(),
        notes: notes.trim(),
      });

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to record payment."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#363D47] bg-[#252B33] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between border-b border-[#363D47] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[#F47738]/10 p-3">
              <FiCreditCard className="h-5 w-5 text-[#F47738]" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-[#F4F5F7]">
                Receive Payment
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Record a member payment transaction
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-[#9CA3AF] hover:bg-[#363D47] hover:text-white"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {/* Member name */}
          <div>
            <label className="mb-2 block text-sm text-[#9CA3AF]">
              Member
            </label>

            <p className="rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white">
              {payment.member?.name || "Unknown Member"}
            </p>
          </div>

          {/* Remaining dues */}
          <div className="rounded-xl border border-[#F47738]/30 bg-[#F47738]/10 p-4">
            <p className="text-sm text-[#9CA3AF]">
              Remaining Dues
            </p>

            <h3 className="mt-1 text-2xl font-bold text-[#F47738]">
              Rs. {remainingDues.toLocaleString("en-PK")}
            </h3>
          </div>

          {/* Payment amount */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Amount (PKR)
            </label>

            <input
              type="number"
              min="0.01"
              max={remainingDues}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
              placeholder="Enter received amount"
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            />
          </div>

          {/* Payment method */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Payment Method
            </label>

            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value as "Cash" | "Card" | "Bank Transfer"
                )
              }
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            >
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          {/* Transaction ID */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Transaction ID (Optional)
            </label>

            <input
              type="text"
              value={transactionId}
              onChange={(event) => setTransactionId(event.target.value)}
              placeholder="Enter transaction ID"
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Notes (Optional)
            </label>

            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add payment notes..."
              className="w-full resize-none rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            />
          </div>

          {/* Error message */}
          {error && (
            <p className="rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg border border-[#363D47] px-5 py-3 text-sm text-white hover:bg-[#363D47]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || remainingDues <= 0}
              className="rounded-lg bg-[#F47738] px-5 py-3 text-sm font-semibold text-white hover:bg-[#e5672b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Recording..." : "Receive Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
