const {
    generateCSRFToken
} = require("../services/csrfService");

const {
    CSRF_COOKIE_NAME
} = require("../middleware/csrfMiddleware");

const getCSRFToken = (req, res) => {
    try {
        const token = generateCSRFToken();

        res.cookie(CSRF_COOKIE_NAME, token, {
            httpOnly: false,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.COOKIE_SAME_SITE || "lax",
            path: "/",
            maxAge: 2 * 60 * 60 * 1000
        });

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            csrfToken: token
        });
    } catch (error) {
        console.error("CSRF Token Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to initialize request security."
        });
    }
};

module.exports = {
    getCSRFToken
};