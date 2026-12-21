
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

// Import API routes
const authRoutes = require("./routes/authRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const trainerRoutes = require("./routes/trainerRoutes");
const trainerAssignmentRoutes = require("./routes/trainerAssignmentRoutes");

// Membership routes
const membershipPlanRoutes = require("./routes/membershipPlanRoutes");
const membershipRoutes = require("./routes/membershipRoutes");

// Nutrition routes
const nutritionRoutes = require("./routes/nutritionRoutes");

// Payment routes
const paymentRoutes = require("./routes/paymentRoutes");

// Gym class management routes
const gymClassRoutes = require("./routes/gymClassRoutes");

// Class booking management routes
const bookingRoutes = require("./routes/bookingRoutes");

// Equipment management routes
const equipmentRoutes = require("./routes/equipmentRoutes");

const app = express();

// 1. CORS Configuration
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        credentials: true,
    })
);

// 2. Security and Parsing Middlewares
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// 3. Health Check Route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Gym Management API is running!",
    });
});

// 4. Authentication Routes
app.use("/api/auth", authRoutes);
app.use("/api/auth", sessionRoutes);

// 5. Trainer Routes
app.use("/api/trainers", trainerRoutes);
app.use("/api/trainer-assignments", trainerAssignmentRoutes);

// 6. Membership Routes
app.use("/api/membership-plans", membershipPlanRoutes);
app.use("/api/memberships", membershipRoutes);

// 7. Nutrition Routes
app.use("/api/nutrition", nutritionRoutes);

// 8. Payment Routes
app.use("/api/payments", paymentRoutes);

// 9. Gym Class Management APIs
app.use("/api/classes", gymClassRoutes);

// 10. Class Booking Management APIs
app.use("/api/bookings", bookingRoutes);

// 11. Equipment Management APIs
app.use("/api/equipment", equipmentRoutes);

// 12. Handle Unknown Routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found",
    });
});

// 13. Global Error Handler
app.use((err, req, res, next) => {
    console.error("Server Error:", err);

    res.status(500).json({
        success: false,
        message: "Internal server error",
    });
});

module.exports = app;
