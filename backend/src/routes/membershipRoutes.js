
const express = require("express");

const {
    assignMembership,
    getAllMemberships,
    getMemberMemberships,
    renewMembership,
    cancelMembership
} = require("../controllers/membershipController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// All membership routes require authentication
router.use(protect);

// Admin: Assign membership
router.post("/assign", authorize("admin"), assignMembership);

// Admin: View all memberships
router.get("/", authorize("admin"), getAllMemberships);

// Admin or Member: View memberships
router.get(
    "/member/:memberId",
    authorize("admin", "member"),
    getMemberMemberships
);

// Admin: Renew membership
router.patch("/:id/renew", authorize("admin"), renewMembership);

// Admin: Cancel membership
router.patch("/:id/cancel", authorize("admin"), cancelMembership);
//member
router.get(
    "/member/:memberId",
    authorize("admin", "member"),
    getMemberMemberships
);

module.exports = router;
