
const mongoose = require("mongoose");

const {
    createExercise,
    getExercises,
    updateExercise,
    deleteExercise,
    createWorkoutPlan,
    getWorkoutPlans,
    updateWorkoutPlan,
    deleteWorkoutPlan,
    getTrainerAssignedMembers,
    assignWorkout,
    getMemberWorkouts,
    createWorkoutLog,
    getMemberWorkoutLogs
} = require("../services/workoutService");

// =====================================
// HELPERS
// =====================================

const isValidId = (id) => mongoose.isValidObjectId(id);

const handleError = (res, error, message) => {
    console.error(message, error);

    const badRequestMessages = [
        "One or more exercises are invalid or inactive.",
        "Please select at least one member.",
        "One or more selected members are invalid or inactive.",
        "You can only assign workouts to members assigned to you by Admin.",
        "One or more selected members already have an active workout plan.",
        "Your active Trainer Management record was not found. Please contact Admin."
    ];

    if (
        error.name === "ValidationError" ||
        error.name === "CastError" ||
        badRequestMessages.includes(error.message)
    ) {
        return res.status(400).json({
            success: false,
            message:
                error.message === "One or more exercises are invalid or inactive."
                    ? error.message
                    : error.message
        });
    }

    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "A record with this information already exists."
        });
    }

    if (
        error.message === "Active member not found." ||
        error.message === "Active workout plan not found." ||
        error.message === "Active trainer account not found."
    ) {
        return res.status(404).json({
            success: false,
            message: error.message
        });
    }

    if (
        error.message === "Member already has an active workout plan."
    ) {
        return res.status(409).json({
            success: false,
            message: error.message
        });
    }

    if (
        error.message === "Active workout assignment not found." ||
        error.message === "Exercise does not belong to assigned workout plan."
    ) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    return res.status(500).json({
        success: false,
        message: "Something went wrong. Please try again."
    });
};

// =====================================
// EXERCISE MANAGEMENT
// ADMIN ONLY
// =====================================

const createExerciseController = async (req, res) => {
    try {
        const {
            name,
            description,
            muscleGroup,
            equipment,
            difficulty,
            instructions
        } = req.body;

        if (!name || !muscleGroup) {
            return res.status(400).json({
                success: false,
                message: "Exercise name and muscle group are required."
            });
        }

        const exercise = await createExercise(
            {
                name,
                description,
                muscleGroup,
                equipment,
                difficulty,
                instructions
            },
            req.user._id
        );

        return res.status(201).json({
            success: true,
            message: "Exercise created successfully.",
            exercise
        });
    } catch (error) {
        return handleError(res, error, "Create exercise error:");
    }
};

const getExercisesController = async (req, res) => {
    try {
        const { muscleGroup, difficulty } = req.query;

        const validMuscleGroups = [
            "Chest",
            "Back",
            "Shoulders",
            "Arms",
            "Legs",
            "Core",
            "Cardio",
            "Full Body"
        ];

        const validDifficulties = [
            "Beginner",
            "Intermediate",
            "Advanced"
        ];

        if (
            muscleGroup &&
            !validMuscleGroups.includes(muscleGroup)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid muscle group."
            });
        }

        if (
            difficulty &&
            !validDifficulties.includes(difficulty)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid difficulty."
            });
        }

        const exercises = await getExercises({
            muscleGroup,
            difficulty
        });

        return res.status(200).json({
            success: true,
            count: exercises.length,
            exercises
        });
    } catch (error) {
        return handleError(res, error, "Get exercises error:");
    }
};

const updateExerciseController = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid exercise ID."
            });
        }

        const allowedFields = [
            "name",
            "description",
            "muscleGroup",
            "equipment",
            "difficulty",
            "instructions"
        ];

        const data = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                data[field] = req.body[field];
            }
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one valid field is required."
            });
        }

        const exercise = await updateExercise(id, data);

        if (!exercise) {
            return res.status(404).json({
                success: false,
                message: "Exercise not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exercise updated successfully.",
            exercise
        });
    } catch (error) {
        return handleError(res, error, "Update exercise error:");
    }
};

const deleteExerciseController = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid exercise ID."
            });
        }

        const exercise = await deleteExercise(id);

        if (!exercise) {
            return res.status(404).json({
                success: false,
                message: "Exercise not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exercise deactivated successfully."
        });
    } catch (error) {
        return handleError(res, error, "Delete exercise error:");
    }
};

// =====================================
// WORKOUT PLAN MANAGEMENT
// TRAINER ONLY
// =====================================

const createWorkoutPlanController = async (req, res) => {
    try {
        const {
            name,
            description,
            exercises,
            durationWeeks,
            difficulty
        } = req.body;

        if (
            !name ||
            !Array.isArray(exercises) ||
            exercises.length === 0 ||
            !Number.isInteger(durationWeeks) ||
            durationWeeks < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, exercises and a valid duration are required."
            });
        }

        for (const item of exercises) {
            if (
                !item ||
                !isValidId(item.exercise) ||
                !Number.isInteger(item.sets) ||
                item.sets < 1 ||
                !Number.isInteger(item.reps) ||
                item.reps < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Each exercise needs a valid ID, sets and reps."
                });
            }
        }

        const plan = await createWorkoutPlan(
            {
                name,
                description,
                exercises,
                durationWeeks,
                difficulty
            },
            req.user._id
        );

        return res.status(201).json({
            success: true,
            message: "Workout plan created successfully.",
            plan
        });
    } catch (error) {
        return handleError(res, error, "Create workout plan error:");
    }
};

const getWorkoutPlansController = async (req, res) => {
    try {
        const plans = await getWorkoutPlans(req.user._id);

        return res.status(200).json({
            success: true,
            count: plans.length,
            plans
        });
    } catch (error) {
        return handleError(res, error, "Get workout plans error:");
    }
};

const updateWorkoutPlanController = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout plan ID."
            });
        }

        const allowedFields = [
            "name",
            "description",
            "exercises",
            "durationWeeks",
            "difficulty"
        ];

        const data = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                data[field] = req.body[field];
            }
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one valid field is required."
            });
        }

        if (data.exercises !== undefined) {
            if (
                !Array.isArray(data.exercises) ||
                data.exercises.length === 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "At least one exercise is required."
                });
            }

            for (const item of data.exercises) {
                if (
                    !item ||
                    !isValidId(item.exercise) ||
                    !Number.isInteger(item.sets) ||
                    item.sets < 1 ||
                    !Number.isInteger(item.reps) ||
                    item.reps < 1
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid exercise, sets or reps."
                    });
                }
            }
        }

        const plan = await updateWorkoutPlan(
            id,
            req.user._id,
            data
        );

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Workout plan not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Workout plan updated successfully.",
            plan
        });
    } catch (error) {
        return handleError(res, error, "Update workout plan error:");
    }
};

const deleteWorkoutPlanController = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workout plan ID."
            });
        }

        const plan = await deleteWorkoutPlan(id, req.user._id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Workout plan not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Workout plan deactivated successfully."
        });
    } catch (error) {
        return handleError(res, error, "Delete workout plan error:");
    }
};

// =====================================
// TRAINER'S ASSIGNED MEMBERS
// TRAINER ONLY
// =====================================

const getMyAssignedMembersController = async (req, res) => {
    try {
        const members = await getTrainerAssignedMembers(req.user._id);

        return res.status(200).json({
            success: true,
            count: members.length,
            members
        });
    } catch (error) {
        return handleError(
            res,
            error,
            "Get trainer assigned members error:"
        );
    }
};

// =====================================
// WORKOUT ASSIGNMENT
// TRAINER ONLY
// =====================================

const assignWorkoutController = async (req, res) => {
    try {
        const {
            member,
            members,
            workoutPlan,
            startDate,
            endDate,
            notes
        } = req.body;

        const isBulk = Array.isArray(members);

        if (isBulk) {
            if (
                members.length === 0 ||
                members.some(id => !isValidId(id))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide valid member IDs."
                });
            }
        } else if (!isValidId(member)) {
            return res.status(400).json({
                success: false,
                message: "A valid member ID is required."
            });
        }

        if (!isValidId(workoutPlan)) {
            return res.status(400).json({
                success: false,
                message: "A valid workout plan ID is required."
            });
        }

        if (startDate && Number.isNaN(Date.parse(startDate))) {
            return res.status(400).json({
                success: false,
                message: "Invalid start date."
            });
        }

        if (endDate && Number.isNaN(Date.parse(endDate))) {
            return res.status(400).json({
                success: false,
                message: "Invalid end date."
            });
        }

        if (
            startDate &&
            endDate &&
            new Date(endDate) < new Date(startDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "End date cannot be earlier than start date."
            });
        }

        const assignment = await assignWorkout(
            {
                ...(isBulk ? { members } : { member }),
                workoutPlan,
                startDate,
                endDate,
                notes
            },
            req.user._id
        );

        return res.status(201).json({
            success: true,
            message: isBulk
                ? "Workouts assigned successfully."
                : "Workout assigned successfully.",
            count: isBulk ? assignment.length : 1,
            assignment
        });
    } catch (error) {
        return handleError(res, error, "Assign workout error:");
    }
};

// =====================================
// MEMBER WORKOUT VIEW
// MEMBER ONLY
// =====================================

const getMyWorkoutsController = async (req, res) => {
    try {
        const workouts = await getMemberWorkouts(req.user._id);

        return res.status(200).json({
            success: true,
            count: workouts.length,
            workouts
        });
    } catch (error) {
        return handleError(res, error, "Get member workouts error:");
    }
};

// =====================================
// WORKOUT LOGS
// MEMBER ONLY
// =====================================

const createWorkoutLogController = async (req, res) => {
    try {
        const {
            assignment,
            exercise,
            setsCompleted,
            repsCompleted,
            weightUsed,
            durationMinutes,
            notes
        } = req.body;

        if (
            !isValidId(assignment) ||
            !isValidId(exercise) ||
            !Number.isInteger(setsCompleted) ||
            setsCompleted < 0 ||
            !Number.isInteger(repsCompleted) ||
            repsCompleted < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid assignment, exercise, sets and reps are required."
            });
        }

        const log = await createWorkoutLog(
            {
                assignment,
                exercise,
                setsCompleted,
                repsCompleted,
                weightUsed,
                durationMinutes,
                notes
            },
            req.user._id
        );

        return res.status(201).json({
            success: true,
            message: "Workout log saved successfully.",
            log
        });
    } catch (error) {
        return handleError(res, error, "Create workout log error:");
    }
};

const getMyWorkoutLogsController = async (req, res) => {
    try {
        const logs = await getMemberWorkoutLogs(req.user._id);

        return res.status(200).json({
            success: true,
            count: logs.length,
            logs
        });
    } catch (error) {
        return handleError(res, error, "Get workout logs error:");
    }
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
    createExerciseController,
    getExercisesController,
    updateExerciseController,
    deleteExerciseController,

    createWorkoutPlanController,
    getWorkoutPlansController,
    updateWorkoutPlanController,
    deleteWorkoutPlanController,

    getMyAssignedMembersController,
    assignWorkoutController,

    getMyWorkoutsController,
    createWorkoutLogController,
    getMyWorkoutLogsController
};
