const Exercise = require("../models/exercise");
const WorkoutPlan = require("../models/workoutPlan");
const WorkoutAssignment = require("../models/workoutAssignment");
const WorkoutLog = require("../models/workoutLog");
const User = require("../models/user");
const TrainerAssignment = require("../models/trainerAssignment");
const {
    createBulkNotifications
} = require("./notificationService");

// =====================================
// TRAINER IDENTITY
// =====================================

// Trainer is an existing User account.
// No separate Trainer model is required.
const getTrainerRecord = async (trainerUserId) => {
    const trainer = await User.findOne({
        _id: trainerUserId,
        role: "trainer",
        isActive: true
    }).select("_id name email");

    if (!trainer) {
        throw new Error("Active trainer account not found.");
    }

    return trainer;
};

// =====================================
// EXERCISE MANAGEMENT - ADMIN
// =====================================

const createExercise = async (data, adminId) => {
    return Exercise.create({
        ...data,
        createdBy: adminId
    });
};

const getExercises = async (filters = {}) => {
    const query = { isActive: true };

    if (filters.muscleGroup) {
        query.muscleGroup = filters.muscleGroup;
    }

    if (filters.difficulty) {
        query.difficulty = filters.difficulty;
    }

    return Exercise.find(query)
        .populate("createdBy", "name")
        .sort({ createdAt: -1 })
        .lean();
};

const updateExercise = async (exerciseId, data) => {
    return Exercise.findOneAndUpdate(
        { _id: exerciseId, isActive: true },
        data,
        { new: true, runValidators: true }
    );
};

const deleteExercise = async (exerciseId) => {
    return Exercise.findOneAndUpdate(
        { _id: exerciseId, isActive: true },
        { isActive: false },
        { new: true }
    );
};

// =====================================
// WORKOUT PLAN MANAGEMENT - TRAINER
// =====================================

const validatePlanExercises = async (exercises) => {
    const exerciseIds = exercises.map(item => item.exercise);

    const uniqueIds = [
        ...new Set(exerciseIds.map(id => id.toString()))
    ];

    const activeExercises = await Exercise.find({
        _id: { $in: uniqueIds },
        isActive: true
    }).select("_id");

    if (activeExercises.length !== uniqueIds.length) {
        throw new Error(
            "One or more exercises are invalid or inactive."
        );
    }
};

const createWorkoutPlan = async (data, trainerId) => {
    await getTrainerRecord(trainerId);
    await validatePlanExercises(data.exercises);

    return WorkoutPlan.create({
        ...data,
        createdBy: trainerId
    });
};

const getWorkoutPlans = async (trainerId) => {
    await getTrainerRecord(trainerId);

    return WorkoutPlan.find({
        createdBy: trainerId,
        isActive: true
    })
        .populate("exercises.exercise")
        .populate("createdBy", "name")
        .sort({ createdAt: -1 })
        .lean();
};

const updateWorkoutPlan = async (planId, trainerId, data) => {
    const trainer = await getTrainerRecord(trainerId);

    if (data.exercises) {
        await validatePlanExercises(data.exercises);
    }

    const updatedPlan = await WorkoutPlan.findOneAndUpdate(
        {
            _id: planId,
            createdBy: trainerId,
            isActive: true
        },
        data,
        {
            new: true,
            runValidators: true
        }
    ).populate("exercises.exercise");

    if (!updatedPlan) {
        return null;
    }

    try {
        const assignments = await WorkoutAssignment.find({
            workoutPlan: updatedPlan._id,
            status: "active"
        }).select("member _id");

        if (assignments.length > 0) {
            await createBulkNotifications(
                assignments.map(assignment => ({
                    recipient: assignment.member,
                    type: "workout_assigned",
                    title: "Workout Plan Updated",
                    message: `${trainer.name} updated your workout plan: ${updatedPlan.name}.`,
                    relatedId: assignment._id
                }))
            );
        }
    } catch (notificationError) {
        console.error(
            "Workout plan update notification error:",
            notificationError
        );
    }

    return updatedPlan;
};
const deleteWorkoutPlan = async (planId, trainerId) => {
    await getTrainerRecord(trainerId);

    return WorkoutPlan.findOneAndUpdate(
        {
            _id: planId,
            createdBy: trainerId,
            isActive: true
        },
        { isActive: false },
        { new: true }
    );
};

// =====================================
// TRAINER'S ADMIN-ASSIGNED MEMBERS
// =====================================

const getTrainerAssignedMembers = async (trainerUserId) => {
    const trainer = await getTrainerRecord(trainerUserId);

    const assignments = await TrainerAssignment.find({
        trainer: trainer._id,
        status: "Active"
    })
        .populate({
            path: "member",
            select: "name email phone role isActive"
        })
        .sort({ createdAt: -1 })
        .lean();

    return assignments
        .filter(
            assignment =>
                assignment.member &&
                assignment.member.role === "member" &&
                assignment.member.isActive === true
        )
        .map(assignment => assignment.member);
};

// =====================================
// ASSIGN WORKOUT - SINGLE / BULK
// =====================================

const assignWorkout = async (data, trainerUserId) => {
    const trainer = await getTrainerRecord(trainerUserId);

    const isBulk = Array.isArray(data.members);

    const memberIds = isBulk
        ? [...new Set(data.members.map(id => id.toString()))]
        : data.member
            ? [data.member.toString()]
            : [];

    if (memberIds.length === 0) {
        throw new Error("Please select at least one member.");
    }

    const plan = await WorkoutPlan.findOne({
        _id: data.workoutPlan,
        createdBy: trainerUserId,
        isActive: true
    });

    if (!plan) {
        throw new Error("Active workout plan not found.");
    }

    const activeMembers = await User.find({
        _id: { $in: memberIds },
        role: "member",
        isActive: true
    }).select("_id");

    if (activeMembers.length !== memberIds.length) {
        throw new Error(
            "One or more selected members are invalid or inactive."
        );
    }

    // Verify Admin assigned these members to this trainer.
    const trainerMemberAssignments = await TrainerAssignment.find({
        trainer: trainer._id,
        member: { $in: memberIds },
        status: "Active"
    }).select("member");

    const assignedMemberIds = new Set(
        trainerMemberAssignments.map(
            item => item.member.toString()
        )
    );

    const unauthorizedMembers = memberIds.filter(
        id => !assignedMemberIds.has(id)
    );

    if (unauthorizedMembers.length > 0) {
        throw new Error(
            "You can only assign workouts to members assigned to you by Admin."
        );
    }

    // Prevent another active workout assignment.
    const existingAssignments = await WorkoutAssignment.find({
        member: { $in: memberIds },
        status: "active"
    }).select("member");

    const alreadyAssignedIds = new Set(
        existingAssignments.map(
            item => item.member.toString()
        )
    );

    const alreadyAssigned = memberIds.filter(
        id => alreadyAssignedIds.has(id)
    );

    if (alreadyAssigned.length > 0) {
        throw new Error(
            "One or more selected members already have an active workout plan."
        );
    }

    const assignmentData = memberIds.map(memberId => ({
        member: memberId,
        workoutPlan: data.workoutPlan,
        assignedBy: trainerUserId,
        startDate: data.startDate || new Date(),
        ...(data.endDate ? { endDate: data.endDate } : {}),
        notes: data.notes || ""
    }));

    const createdAssignments = await WorkoutAssignment.insertMany(
        assignmentData,
        { ordered: true }
    );
    // Create notification for each successfully assigned member.
    try {
        await createBulkNotifications(
            createdAssignments.map(assignment => ({
                recipient: assignment.member,
                type: "workout_assigned",
                title: "New Workout Assigned 💪",
                message: `${trainer.name} assigned you a new workout plan: ${plan.name}.`,
                relatedId: assignment._id
            }))
        );
    } catch (notificationError) {
        // Notification failure must not undo a successful assignment.
        console.error(
            "Workout assignment notification error:",
            notificationError
        );
    }

    return isBulk
        ? createdAssignments
        : createdAssignments[0];
};

// =====================================
// MEMBER WORKOUT VIEW
// =====================================

const getMemberWorkouts = async (memberId) => {
    return WorkoutAssignment.find({
        member: memberId
    })
        .populate({
            path: "workoutPlan",
            populate: {
                path: "exercises.exercise"
            }
        })
        .populate("assignedBy", "name")
        .sort({ createdAt: -1 })
        .lean();
};

// =====================================
// WORKOUT LOGS
// =====================================

const createWorkoutLog = async (data, memberId) => {
    const assignment = await WorkoutAssignment.findOne({
        _id: data.assignment,
        member: memberId,
        status: "active"
    });

    if (!assignment) {
        throw new Error("Active workout assignment not found.");
    }

    const plan = await WorkoutPlan.findOne({
        _id: assignment.workoutPlan,
        isActive: true
    });

    if (
        !plan ||
        !plan.exercises.some(
            item => item.exercise.toString() === data.exercise
        )
    ) {
        throw new Error(
            "Exercise does not belong to assigned workout plan."
        );
    }

    return WorkoutLog.create({
        ...data,
        member: memberId
    });
};

const getMemberWorkoutLogs = async (memberId) => {
    return WorkoutLog.find({ member: memberId })
        .populate("exercise", "name muscleGroup")
        .populate("assignment", "workoutPlan")
        .sort({ workoutDate: -1 })
        .lean();
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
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
};