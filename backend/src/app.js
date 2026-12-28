
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

// Authentication and session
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
const memberRoutes = require("./routes/memberRoutes");
const membershipPlanRoutes = require("./routes/membershipPlanRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const nutritionRoutes = require("./routes/nutritionRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const gymClassRoutes = require("./routes/gymClassRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const equipmentRoutes = require("./routes/equipmentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

//public Routes
const publicRoutes = require("./routes/publicRoutes");
// Security middleware
const { csrfProtection } = require("./middleware/csrfMiddleware");

const app = express();

// 1. Security headers
app.use(
  helmet({
    strictTransportSecurity:
      process.env.NODE_ENV === "production" ? undefined : false,
  })
);

// 2. CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

// 3. Request parsing
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());


// 4. General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  // Authentication requests are handled by authLimiter separately
  skip: (req) => req.path.startsWith("/auth"),

  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  },
});

// 5. Authentication rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many authentication requests. Please try again later.",
    });
  },
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

// 6. Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "GymFlow API is running!",
  });
});

// 7. CSRF token endpoint must be registered before global CSRF protection
app.use("/api/auth", csrfRoutes);

// 8. Protect all state-changing API requests
app.use("/api", csrfProtection);

// 9. Authentication and session routes
app.use("/api/auth", authRoutes);
app.use("/api/auth", sessionRoutes);

// 10. Password and email verification
app.use("/api/auth", passwordRoutes);
app.use("/api/auth", emailVerificationRoutes);

// 11. User and admin management
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

// 12. Attendance
app.use("/api/attendance", attendanceRoutes);

// 13. Workout management
app.use("/api/workouts", workoutRoutes);

// 14. Progress
app.use("/api/progress", progressRoutes);

// 15. Notifications
app.use("/api/notifications", notificationRoutes);

// 16. Trainer management
app.use("/api/trainers", trainerRoutes);
app.use("/api/trainer-assignments", trainerAssignmentRoutes);

// 17. Member management
app.use("/api/members", memberRoutes);

// 18. Membership management
app.use("/api/membership-plans", membershipPlanRoutes);
app.use("/api/memberships", membershipRoutes);

// 19. Nutrition
app.use("/api/nutrition", nutritionRoutes);

// 20. Payments
app.use("/api/payments", paymentRoutes);

// 21. Gym classes and bookings
app.use("/api/classes", gymClassRoutes);
app.use("/api/bookings", bookingRoutes);

// 22. Equipment
app.use("/api/equipment", equipmentRoutes);

// Public homepage data (read-only)
app.use("/api/public", publicRoutes);
// 23. Admin dashboard
app.use("/api/dashboard", dashboardRoutes);

// 24. Unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// 25. Global error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

module.exports = app;
