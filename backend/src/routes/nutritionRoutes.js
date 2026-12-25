
const express = require("express");
const router = express.Router();

const {
    getAssignedMembers,
    createNutritionPlan,
    getTrainerNutritionPlans,
    getMemberNutritionPlansForTrainer,
    updateNutritionPlan,
    getMyNutritionPlans
} = require("../controllers/nutritionController");

const {
    saveFoodLog,
    getMyFoodLogs,
    getMemberFoodLogs
} = require("../controllers/foodLogController");

const { protect, authorize } = require("../middleware/authMiddleware");

// All nutrition routes require authentication
router.use(protect);

// ==================== TRAINER ROUTES ====================

// Get assigned members
router.get(
    "/trainer/members",
    authorize("trainer"),
    getAssignedMembers
);

// Create nutrition plan
router.post(
    "/trainer/plans",
    authorize("trainer"),
    createNutritionPlan
);

// Get trainer's nutrition plans
router.get(
    "/trainer/plans",
    authorize("trainer"),
    getTrainerNutritionPlans
);

// Get plans for a specific assigned member
router.get(
    "/trainer/members/:memberId/plans",
    authorize("trainer"),
    getMemberNutritionPlansForTrainer
);

// Update nutrition plan
router.put(
    "/trainer/plans/:id",
    authorize("trainer"),
    updateNutritionPlan
);

// Get food logs of an assigned member
router.get(
    "/trainer/members/:memberId/logs",
    authorize("trainer"),
    getMemberFoodLogs
);

// ==================== MEMBER ROUTES ====================

// Get own nutrition plans
router.get(
    "/member/plans",
    authorize("member"),
    getMyNutritionPlans
);

// Save daily food log
router.post(
    "/member/logs",
    authorize("member"),
    saveFoodLog
);

// Get own food logs
router.get(
    "/member/logs",
    authorize("member"),
    getMyFoodLogs
);

module.exports = router;
