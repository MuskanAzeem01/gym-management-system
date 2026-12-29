const { rateLimit } = require("express-rate-limit");

// Login and signup: 20 requests per 15 minutes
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

// Refresh and logout: 60 requests per 15 minutes
const sessionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many session requests. Please try again later.",
    });
  },
});

module.exports = { authLimiter, sessionLimiter };
