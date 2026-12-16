
"use client";

import { useState } from "react";
import { FiX, FiCreditCard } from "react-icons/fi";

// Member interface
interface Member {
  _id: string;
  name: string;
  email: string;
}

// Membership interface
interface Membership {
  _id: string;
  member: string | { _id: string };
  plan?: {
    name: string;
    price: number;
  };
  paymentExists?: boolean;
}

// Modal props
interface PaymentFormModalProps {
  members: Member[];
  memberships: Membership[];
  onClose: () => void;
  onSubmit: (paymentData: {
    member: string;
    membership: string;
    totalAmount: number;
    discount: number;
  }) => Promise<void>;
}

export default function PaymentFormModal({
  members,
  memberships,
  onClose,
  onSubmit,
}: PaymentFormModalProps) {
  const [memberId, setMemberId] = useState("");
  const [membershipId, setMembershipId] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [discount, setDiscount] = useState("0");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Filter memberships belonging to selected member
  const filteredMemberships = memberships.filter((membership) => {
    const membershipMemberId =
      typeof membership.member === "string"
        ? membership.member
        : membership.member?._id;

    return membershipMemberId === memberId;
  });

  // Handle membership selection
  const handleMembershipChange = (value: string) => {
    setMembershipId(value);

    const membership = memberships.find(
      (item) => item._id === value
    );

    if (membership?.plan?.price !== undefined) {
      setTotalAmount(String(membership.plan.price));
    } else {
      setTotalAmount("");
    }
  };

  // Handle form submission
  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    const amount = Number(totalAmount);
    const discountAmount = Number(discount);

    if (!memberId || !membershipId) {
      setError("Please select a member and membership.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid total amount.");
      return;
    }

    if (
      !Number.isFinite(discountAmount) ||
      discountAmount < 0 ||
      discountAmount > amount
    ) {
      setError("Please enter a valid discount.");
      return;
    }

    try {
      setLoading(true);

      await onSubmit({
        member: memberId,
        membership: membershipId,
        totalAmount: amount,
        discount: discountAmount,
      });

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create payment record."
      );
    } finally {
      setLoading(false);
    }
  };

  const finalAmount =
    Number(totalAmount || 0) - Number(discount || 0);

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
                Create Payment
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Create a member payment record
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-[#9CA3AF] transition hover:bg-[#363D47] hover:text-white"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {/* Member selection */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Select Member
            </label>

            <select
              value={memberId}
              onChange={(event) => {
                setMemberId(event.target.value);
                setMembershipId("");
                setTotalAmount("");
              }}
              required
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            >
              <option value="">Choose a member</option>

              {members.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name} ({member.email})
                </option>
              ))}
            </select>
          </div>

          {/* Membership selection */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Select Membership
            </label>

            <select
              value={membershipId}
              onChange={(event) =>
                handleMembershipChange(event.target.value)
              }
              required
              disabled={!memberId}
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Choose a membership</option>

              {filteredMemberships.map((membership) => (
                <option key={membership._id} value={membership._id}>
                  {membership.plan?.name || "Membership"}
                  {membership.plan?.price !== undefined
                    ? ` - Rs. ${membership.plan.price}`
                    : ""}
                </option>
              ))}
            </select>

            {memberId && filteredMemberships.length === 0 && (
              <p className="mt-2 text-xs text-yellow-400">
                No memberships found for this member.
              </p>
            )}
          </div>

          {/* Total amount */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Total Amount (PKR)
            </label>

            <input
              type="number"
              min="0.01"
              step="0.01"
              value={totalAmount}
              onChange={(event) => setTotalAmount(event.target.value)}
              required
              placeholder="Enter total amount"
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            />
          </div>

          {/* Discount */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#F4F5F7]">
              Discount (PKR)
            </label>

            <input
              type="number"
              min="0"
              step="0.01"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
              required
              placeholder="Enter discount"
              className="w-full rounded-lg border border-[#363D47] bg-[#1D232B] px-4 py-3 text-sm text-white outline-none focus:border-[#F47738]"
            />
          </div>

          {/* Final amount preview */}
          <div className="rounded-xl border border-[#F47738]/30 bg-[#F47738]/10 p-4">
            <p className="text-sm text-[#9CA3AF]">
              Final Amount
            </p>

            <h3 className="mt-1 text-2xl font-bold text-[#F47738]">
              Rs. {Math.max(0, finalAmount).toLocaleString("en-PK")}
            </h3>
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
              className="rounded-lg border border-[#363D47] px-5 py-3 text-sm font-medium text-[#F4F5F7] transition hover:bg-[#363D47] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || filteredMemberships.length === 0}
              className="rounded-lg bg-[#F47738] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#e5672b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
