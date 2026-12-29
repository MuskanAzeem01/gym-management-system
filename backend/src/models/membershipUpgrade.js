
const mongoose = require("mongoose");

const membershipUpgradeSchema = new mongoose.Schema(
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
    },

    oldPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },

    newPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },

    // Backend-calculated upgrade amount
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    remainingDays: {
      type: Number,
      required: true,
      min: 1,
    },

    oldDailyRate: {
      type: Number,
      required: true,
      min: 0,
    },

    newDailyRate: {
      type: Number,
      required: true,
      min: 0,
    },

    // Original expiry date must remain unchanged
    originalEndDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Rejected", "Cancelled"],
      default: "Pending",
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

    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Faster membership upgrade lookups
membershipUpgradeSchema.index({
  member: 1,
  createdAt: -1,
});

membershipUpgradeSchema.index({
  membership: 1,
  status: 1,
});

// Prevent multiple pending upgrades for the same membership
membershipUpgradeSchema.index(
  { membership: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "Pending",
    },
  }
);

const MembershipUpgrade =
  mongoose.models.MembershipUpgrade ||
  mongoose.model("MembershipUpgrade", membershipUpgradeSchema);

module.exports = MembershipUpgrade;
