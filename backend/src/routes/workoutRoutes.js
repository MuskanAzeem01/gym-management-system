
const express = require("express");

const {
    createExerciseController,
    getExercisesController,
    updateExerciseController,
    deleteExerciseController,
    createWorkoutPlanController,
    getWorkoutPlansController,
    updateWorkoutPlanController,
    deleteWorkoutPlanController,
    assignWorkoutController,
    getMyAssignedMembersController,
    getMyWorkoutsController,
    createWorkoutLogController,
    getMyWorkoutLogsController
} = require("../controllers/workoutController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const requireActiveMembership = require("../middleware/requireActiveMembership");

const router = express.Router();

router.use(protect);

// =====================================
// EXERCISE LIBRARY
// ADMIN + TRAINER CAN READ
// ADMIN CAN MANAGE
// =====================================

router.get(
    "/exercises",
    authorize("admin", "trainer"),
    getExercisesController
);

router.post(
    "/exercises",
    authorize("admin"),
    createExerciseController
);

router.patch(
    "/exercises/:id",
    authorize("admin"),
    updateExerciseController
);

router.delete(
    "/exercises/:id",
    authorize("admin"),
    deleteExerciseController
);

// =====================================
// WORKOUT PLANS
// TRAINER ONLY
// =====================================

router.post(
    "/plans",
    authorize("trainer"),
    createWorkoutPlanController
);

router.get(
    "/plans",
    authorize("trainer"),
    getWorkoutPlansController
);

router.patch(
    "/plans/:id",
    authorize("trainer"),
    updateWorkoutPlanController
);

router.delete(
    "/plans/:id",
    authorize("trainer"),
    deleteWorkoutPlanController
);

// =====================================
// TRAINER ASSIGNED MEMBERS
// TRAINER ONLY
// =====================================

router.get(
    "/my-members",
    authorize("trainer"),
    getMyAssignedMembersController
);

// =====================================
// WORKOUT ASSIGNMENT
// TRAINER ONLY
// =====================================

router.post(
    "/assign",
    authorize("trainer"),
    assignWorkoutController
);

// =====================================
// MEMBER WORKOUTS
// MEMBER + ACTIVE MEMBERSHIP REQUIRED
// =====================================

router.get(
    "/my-workouts",
    authorize("member"),
    requireActiveMembership,
    getMyWorkoutsController
);

router.post(
    "/logs",
    authorize("member"),
    requireActiveMembership,
    createWorkoutLogController
);

router.get(
    "/my-logs",
    authorize("member"),
    requireActiveMembership,
    getMyWorkoutLogsController
);

module.exports = router;
