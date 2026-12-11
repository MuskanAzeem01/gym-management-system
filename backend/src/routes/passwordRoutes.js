
const express = require("express");

const router = express.Router();

const {
    forgotPassword,
    resetPassword
} = require("../controllers/passwordController");

// Request password reset link
router.post("/forgot-password", forgotPassword);

// Reset password using token
router.post("/reset-password", resetPassword);

module.exports = router;
