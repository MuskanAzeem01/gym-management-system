
const mongoose = require("mongoose");

const refreshTokenReplaySchema = new mongoose.Schema(
    {
        oldTokenHash: {
            type: String,
            required: true
        },
        encryptedReplacementToken: {
            type: String,
            required: true
        },
        iv: {
            type: String,
            required: true
        },
        authTag: {
            type: String,
            required: true
        },
        graceExpiresAt: {
            type: Date,
            required: true
        }
    },
    { _id: false }
);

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

        previousTokenHashes: {
            type: [String],
            default: [],
            select: false
        },

        refreshTokenReplay: {
            type: [refreshTokenReplaySchema],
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

sessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const Session = mongoose.model("Session", sessionSchema);

module.exports = Session;
