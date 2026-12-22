
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

// Authentication and session routes
const authRoutes = require("./routes/authRoutes");
const sessionRoutes = require("./routes/sessionRoutes");

// Developer A routes
const userRoutes = require("./routes/userRoutes");
const passwordRoutes = require("./routes/passwordRoutes");
const emailVerificationRoutes = require("./routes/emailVerificationRoutes");
const csrfRoutes = require("./routes/csrfRoutes");
const adminRoutes = require("./routes/adminRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const workoutRoutes = require("./routes/workoutRoutes");
const progressRoutes = require("./routes/progressRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

// Developer B routes
const trainerRoutes = require("./routes/trainerRoutes");
const trainerAssignmentRoutes = require("./routes/trainerAssignmentRoutes");
const membershipPlanRoutes = require("./routes/membershipPlanRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const nutritionRoutes = require("./routes/nutritionRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const gymClassRoutes = require("./routes/gymClassRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const equipmentRoutes = require("./routes/equipmentRoutes");

// CSRF Middleware
const { csrfProtection } = require("./middleware/csrfMiddleware");

const app = express();

// Security Headers
app.use(
    helmet({
        strictTransportSecurity:
            process.env.NODE_ENV === "production"
                ? undefined
                : false
    })
);

// CORS Configuration
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        credentials: true
    })
);

// Request Parsing
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// General API Rate Limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: "Too many requests. Please try again later."
        });
    }
});

// Authentication Rate Limiter
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: "Too many authentication requests. Please try again later."
        });
    }
});

// Apply Rate Limiters
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

// Health Check
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "GymFlow API is running!"
    });
});

// Register CSRF Token Route before global CSRF protection
app.use("/api/auth", csrfRoutes);

// Protect state-changing API requests
app.use("/api", csrfProtection);

// Authentication Routes
app.use("/api/auth", authRoutes);
app.use("/api/auth", sessionRoutes);

// Password Management Routes
app.use("/api/auth", passwordRoutes);

// Email Verification Routes
app.use("/api/auth", emailVerificationRoutes);

// User Profile Routes
app.use("/api/users", userRoutes);

// Admin Management Routes
app.use("/api/admin", adminRoutes);

// Attendance Routes
app.use("/api/attendance", attendanceRoutes);

// Workout Routes
app.use("/api/workouts", workoutRoutes);

// Progress Routes
app.use("/api/progress", progressRoutes);

// Notification Routes
app.use("/api/notifications", notificationRoutes);

// Trainer Routes
app.use("/api/trainers", trainerRoutes);
app.use("/api/trainer-assignments", trainerAssignmentRoutes);

// Membership Routes
app.use("/api/membership-plans", membershipPlanRoutes);
app.use("/api/memberships", membershipRoutes);

// Nutrition Routes
app.use("/api/nutrition", nutritionRoutes);

// Payment Routes
app.use("/api/payments", paymentRoutes);

// Gym Class Management Routes
app.use("/api/classes", gymClassRoutes);

// Class Booking Routes
app.use("/api/bookings", bookingRoutes);

// Equipment Management Routes
app.use("/api/equipment", equipmentRoutes);

// Handle Unknown Routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error("Server Error:", err);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

module.exports = app;
