
const mongoose = require("mongoose");

// Individual payment transaction
const transactionSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "Bank Transfer"],
      required: true,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    transactionId: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: true }
);

// Main payment schema
const paymentSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    membership: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Membership",
      required: true,
    },

    paymentType: {
      type: String,
      enum: ["Membership", "Upgrade", "Renewal"],
      default: "Membership",
      index: true,
    },

    upgradeRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipUpgrade",
      default: null,
    },

    renewalRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipRenewal",
      default: null,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    finalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Partially Paid", "Refunded"],
      default: "Pending",
    },

    transactions: {
      type: [transactionSchema],
      default: [],
    },

    refunds: [
      {
        amount: {
          type: Number,
          required: true,
          min: 0,
        },
        reason: {
          type: String,
          trim: true,
          default: "",
        },
        refundedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

// Existing indexes
paymentSchema.index({ member: 1, createdAt: -1 });
paymentSchema.index({ membership: 1 });
paymentSchema.index({ upgradeRequest: 1 }, { sparse: true });
paymentSchema.index({ renewalRequest: 1 }, { sparse: true });

// Only one upgrade payment per upgrade request
paymentSchema.index(
  { upgradeRequest: 1, paymentType: 1 },
  {
    unique: true,
    partialFilterExpression: {
      paymentType: "Upgrade",
      upgradeRequest: { $type: "objectId" },
    },
    name: "unique_upgrade_request_payment",
  }
);

// Only one renewal payment per renewal request
paymentSchema.index(
  { renewalRequest: 1, paymentType: 1 },
  {
    unique: true,
    partialFilterExpression: {
      paymentType: "Renewal",
      renewalRequest: { $type: "objectId" },
    },
    name: "unique_renewal_request_payment",
  }
);

const Payment =
  mongoose.models.Payment ||
  mongoose.model("Payment", paymentSchema);

module.exports = Payment;
