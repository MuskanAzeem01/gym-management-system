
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

// Protect all membership routes
router.use(protect);

// Only admin can manage memberships
router.use(authorize("admin"));

// Assign membership to a member
router.post("/assign", assignMembership);

// Get all memberships
router.get("/", getAllMemberships);

// Get memberships of a specific member
router.get("/member/:memberId", getMemberMemberships);

// Renew membership
router.patch("/:id/renew", renewMembership);

// Cancel membership
router.patch("/:id/cancel", cancelMembership);

module.exports = router;
