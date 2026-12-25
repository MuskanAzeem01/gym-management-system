const crypto = require("crypto");

const CSRF_TOKEN_TTL = 2 * 60 * 60 * 1000;

const getSecret = () => {
    const secret = process.env.CSRF_SECRET;

    if (typeof secret !== "string" || Buffer.byteLength(secret, "utf8") < 32) {
        throw new Error("CSRF_SECRET must contain at least 32 bytes");
    }

    return secret;
};

const createSignature = (payload) => {
    return crypto
        .createHmac("sha256", getSecret())
        .update(payload)
        .digest("hex");
};

const generateCSRFToken = () => {
    const timestamp = Date.now().toString();
    const nonce = crypto.randomBytes(32).toString("hex");

    const payload = `${timestamp}.${nonce}`;
    const signature = createSignature(payload);

    return `${payload}.${signature}`;
};

const verifyCSRFToken = (token) => {
    if (
        typeof token !== "string" ||
        token.length > 200 ||
        !/^\d{13}\.[a-f0-9]{64}\.[a-f0-9]{64}$/i.test(token)
    ) {
        return false;
    }

    const [timestampString, nonce, signature] = token.split(".");
    const timestamp = Number(timestampString);
    const now = Date.now();

    if (
        !Number.isSafeInteger(timestamp) ||
        timestamp > now + 60 * 1000 ||
        now - timestamp > CSRF_TOKEN_TTL
    ) {
        return false;
    }

    const payload = `${timestampString}.${nonce}`;

    const expectedSignature = Buffer.from(
        createSignature(payload),
        "hex"
    );

    const submittedSignature = Buffer.from(signature, "hex");

    return (
        expectedSignature.length === submittedSignature.length &&
        crypto.timingSafeEqual(expectedSignature, submittedSignature)
    );
};

module.exports = {
    generateCSRFToken,
    verifyCSRFToken,
    CSRF_TOKEN_TTL
};
