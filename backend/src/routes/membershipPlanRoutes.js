
const express = require("express");

const {
    createPlan,
    getAllPlans,
    getPlanById,
    updatePlan,
    deletePlan
} = require("../controllers/membershipPlanController");

// Import authentication middleware
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all membership plan routes
router.use(protect);

// Only admin can manage membership plans
router.use(authorize("admin"));

// Create a membership plan
router.post("/", createPlan);

// Get all membership plans
router.get("/", getAllPlans);

// Get a single membership plan
router.get("/:id", getPlanById);

// Update a membership plan
router.put("/:id", updatePlan);

// Delete a membership plan
router.delete("/:id", deletePlan);

module.exports = router;
