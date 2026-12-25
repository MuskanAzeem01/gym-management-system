
const express = require("express");

const router = express.Router();

const {
    getMyProfile,
    updateMyProfile
} = require("../controllers/userController");

const { protect } = require("../middleware/authMiddleware");

// Get logged-in user's profile
router.get("/me", protect, getMyProfile);

// Update logged-in user's profile
router.patch("/me", protect, updateMyProfile);

module.exports = router;
