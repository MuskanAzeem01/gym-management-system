
const mongoose = require("mongoose");

const membershipRenewalSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    membership: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Membership",
      required: true,
      index: true,
    },

    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },

    // Membership ki original expiry date.
    // Payment complete hone se pehle membership change nahi hogi.
    originalEndDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Cancelled"],
      default: "Pending",
      index: true,
    },

    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    appliedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Ek membership ki sirf ek pending renewal request.
membershipRenewalSchema.index(
  { membership: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "Pending",
    },
    name: "unique_pending_membership_renewal",
  }
);

const MembershipRenewal =
  mongoose.models.MembershipRenewal ||
  mongoose.model("MembershipRenewal", membershipRenewalSchema);

module.exports = MembershipRenewal;
