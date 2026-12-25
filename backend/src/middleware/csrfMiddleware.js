
const crypto = require("crypto");

const { verifyCSRFToken } = require("../services/csrfService");

const CSRF_COOKIE_NAME = "csrfToken";

// =====================================
// CHECK TRUSTED ORIGIN
// =====================================

const isTrustedOrigin = (req) => {
    const allowedOrigin = process.env.FRONTEND_URL;
    const requestOrigin = req.get("Origin");

    return Boolean(
        allowedOrigin &&
        requestOrigin &&
        requestOrigin === allowedOrigin
    );
};

// =====================================
// REQUIRE TRUSTED ORIGIN
// =====================================

const requireTrustedOrigin = (req, res, next) => {
    if (!isTrustedOrigin(req)) {
        return res.status(403).json({
            success: false,
            code: "CSRF_ORIGIN_INVALID",
            message: "Request origin is not allowed."
        });
    }

    next();
};

// =====================================
// CSRF PROTECTION
// =====================================

const csrfProtection = (req, res, next) => {

    // TEMPORARY: Skip CSRF only during local development
    if (
        process.env.NODE_ENV === "development" &&
        process.env.DISABLE_CSRF === "true"
    ) {
        return next();
    }

    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    if (!isTrustedOrigin(req)) {
        return res.status(403).json({
            success: false,
            code: "CSRF_ORIGIN_INVALID",
            message: "Request origin is not allowed."
        });
    }

    const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
    const headerToken = req.get("X-CSRF-Token");

    if (
        typeof cookieToken !== "string" ||
        typeof headerToken !== "string" ||
        !verifyCSRFToken(cookieToken) ||
        !verifyCSRFToken(headerToken)
    ) {
        return res.status(403).json({
            success: false,
            code: "CSRF_INVALID",
            message: "Invalid or missing CSRF token."
        });
    }

    const cookieBuffer = Buffer.from(cookieToken);
    const headerBuffer = Buffer.from(headerToken);

    if (
        cookieBuffer.length !== headerBuffer.length ||
        !crypto.timingSafeEqual(cookieBuffer, headerBuffer)
    ) {
        return res.status(403).json({
            success: false,
            code: "CSRF_INVALID",
            message: "CSRF token verification failed."
        });
    }

    next();
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
    CSRF_COOKIE_NAME,
    isTrustedOrigin,
    requireTrustedOrigin,
    csrfProtection
};
