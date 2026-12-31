
const crypto = require("crypto");
const { verifyCSRFToken } = require("../services/csrfService");

const CSRF_COOKIE_NAME = "csrfToken";

const getRequestOrigin = (value) => {
    try {
        return new URL(value).origin;
    } catch {
        return null;
    }
};

const isTrustedOrigin = (req) => {
    const allowedOrigin = process.env.FRONTEND_URL;
    const requestOrigin = req.get("Origin");

    return Boolean(
        allowedOrigin &&
        requestOrigin &&
        getRequestOrigin(requestOrigin) ===
            getRequestOrigin(allowedOrigin)
    );
};

const isTrustedReferer = (req) => {
    const allowedOrigin = process.env.FRONTEND_URL;
    const referer = req.get("Referer");

    return Boolean(
        allowedOrigin &&
        referer &&
        getRequestOrigin(referer) ===
            getRequestOrigin(allowedOrigin)
    );
};

// Diagnostic logging: never log actual token values.
const logCSRFRejection = (req, reason) => {
    console.warn("[CSRF Diagnostic]", {
        reason,
        method: req.method,
        path: req.originalUrl,
        allowedOrigin: getRequestOrigin(process.env.FRONTEND_URL),
        requestOrigin: getRequestOrigin(req.get("Origin")),
        refererOrigin: getRequestOrigin(req.get("Referer")),
        cookiePresent: typeof req.cookies?.[CSRF_COOKIE_NAME] === "string",
        headerPresent: typeof req.get("X-CSRF-Token") === "string"
    });
};

const requireTrustedOrigin = (req, res, next) => {
    const requestOrigin = req.get("Origin");

    const trusted = requestOrigin
        ? isTrustedOrigin(req)
        : isTrustedReferer(req);

    if (!trusted) {
        logCSRFRejection(req, "TRUSTED_ORIGIN_CHECK_FAILED");

        return res.status(403).json({
            success: false,
            code: "CSRF_ORIGIN_INVALID",
            message: "Request origin is not allowed."
        });
    }

    next();
};

const csrfProtection = (req, res, next) => {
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
        logCSRFRejection(req, "CSRF_ORIGIN_INVALID");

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
        logCSRFRejection(req, "CSRF_TOKEN_MISSING_OR_INVALID");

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
        logCSRFRejection(req, "CSRF_TOKEN_MISMATCH");

        return res.status(403).json({
            success: false,
            code: "CSRF_INVALID",
            message: "CSRF token verification failed."
        });
    }

    next();
};

module.exports = {
    CSRF_COOKIE_NAME,
    isTrustedOrigin,
    requireTrustedOrigin,
    csrfProtection
};
