
const jwt = require("jsonwebtoken");

const User = require("../models/user");

const {
    rotateSession,
    findSession,
    revokeSession
} = require("../services/sessionService");

// COOKIE CONFIGURATION
const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: process.env.COOKIE_SAME_SITE || "lax",
    path: "/"
};

const ACCESS_TOKEN_EXPIRY = 15 * 60 * 1000;
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000;


// REFRESH ACCESS TOKEN
const refreshAccessToken = async (req, res) => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is required. Please login again."
            });
        }

        const result = await rotateSession(refreshToken, req);

        if (result.status !== "rotated") {
            res.clearCookie("accessToken", cookieOptions);
            res.clearCookie("refreshToken", cookieOptions);

            return res.status(401).json({
                success: false,
                message: result.status === "reuse_detected"
                    ? "Session security issue detected. Please login again."
                    : "Invalid or expired session. Please login again."
            });
        }

        // Verify that the account still exists and is active
        const user = await User.findById(result.session.user)
            .select("-password");

        if (!user || !user.isActive) {
            await revokeSession(result.session._id);

            res.clearCookie("accessToken", cookieOptions);
            res.clearCookie("refreshToken", cookieOptions);

            return res.status(401).json({
                success: false,
                message: "Account is inactive. Please contact the administrator."
            });
        }

        // Generate a new short-lived access token
        const accessToken = jwt.sign(
            {
                sub: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "15m"
            }
        );

        // Set new cookies
        res.cookie("accessToken", accessToken, {
            ...cookieOptions,
            maxAge: ACCESS_TOKEN_EXPIRY
        });

        res.cookie("refreshToken", result.refreshToken, {
            ...cookieOptions,
            maxAge: REFRESH_TOKEN_EXPIRY
        });

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Session refreshed successfully"
        });

    } catch (error) {
        console.error("Refresh Token Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to refresh session"
        });
    }
};


// LOGOUT
const logout = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        if (refreshToken) {
            const session = await findSession(refreshToken);

            if (session) {
                await revokeSession(session._id);
            }
        }

        res.clearCookie("accessToken", cookieOptions);
        res.clearCookie("refreshToken", cookieOptions);

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });

    } catch (error) {
        console.error("Logout Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to logout"
        });
    }
};


module.exports = {
    refreshAccessToken,
    logout
};
