
const crypto = require("crypto");

const OTP_EXPIRY = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN = 60 * 1000; // 60 seconds

// Generate a secure 6-digit OTP
const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Create HMAC hash of OTP
const hashOTP = (otp) => {
    const secret = process.env.OTP_SECRET;

    if (!secret) {
        throw new Error("OTP_SECRET is not configured");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(otp)
        .digest("hex");
};

// Compare OTP hashes safely
const verifyOTP = (otp, storedHash) => {
    if (
        typeof otp !== "string" ||
        !/^\d{6}$/.test(otp) ||
        typeof storedHash !== "string" ||
        !/^[a-f0-9]{64}$/i.test(storedHash)
    ) {
        return false;
    }

    const submittedHash = Buffer.from(hashOTP(otp), "hex");
    const savedHash = Buffer.from(storedHash, "hex");

    return crypto.timingSafeEqual(submittedHash, savedHash);
};

module.exports = {
    generateOTP,
    hashOTP,
    verifyOTP,
    OTP_EXPIRY,
    MAX_OTP_ATTEMPTS,
    RESEND_COOLDOWN
};
