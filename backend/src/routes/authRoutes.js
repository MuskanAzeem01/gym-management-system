const express = require("express");
const router = express.Router();

const {
  signup,
  login,
  getCurrentUser,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const { authLimiter } = require("../middleware/rateLimiters");

// Public authentication routes
router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);

// Protected current-user route
router.get("/me", protect, getCurrentUser);

module.exports = router;