
const express = require("express");
const router = express.Router();

const {
    getAllMembers,
    createMember,
    createTrainer,
    getAllTrainers,
    verifyTrainerEmailByAdmin,
    setTrainerApproval,
    getMemberById,
    updateMember,
    deactivateMember,
    updateCombinedTrainer,
    deactivateCombinedTrainer,
    reactivateMember,
    getMemberActivity
} = require("../controllers/adminController");

const {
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

// Trainer profile routes
router.put("/trainers/:trainerId/profile", updateCombinedTrainer);
router.patch("/trainers/:trainerId/deactivate", deactivateCombinedTrainer);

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

// Trainer email verification
router.post(
    "/trainers/:trainerId/verify-email",
    verifyTrainerEmailByAdmin
);

// Separate admin approval
router.patch(
    "/trainers/:trainerId/approval",
    setTrainerApproval
);

// Trainer assignment routes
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
