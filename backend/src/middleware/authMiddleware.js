
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/user");

// AUTHENTICATION MIDDLEWARE
const protect = async (req, res, next) => {
    try {
        // Check JWT secret configuration
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing in environment variables");

            return res.status(500).json({
                success: false,
                message: "Server configuration error"
            });
        }

        // Get token from HttpOnly cookie
        const token = req.cookies?.accessToken;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please login."
            });
        }

        // Verify JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Validate user ID from token
        if (!decoded.sub || !mongoose.isValidObjectId(decoded.sub)) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        // Find user in database
        const user = await User.findById(decoded.sub)
            .select("-password");

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "User not found or account is inactive."
            });
        }

        // Attach authenticated user to request
        req.user = user;

        next();

    } catch (error) {

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token. Please login again."
            });
        }

        console.error("Authentication Error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed."
        });
    }
};


// ROLE-BASED AUTHORIZATION MIDDLEWARE
const authorize = (...allowedRoles) => {
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource."
            });
        }

        next();
    };
};


module.exports = {
    protect,
    authorize
};
