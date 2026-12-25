
"use client";

import { useState } from "react";
import { FiX, FiRefreshCw } from "react-icons/fi";

// Payment record interface
interface RefundPayment {
  _id: string;
  member: {
    name: string;
  };
  transactions: {
    amount: number;
  }[];
  refunds: {
    amount: number;
  }[];
}

// Component props
interface RefundModalProps {
  payment: RefundPayment;
  onClose: () => void;
  onSubmit: (
    paymentId: string,
    refundData: {
      amount: number;
      reason: string;
    }
  ) => Promise<void>;
}

export default function RefundModal({
  payment,
  onClose,
  onSubmit,
}: RefundModalProps) {
  // Form states
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Total received amount
  const totalReceived = payment.transactions.reduce(
    (total, transaction) => total + transaction.amount,
    0
  );

  // Previously refunded amount
  const totalRefunded = payment.refunds.reduce(
    (total, refund) => total + refund.amount,
    0
  );

  // Maximum refundable amount
  const refundableAmount = totalReceived - totalRefunded;

  // Submit handler
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const refundAmount = Number(amount);

    // Validate refund amount
    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      setError("Please enter a valid refund amount.");
      return;
    }

    if (refundAmount > refundableAmount) {
      setError(
        `Refund cannot exceed Rs. ${refundableAmount.toLocaleString("en-PK")}.`
      );
      return;
    }

    if (!reason.trim()) {
      setError("Please provide a refund reason.");
      return;
    }

    try {
      setLoading(true);

      await onSubmit(payment._id, {
        amount: refundAmount,
        reason: reason.trim(),
      });

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to record refund."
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
            <div className="rounded-lg bg-yellow-400/10 p-3">
              <FiRefreshCw className="h-5 w-5 text-yellow-400" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-[#F4F5F7]">
                Record Refund
              </h2>

              <p className="text-xs text-[#9CA3AF]">
                Add a refund transaction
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

          {/* Refundable amount */}
          <div className="rounded-xl border border-yellow-400/20 bg-yellow-400/10 p-4">
            <p className="text-sm text-[#9CA3AF]">
              Maximum Refundable Amount
            </p>

            <h3 className="mt-1 text-2xl font-bold text-yellow-400">
              Rs. {refundableAmount.toLocaleString("en-PK")}
            </h3>
          </div>

          {/* Refund amount */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Refund Amount (PKR)
            </label>

            <input
              type="number"
              min="0.01"
              max={refundableAmount}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
              placeholder="Enter refund amount"
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            />
          </div>

          {/* Refund reason */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Refund Reason
            </label>

            <textarea
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              placeholder="Explain why refund is being issued..."
              className="w-full resize-none rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            />
          </div>

          {/* Error message */}
          {error && (
            <p className="rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {/* Action buttons */}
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
              disabled={loading || refundableAmount <= 0}
              className="rounded-lg bg-[#F47738] px-5 py-3 text-sm font-semibold text-white hover:bg-[#e5672b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Recording..." : "Record Refund"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
