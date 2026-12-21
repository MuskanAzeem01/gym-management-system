
const express = require("express");

const router = express.Router();

const {
    signup,
    login,
    getCurrentUser,
    refresh,
    logout
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Public routes
router.post("/signup", signup);
router.post("/login", login);
// Refresh access token
router.post("/refresh", refresh);
// Protected current-user route
router.get("/me", protect, getCurrentUser);

// Logout route
router.post("/logout", logout);

module.exports = router;
