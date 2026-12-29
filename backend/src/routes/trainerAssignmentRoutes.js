
const express = require("express");
const router = express.Router();

const {
    getAllAssignments,
    getAllTrainers,
    getTrainerMembers,
    assignMemberToTrainer,
    unassignMemberFromTrainer,
} = require("../controllers/trainerAssignmentController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Admin authentication
router.use(protect, authorize("admin"));

// Get all active trainers
router.get("/trainers", getAllTrainers);

// Get all assignments
router.get("/", getAllAssignments);

// Get members assigned to a trainer
router.get("/trainer/:trainerId/members", getTrainerMembers);

// Assign member to trainer
router.post("/trainer/:trainerId/members", assignMemberToTrainer);

// Unassign member from trainer
router.delete(
    "/trainer/:trainerId/members/:memberId",
    unassignMemberFromTrainer
);

module.exports = router;
