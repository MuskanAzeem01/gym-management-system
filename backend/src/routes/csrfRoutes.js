const express = require("express");
const router = express.Router();

const {
    getCSRFToken
} = require("../controllers/csrfController");

const {
    requireTrustedOrigin
} = require("../middleware/csrfMiddleware");

router.get(
    "/csrf-token",
    requireTrustedOrigin,
    getCSRFToken
);

module.exports = router;