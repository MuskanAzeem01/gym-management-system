
const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema(
    {
        // Member account reference
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Selected membership plan reference
        plan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MembershipPlan",
            required: true
        },

        // Membership starting date
        startDate: {
            type: Date,
            required: true,
            default: Date.now
        },

        // Membership expiry date
        endDate: {
            type: Date,
            required: true
        },

        // Membership status
        status: {
            type: String,
            enum: ["Active", "Expired", "Cancelled"],
            default: "Active"
        },

        // Previous membership renewal history
        renewalHistory: [
            {
                renewedAt: {
                    type: Date,
                    default: Date.now
                },
                previousEndDate: Date,
                newEndDate: Date
            }
        ]
    },
    {
        timestamps: true
    }
);

// Indexes for faster membership searches
membershipSchema.index({ member: 1, status: 1 });
membershipSchema.index({ endDate: 1, status: 1 });

const Membership =
    mongoose.models.Membership ||
    mongoose.model("Membership", membershipSchema);

module.exports = Membership;
