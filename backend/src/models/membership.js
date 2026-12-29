
const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },

    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    endDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Active", "Expired", "Cancelled"],
      default: "Pending",
      index: true,
    },

    expiryReminderEmailSent: {
      type: Boolean,
      default: false,
    },

    expiryReminderNotificationSent: {
      type: Boolean,
      default: false,
    },

    expiryEmailSent: {
      type: Boolean,
      default: false,
    },

    expiryNotificationSent: {
      type: Boolean,
      default: false,
    },

    expiryNotificationSentAt: {
      type: Date,
      default: null,
    },

    renewalHistory: [
      {
        renewedAt: {
          type: Date,
          default: Date.now,
        },
        previousEndDate: Date,
        newEndDate: Date,
      },
    ],

    upgradeHistory: [
      {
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

        upgradeRequest: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "MembershipUpgrade",
          required: true,
        },

        amountPaid: {
          type: Number,
          required: true,
          min: 0.01,
        },

        upgradedAt: {
          type: Date,
          default: Date.now,
        },

        verifiedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
membershipSchema.index({ member: 1, status: 1 });
membershipSchema.index({ endDate: 1, status: 1 });

const Membership =
  mongoose.models.Membership ||
  mongoose.model("Membership", membershipSchema);

module.exports = Membership;
