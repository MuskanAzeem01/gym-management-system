
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254
        },

        password: {
            type: String,
            required: true,
            minlength: 8,
            select: false
        },

        phone: {
            type: String,
            required: true,
            trim: true,
            maxlength: 20
        },

        role: {
            type: String,
            enum: ["admin", "trainer", "member", "user"],
            default: "member"
        },

        isActive: {
            type: Boolean,
            default: true
        },

        // Email verification
        isEmailVerified: {
            type: Boolean,
            default: false
        },

        emailVerificationOTPHash: {
            type: String,
            select: false,
            default: undefined
        },

        emailVerificationExpiresAt: {
            type: Date,
            select: false,
            default: undefined
        },

        emailVerificationAttempts: {
            type: Number,
            default: 0,
            select: false
        },

        emailVerificationLastSentAt: {
            type: Date,
            select: false,
            default: undefined
        },

        // Password reset
        resetPasswordTokenHash: {
            type: String,
            select: false,
            default: undefined
        },

        resetPasswordExpiresAt: {
            type: Date,
            select: false,
            default: undefined
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
