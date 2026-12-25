
const express = require("express");

const {
    getDashboardOverview
} = require("../controllers/dashboardController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// Admin-only dashboard access
router.use(protect);
router.use(authorize("admin"));

router.get("/overview", getDashboardOverview);

module.exports = router;
