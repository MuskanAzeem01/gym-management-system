
const crypto = require("crypto");

const QR_TOKEN_VALIDITY_SECONDS = 60;
const QR_TOKEN_PURPOSE = "GYM_ATTENDANCE";

const getSecret = () => {
    const secret = process.env.QR_ATTENDANCE_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error(
            "QR_ATTENDANCE_SECRET must be configured with at least 32 characters."
        );
    }

    return secret;
};

// Generate secure signature
const generateSignature = (payload) => {
    return crypto
        .createHmac("sha256", getSecret())
        .update(payload)
        .digest("base64url");
};

// Generate QR token
const generateQRToken = () => {
    const now = Math.floor(Date.now() / 1000);

    const payload = {
        purpose: QR_TOKEN_PURPOSE,
        issuedAt: now,
        expiresAt: now + QR_TOKEN_VALIDITY_SECONDS,
        nonce: crypto.randomBytes(16).toString("hex")
    };

    const encodedPayload = Buffer
        .from(JSON.stringify(payload))
        .toString("base64url");

    const signature = generateSignature(encodedPayload);

    return {
        token: `${encodedPayload}.${signature}`,
        expiresAt: new Date(payload.expiresAt * 1000)
    };
};

// Verify QR token
const verifyQRToken = (token) => {
    if (typeof token !== "string") {
        return {
            valid: false,
            reason: "INVALID_QR_TOKEN"
        };
    }

    const parts = token.split(".");

    if (parts.length !== 2) {
        return {
            valid: false,
            reason: "INVALID_QR_TOKEN"
        };
    }

    const [encodedPayload, receivedSignature] = parts;

    try {
        const expectedSignature = generateSignature(encodedPayload);

        const receivedBuffer = Buffer.from(receivedSignature);
        const expectedBuffer = Buffer.from(expectedSignature);

        if (
            receivedBuffer.length !== expectedBuffer.length ||
            !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
        ) {
            return {
                valid: false,
                reason: "INVALID_QR_SIGNATURE"
            };
        }

        const payload = JSON.parse(
            Buffer.from(encodedPayload, "base64url").toString("utf8")
        );

        const now = Math.floor(Date.now() / 1000);

        if (
            payload.purpose !== QR_TOKEN_PURPOSE ||
            !Number.isInteger(payload.issuedAt) ||
            !Number.isInteger(payload.expiresAt) ||
            typeof payload.nonce !== "string" ||
            !/^[a-f0-9]{32}$/.test(payload.nonce)
        ) {
            return {
                valid: false,
                reason: "INVALID_QR_PAYLOAD"
            };
        }

        if (
            payload.issuedAt > now ||
            payload.expiresAt <= now ||
            payload.expiresAt - payload.issuedAt !== QR_TOKEN_VALIDITY_SECONDS
        ) {
            return {
                valid: false,
                reason: "QR_TOKEN_EXPIRED"
            };
        }

        return {
            valid: true,
            payload
        };

    } catch (error) {
        return {
            valid: false,
            reason: "INVALID_QR_TOKEN"
        };
    }
};

module.exports = {
    generateQRToken,
    verifyQRToken,
    QR_TOKEN_VALIDITY_SECONDS
};
