
const User = require("../models/user");
const sendEmail = require("../services/emailService");

const {
    generateOTP,
    hashOTP,
    verifyOTP,
    OTP_EXPIRY,
    MAX_OTP_ATTEMPTS,
    RESEND_COOLDOWN
} = require("../services/emailVerificationService");

const escapeHTML = (value) => {
    return value.replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
};

// VERIFY EMAIL
const verifyEmail = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (
            typeof email !== "string" ||
            typeof otp !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email and 6-digit verification code"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail
        }).select(
            "+emailVerificationOTPHash " +
            "+emailVerificationExpiresAt " +
            "+emailVerificationAttempts"
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification code"
            });
        }

        if (user.isEmailVerified) {
            return res.status(200).json({
                success: true,
                message: "Email is already verified"
            });
        }

        if (
            !user.emailVerificationOTPHash ||
            !user.emailVerificationExpiresAt ||
            user.emailVerificationExpiresAt.getTime() <= Date.now()
        ) {
            return res.status(400).json({
                success: false,
                message: "Verification code has expired. Please request a new code."
            });
        }

        if (user.emailVerificationAttempts >= MAX_OTP_ATTEMPTS) {
            return res.status(429).json({
                success: false,
                message: "Maximum verification attempts reached. Please request a new code."
            });
        }

        const isValidOTP = verifyOTP(
            otp,
            user.emailVerificationOTPHash
        );

        if (!isValidOTP) {
            user.emailVerificationAttempts += 1;

            if (user.emailVerificationAttempts >= MAX_OTP_ATTEMPTS) {
                user.emailVerificationOTPHash = undefined;
                user.emailVerificationExpiresAt = undefined;
            }

            await user.save();

            return res.status(400).json({
                success: false,
                message: user.emailVerificationAttempts >= MAX_OTP_ATTEMPTS
                    ? "Maximum attempts reached. Please request a new code."
                    : "Incorrect verification code"
            });
        }

        // Mark email as verified
        user.isEmailVerified = true;
        user.emailVerificationOTPHash = undefined;
        user.emailVerificationExpiresAt = undefined;
        user.emailVerificationAttempts = 0;
        user.emailVerificationLastSentAt = undefined;

        await user.save();

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You can now log in."
        });

    } catch (error) {
        console.error("Email Verification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during email verification"
        });
    }
};


// RESEND VERIFICATION OTP
const resendVerificationOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail
        }).select("+emailVerificationLastSentAt");

        // Generic response prevents revealing whether an account exists
        if (!user || user.isEmailVerified) {
            return res.status(200).json({
                success: true,
                message: "If the account requires verification, a new code will be sent."
            });
        }

        // Resend cooldown
        if (user.emailVerificationLastSentAt) {
            const elapsed = Date.now() - user.emailVerificationLastSentAt.getTime();

            if (elapsed < RESEND_COOLDOWN) {
                return res.status(200).json({
                    success: true,
                    message: "If the account requires verification, a new code will be sent after the cooldown."
                });
            }
        }

        const otp = generateOTP();

        user.emailVerificationOTPHash = hashOTP(otp);
        user.emailVerificationExpiresAt = new Date(Date.now() + OTP_EXPIRY);
        user.emailVerificationAttempts = 0;
        user.emailVerificationLastSentAt = new Date();

        await user.save();

        const safeName = escapeHTML(user.name);

        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 24px; color: #222;">
                <h2 style="color: #f36b21;">GymFlow Email Verification</h2>

                <p>Hi ${safeName},</p>

                <p>Here is your new email verification code:</p>

                <div style="background: #fff3eb; padding: 18px; text-align: center; border-radius: 8px;">
                    <h1 style="letter-spacing: 8px; color: #f36b21; margin: 0;">
                        ${otp}
                    </h1>
                </div>

                <p>This code expires in 10 minutes.</p>

                <p>If you did not request this code, you can ignore this email.</p>

                <p>Regards,<br>GymFlow Team</p>
            </div>
        `;

        const text = `
GymFlow Email Verification

Hi ${user.name},

Your new email verification code is: ${otp}

This code expires in 10 minutes.

If you did not request this code, you can ignore this email.

GymFlow Team
        `;

        try {
            await sendEmail({
                to: cleanEmail,
                subject: "Your new GymFlow verification code",
                html,
                text
            });
        } catch (emailError) {
            console.error("Resend Verification Email Error:", emailError);

            return res.status(503).json({
                success: false,
                message: "Unable to send verification email. Please try again after the cooldown."
            });
        }

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "If the account requires verification, a new code has been sent."
        });

    } catch (error) {
        console.error("Resend OTP Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while requesting a new code"
        });
    }
};


module.exports = {
    verifyEmail,
    resendVerificationOTP
};
