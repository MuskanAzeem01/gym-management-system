const express = require("express");
const router = express.Router();

const {
  refreshAccessToken,
  logout,
} = require("../controllers/sessionController");

const { sessionLimiter } = require("../middleware/rateLimiters");

// Refresh access token
router.post("/refresh", sessionLimiter, refreshAccessToken);

// Logout current session
router.post("/logout", sessionLimiter, logout);

module.exports = router;