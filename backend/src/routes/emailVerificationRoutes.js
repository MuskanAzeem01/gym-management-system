
const express = require("express");

const router = express.Router();

const {
    verifyEmail,
    resendVerificationOTP
} = require("../controllers/emailVerificationController");

// Verify email using OTP
router.post("/verify-email", verifyEmail);

// Resend verification OTP
router.post("/resend-verification-otp", resendVerificationOTP);

module.exports = router;
