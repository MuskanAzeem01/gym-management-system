
const express = require("express");

const router = express.Router();

const {
    refreshAccessToken,
    logout
} = require("../controllers/sessionController");

// Refresh access token
router.post("/refresh", refreshAccessToken);

// Logout current session
router.post("/logout", logout);

module.exports = router;
