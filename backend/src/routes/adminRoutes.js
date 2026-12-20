
const express = require("express");
const router = express.Router();

const {
    getAllMembers,
    createMember,
    createTrainer,
    verifyTrainerEmailByAdmin,
    getMemberById,
    updateMember,
    deactivateMember,
    reactivateMember,
    getMemberActivity
} = require("../controllers/adminController");

const {
    getAllTrainers,
    getTrainerMembers,
    assignMemberToTrainer,
    unassignMemberFromTrainer
} = require("../controllers/trainerAssignmentController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// All routes require admin authentication
router.use(protect, authorize("admin"));

// Member routes
router.get("/members", getAllMembers);
router.post("/members", createMember);

router.get("/members/:id/activities", getMemberActivity);
router.get("/members/:id", getMemberById);
router.put("/members/:id", updateMember);
router.patch("/members/:id/deactivate", deactivateMember);
router.patch("/members/:id/reactivate", reactivateMember);

// Trainer management routes
router.get("/trainers", getAllTrainers);
router.post("/trainers", createTrainer);

router.post(
    "/trainers/:trainerId/verify-email",
    verifyTrainerEmailByAdmin
);

router.get("/trainers/:trainerId/members", getTrainerMembers);

router.post(
    "/trainers/:trainerId/members",
    assignMemberToTrainer
);

router.delete(
    "/trainers/:trainerId/members/:memberId",
    unassignMemberFromTrainer
);

module.exports = router;
