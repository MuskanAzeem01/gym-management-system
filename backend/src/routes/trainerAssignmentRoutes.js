const express = require("express");
const router = express.Router();

const {
    createAssignment,
    getAllAssignments,
    getTrainerAssignments,
    updateAssignment,
    deleteAssignment
} = require("../controllers/trainerAssignmentController");

const { protect, authorize } = require("../middleware/authMiddleware");

// All assignment routes require admin authentication
router.use(protect, authorize("admin"));

// Assign member to trainer
router.post("/", createAssignment);

// Get all assignments
router.get("/", getAllAssignments);

// Get assignments of a specific trainer
router.get("/trainer/:trainerId", getTrainerAssignments);

// Update assignment status
router.patch("/:id", updateAssignment);

// Delete assignment
router.delete("/:id", deleteAssignment);

module.exports = router;