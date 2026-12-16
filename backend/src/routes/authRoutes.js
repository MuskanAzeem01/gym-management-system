
const express = require("express");

const router = express.Router();

const {
    signup,
    login,
    getCurrentUser,
    logout
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Public routes
router.post("/signup", signup);
router.post("/login", login);

// Protected current-user route
router.get("/me", protect, getCurrentUser);

// Logout route
router.post("/logout", logout);

module.exports = router;
