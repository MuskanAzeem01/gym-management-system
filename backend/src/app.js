
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/authRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const trainerRoutes = require("./routes/trainerRoutes");
const trainerAssignmentRoutes = require("./routes/trainerAssignmentRoutes");
const app = express();


// CORS Configuration
app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        credentials: true
    })
);

// Security and Parsing Middlewares
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
// Trainer-member assignment API
app.use("/api/trainer-assignments", trainerAssignmentRoutes);
// Health Check Route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Gym Management API is running!"
    });
});

// Authentication Routes
app.use("/api/auth", authRoutes);

// Session Management Routes
app.use("/api/auth", sessionRoutes);
//Trainer Routes
app.use("/api/trainers", trainerRoutes);
// Trainer-member assignment API
app.use("/api/trainer-assignments", trainerAssignmentRoutes);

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
