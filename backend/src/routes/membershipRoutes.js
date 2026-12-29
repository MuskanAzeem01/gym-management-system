const express = require("express");

const {
    assignMembership,
    getAllMemberships,
    getMemberMemberships,
    renewMembership,
    cancelMembership,
    createMembershipUpgrade
} = require("../controllers/membershipController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// All membership routes require authentication
router.use(protect);

// =====================================
// ADMIN ROUTES
// =====================================

router.post(
    "/assign",
    authorize("admin"),
    assignMembership
);

router.get(
    "/",
    authorize("admin"),
    getAllMemberships
);

router.post(
    "/:id/upgrade",
    authorize("admin"),
    createMembershipUpgrade
);

router.patch(
    "/:id/renew",
    authorize("admin"),
    renewMembership
);

router.patch(
    "/:id/cancel",
    authorize("admin"),
    cancelMembership
);

// =====================================
// MEMBER / ADMIN ROUTES
// =====================================

router.get(
    "/member/:memberId",
    authorize("admin", "member"),
    getMemberMemberships
);
module.exports = router;
