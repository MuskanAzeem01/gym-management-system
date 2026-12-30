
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

// Public routes
const publicRoutes = require("./routes/publicRoutes");

// Security middleware
const { csrfProtection } = require("./middleware/csrfMiddleware");

// Membership expiry scheduler service
const {
  runMembershipExpiryChecks,
} = require("./services/membershipScheduler");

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
  limit: process.env.NODE_ENV === "production" ? 100 : 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  // Authentication routes use their own limiter
  skip: (req) => req.path.startsWith("/auth"),

  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  },
});

app.use("/api", apiLimiter);

// 5. Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "GymFlow API is running!",
  });
});

// 6. CSRF token endpoint must be registered before global CSRF protection
app.use("/api/auth", csrfRoutes);

// 7. Protect state-changing API requests
app.use("/api", csrfProtection);

// 8. Authentication and session routes
app.use("/api/auth", authRoutes);
app.use("/api/auth", sessionRoutes);

// 9. Password and email verification
app.use("/api/auth", passwordRoutes);
app.use("/api/auth", emailVerificationRoutes);

// 10. User and admin management
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

// 11. Attendance
app.use("/api/attendance", attendanceRoutes);

// 12. Workout management
app.use("/api/workouts", workoutRoutes);

// 13. Progress
app.use("/api/progress", progressRoutes);

// 14. Notifications
app.use("/api/notifications", notificationRoutes);

// 15. Trainer management
app.use("/api/trainers", trainerRoutes);
app.use("/api/trainer-assignments", trainerAssignmentRoutes);

// 16. Member management
app.use("/api/members", memberRoutes);

// 17. Membership management
app.use("/api/membership-plans", membershipPlanRoutes);
app.use("/api/memberships", membershipRoutes);

// 18. Nutrition
app.use("/api/nutrition", nutritionRoutes);

// 19. Payments
app.use("/api/payments", paymentRoutes);

// 20. Gym classes and bookings
app.use("/api/classes", gymClassRoutes);
app.use("/api/bookings", bookingRoutes);

// 21. Equipment
app.use("/api/equipment", equipmentRoutes);

// 22. Public homepage data
app.use("/api/public", publicRoutes);

// 23. Admin dashboard
app.use("/api/dashboard", dashboardRoutes);

// 24. Membership expiry cron endpoint
app.get("/api/cron/membership-expiry", async (req, res) => {
  const cronSecret = process.env.CRON_SECRET;

  if (
    !cronSecret ||
    req.headers.authorization !== `Bearer ${cronSecret}`
  ) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  try {
    await runMembershipExpiryChecks();

    return res.status(200).json({
      success: true,
      message: "Membership expiry checks completed.",
    });
  } catch (error) {
    console.error("Membership cron failed:", error);

    return res.status(500).json({
      success: false,
      message: "Membership expiry checks failed.",
    });
  }
});

// 25. Unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// 26. Global error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

module.exports = app;
