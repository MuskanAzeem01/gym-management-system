
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const User = require("../models/user");

const {
    revokeAllUserSessions
} = require("../services/sessionService");

const sendEmail = require("../services/emailService");

const RESET_TOKEN_EXPIRY = 15 * 60 * 1000;

// FRONTEND URL
const FRONTEND_URL =
    process.env.FRONTEND_URL || "http://localhost:3000";


// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail,
            isActive: true
        });

        // Same response whether account exists or not
        const genericResponse = {
            success: true,
            message: "If an account exists with this email, a password reset link will be sent."
        };

        if (!user) {
            return res.status(200).json(genericResponse);
        }

        // Generate a cryptographically secure token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Store only the token hash
        const resetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordTokenHash = resetTokenHash;

        user.resetPasswordExpiresAt = new Date(
            Date.now() + RESET_TOKEN_EXPIRY
        );

        await user.save();

        const resetLink =
            `${FRONTEND_URL}/reset-password?token=${resetToken}`;

        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
                <h2 style="color: #222;">Reset Your GymFlow Password</h2>

                <p>We received a request to reset your GymFlow account password.</p>

                <p>Click the button below to create a new password:</p>

                <a
                    href="${resetLink}"
                    style="
                        display: inline-block;
                        padding: 12px 24px;
                        background-color: #f97316;
                        color: white;
                        text-decoration: none;
                        border-radius: 6px;
                    "
                >
                    Reset Password
                </a>

                <p>This link expires in 15 minutes.</p>

                <p>If you did not request this change, you can safely ignore this email.</p>

                <p>Regards,<br>GymFlow Team</p>
            </div>
        `;

        try {
            await sendEmail({
                to: user.email,
                subject: "Reset Your GymFlow Password",
                html
            });
        } catch (emailError) {
            // Remove the unused reset token if email delivery fails
            user.resetPasswordTokenHash = undefined;
            user.resetPasswordExpiresAt = undefined;

            await user.save();

            throw emailError;
        }

        return res.status(200).json(genericResponse);

    } catch (error) {
        console.error("Forgot Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process password reset request"
        });
    }
};


// RESET PASSWORD
const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (
            typeof token !== "string" ||
            !/^[a-f0-9]{64}$/i.test(token) ||
            typeof newPassword !== "string" ||
            newPassword.length < 8 ||
            Buffer.byteLength(newPassword, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid token and password of at least 8 characters"
            });
        }

        const resetTokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordTokenHash: resetTokenHash,
            resetPasswordExpiresAt: {
                $gt: new Date()
            },
            isActive: true
        }).select("+password +resetPasswordTokenHash +resetPasswordExpiresAt");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Password reset link is invalid or expired"
            });
        }

        // Hash new password
        user.password = await bcrypt.hash(newPassword, 12);

        // Invalidate the reset link
        user.resetPasswordTokenHash = undefined;
        user.resetPasswordExpiresAt = undefined;

        await user.save();

        // Revoke all existing sessions
        await revokeAllUserSessions(user._id);

        return res.status(200).json({
            success: true,
            message: "Password reset successful. Please login with your new password."
        });

    } catch (error) {
        console.error("Reset Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reset password"
        });
    }
};


module.exports = {
    forgotPassword,
    resetPassword
};
