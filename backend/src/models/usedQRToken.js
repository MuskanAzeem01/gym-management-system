
const mongoose = require("mongoose");

const usedQRTokenSchema = new mongoose.Schema(
    {
        nonce: {
            type: String,
            required: true,
            trim: true
        },

        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

// Same QR token can be used by different members,
// but each member can use it only once.
usedQRTokenSchema.index(
    { nonce: 1, member: 1 },
    {
        unique: true,
        name: "unique_qr_token_per_member"
    }
);

// Automatically remove expired records.
usedQRTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
    "UsedQRToken",
    usedQRTokenSchema
);
