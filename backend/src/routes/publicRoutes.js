const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const {
    getPublicHomeData,
} = require("../controllers/publicController");

const {
    submitContactForm,
} = require("../controllers/contactController");

// Contact form rate limiter: maximum 5 submissions per 15 minutes per IP.
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many messages submitted. Please try again later.",
    },
});

// Public homepage data
router.get("/home", getPublicHomeData);

// Contact form submission
router.post("/contact", contactLimiter, submitContactForm);

module.exports = router;