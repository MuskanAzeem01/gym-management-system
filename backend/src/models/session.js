
const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        refreshTokenHash: {
            type: String,
            required: true,
            select: false
        },

        // Previously used refresh token hashes
        previousTokenHashes: {
            type: [String],
            default: [],
            select: false
        },

        expiresAt: {
            type: Date,
            required: true
        },

        revokedAt: {
            type: Date,
            default: null
        },

        replacedByTokenHash: {
            type: String,
            default: null,
            select: false
        },

        userAgent: {
            type: String,
            default: null,
            maxlength: 500
        },

        ipAddress: {
            type: String,
            default: null,
            maxlength: 45
        }
    },
    {
        timestamps: true
    }
);

// Automatically delete expired sessions
sessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const Session = mongoose.model("Session", sessionSchema);

module.exports = Session;
