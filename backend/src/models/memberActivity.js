
const mongoose = require("mongoose");

const memberActivitySchema = new mongoose.Schema(
    {
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        action: {
            type: String,
            enum: [
                "MEMBER_CREATED",
                "MEMBER_UPDATED",
                "MEMBER_DEACTIVATED",
                "MEMBER_REACTIVATED"
            ],
            required: true
        },

        description: {
            type: String,
            required: true,
            maxlength: 250
        },

        // Field names only; never store passwords, OTPs or sensitive values.
        changedFields: {
            type: [String],
            default: []
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

memberActivitySchema.index({ member: 1, createdAt: -1 });

module.exports = mongoose.model("MemberActivity", memberActivitySchema);
