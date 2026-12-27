
const express = require("express");

const {
    createMyProgress,
    getMyProgressHistory,
    getMyProgressStatistics,
    getAssignedMemberProgressHistory,
    getAssignedMemberProgressStatistics
} = require("../controllers/progressController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const requireActiveMembership = require("../middleware/requireActiveMembership");

const router = express.Router();

// All progress routes require authentication
router.use(protect);

// =====================================
// MEMBER PROGRESS
// MEMBER + ACTIVE MEMBERSHIP REQUIRED
// =====================================

// Add own progress
router.post(
    "/",
    authorize("member"),
    requireActiveMembership,
    createMyProgress
);

// Get own progress history
router.get(
    "/my-history",
    authorize("member"),
    requireActiveMembership,
    getMyProgressHistory
);

// Get own progress statistics
router.get(
    "/my-statistics",
    authorize("member"),
    requireActiveMembership,
    getMyProgressStatistics
);

// =====================================
// TRAINER PROGRESS
// ASSIGNED MEMBERS ONLY
// TRAINER ONLY
// =====================================

// Get assigned member's progress history
router.get(
    "/member/:memberId/history",
    authorize("trainer"),
    getAssignedMemberProgressHistory
);

// Get assigned member's progress statistics
router.get(
    "/member/:memberId/statistics",
    authorize("trainer"),
    getAssignedMemberProgressStatistics
);

module.exports = router;
