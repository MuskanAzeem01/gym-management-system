
const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const {
    createSession,
    findSession,
    revokeSession
} = require("../services/sessionService");

const ACCESS_TOKEN_EXPIRY = 15 * 60 * 1000;
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.COOKIE_SAME_SITE || "lax",
    path: "/"
};

// SIGNUP
const signup = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            typeof phone !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid input fields"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();

        if (
            !cleanName ||
            cleanName.length > 80 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
            cleanEmail.length > 254 ||
            !cleanPhone ||
            cleanPhone.length > 20 ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Please check your name, email, phone or password"
            });
        }

        const existingUser = await User.findOne({
            email: cleanEmail
        }).select("_id");

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password: hashedPassword,
            phone: cleanPhone,
            role: "member"
        });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        console.error("Signup Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during registration"
        });
    }
};

// LOGIN
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail
        });

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const { refreshToken } = await createSession(user, req);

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

        res.cookie("accessToken", accessToken, {
            ...cookieOptions,
            maxAge: ACCESS_TOKEN_EXPIRY
        });

        res.cookie("refreshToken", refreshToken, {
            ...cookieOptions,
            maxAge: REFRESH_TOKEN_EXPIRY
        });

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during login"
        });
    }
};

// REFRESH ACCESS TOKEN
const refresh = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token missing"
            });
        }

        const result = await require("../services/sessionService")
            .rotateSession(refreshToken, req);

        if (result.status !== "rotated") {
            res.clearCookie("accessToken", cookieOptions);
            res.clearCookie("refreshToken", cookieOptions);

            return res.status(401).json({
                success: false,
                message: "Session expired or invalid"
            });
        }

        const user = await User.findById(result.session.user);

        if (!user || !user.isActive) {
            await revokeSession(result.session._id);

            res.clearCookie("accessToken", cookieOptions);
            res.clearCookie("refreshToken", cookieOptions);

            return res.status(401).json({
                success: false,
                message: "User account is unavailable"
            });
        }

        const accessToken = jwt.sign(
            {
                sub: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "15m" }
        );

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
            message: "Token refreshed successfully"
        });

    } catch (error) {
        console.error("Refresh Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to refresh session"
        });
    }
};


// GET CURRENT LOGGED-IN USER
const getCurrentUser = async (req, res) => {
    try {
        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role
            }
        });

    } catch (error) {
        console.error("Get Current User Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch current user."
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

        // Clear authentication cookies
        res.clearCookie("accessToken", cookieOptions);
        res.clearCookie("refreshToken", cookieOptions);

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });

    } catch (error) {
        console.error("Logout Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to logout."
        });
    }
};

module.exports = {
    signup,
    login,
    refresh,
    getCurrentUser,
    logout
};
