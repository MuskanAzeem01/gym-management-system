
const mongoose = require("mongoose");

const User = require("../models/user");
const Trainer = require("../models/trainer");
const TrainerAssignment = require("../models/trainerAssignment");
const assignmentService = require("../services/trainerAssignmentService");

const isValidObjectId = (id) => mongoose.isValidObjectId(id);

// ==========================================
// DEVELOPER B: CREATE ASSIGNMENT (Trainer model)
// ==========================================

const createAssignment = async (req, res) => {
    try {
        const { trainer, member } = req.body;

        if (!trainer || !member) {
            return res.status(400).json({
                success: false,
                message: "Trainer ID and Member ID are required"
            });
        }

        if (!isValidObjectId(trainer) || !isValidObjectId(member)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer or member ID"
            });
        }

        const trainerExists = await Trainer.findById(trainer);

        if (!trainerExists || trainerExists.status !== "Active") {
            return res.status(404).json({
                success: false,
                message: "Active trainer not found"
            });
        }

        const memberExists = await User.findOne({
            _id: member,
            role: "member",
            isActive: true
        });

        if (!memberExists) {
            return res.status(404).json({
                success: false,
                message: "Active member not found"
            });
        }

        const assignment = await assignmentService.createAssignment({
            trainerModel: "Trainer",
            trainer,
            member,
            status: "Active"
        });

        return res.status(201).json({
            success: true,
            message: "Member assigned to trainer successfully",
            data: assignment
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This member is already assigned to this trainer"
            });
        }

        console.error("Create assignment error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create assignment"
        });
    }
};

// ==========================================
// DEVELOPER B: GET ALL ASSIGNMENTS
// ==========================================

const getAllAssignments = async (req, res) => {
    try {
        const assignments = await TrainerAssignment.find()
            .populate("trainer", "fullName name email specialization phone role")
            .populate("member", "name email phone role isActive")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: assignments.length,
            data: assignments
        });
    } catch (error) {
        console.error("Get assignments error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch assignments"
        });
    }
};

// ==========================================
// DEVELOPER B: GET SEPARATE TRAINER ASSIGNMENTS
// ==========================================

const getTrainerAssignments = async (req, res) => {
    try {
        const { trainerId } = req.params;

        if (!isValidObjectId(trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID"
            });
        }

        const trainer = await Trainer.findById(trainerId);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found"
            });
        }

        const assignments = await TrainerAssignment.find({
            trainerModel: "Trainer",
            trainer: trainerId
        })
            .populate("trainer", "fullName email specialization")
            .populate("member", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: assignments.length,
            data: assignments
        });
    } catch (error) {
        console.error("Get trainer assignments error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch trainer assignments"
        });
    }
};

// ==========================================
// DEVELOPER B: UPDATE ASSIGNMENT STATUS
// ==========================================

const updateAssignment = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        if (!["Active", "Inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Active or Inactive"
            });
        }

        const assignment = await assignmentService.updateAssignment(
            id,
            { status }
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Assignment updated successfully",
            data: assignment
        });
    } catch (error) {
        console.error("Update assignment error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update assignment"
        });
    }
};

// ==========================================
// DEVELOPER B: DELETE ASSIGNMENT
// ==========================================

const deleteAssignment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const assignment = await assignmentService.deleteAssignment(id);

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Assignment deleted successfully"
        });
    } catch (error) {
        console.error("Delete assignment error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete assignment"
        });
    }
};

// ==========================================
// DEVELOPER A: GET ALL USER-BASED TRAINERS
// ==========================================

const getAllTrainers = async (req, res) => {
    try {
        const trainers = await User.find({
            role: "trainer",
            isActive: true
        })
            .select("_id name email phone role")
            .sort({ name: 1 })
            .lean();

        return res.status(200).json({
            success: true,
            trainers
        });
    } catch (error) {
        console.error("Get trainers error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch trainers"
        });
    }
};

// ==========================================
// DEVELOPER A: GET TRAINER'S ASSIGNED MEMBERS
// ==========================================

const getTrainerMembers = async (req, res) => {
    try {
        const { trainerId } = req.params;

        if (!isValidObjectId(trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID"
            });
        }

        const trainer = await User.findOne({
            _id: trainerId,
            role: "trainer",
            isActive: true
        }).select("_id");

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Active trainer not found"
            });
        }

        const assignments = await TrainerAssignment.find({
            trainerModel: "User",
            trainer: trainerId,
            status: "Active"
        })
            .populate("member", "name email phone role isActive")
            .sort({ createdAt: -1 })
            .lean();

        const members = assignments
            .filter(
                (assignment) =>
                    assignment.member &&
                    assignment.member.isActive &&
                    assignment.member.role === "member"
            )
            .map((assignment) => ({
                ...assignment.member,
                assignmentId: assignment._id,
                assignedAt: assignment.createdAt
            }));

        return res.status(200).json({
            success: true,
            trainerId,
            members
        });
    } catch (error) {
        console.error("Get trainer members error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch trainer members"
        });
    }
};

// ==========================================
// DEVELOPER A: ASSIGN MEMBER TO USER TRAINER
// ==========================================

const assignMemberToTrainer = async (req, res) => {
    try {
        const { trainerId } = req.params;
        const { memberId } = req.body;

        if (!isValidObjectId(trainerId) || !isValidObjectId(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Valid trainer ID and member ID are required"
            });
        }

        if (trainerId === memberId) {
            return res.status(400).json({
                success: false,
                message: "A trainer cannot be assigned as their own member"
            });
        }

        const trainer = await User.findOne({
            _id: trainerId,
            role: "trainer",
            isActive: true
        }).select("_id");

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Active trainer not found"
            });
        }

        const member = await User.findOne({
            _id: memberId,
            role: "member",
            isActive: true
        }).select("_id");

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Active member not found"
            });
        }

        const assignment = await TrainerAssignment.create({
            trainerModel: "User",
            trainer: trainerId,
            member: memberId,
            assignedBy: req.user._id || req.user.id,
            status: "Active"
        });

        return res.status(201).json({
            success: true,
            message: "Member assigned to trainer successfully",
            assignment
        });
    } catch (error) {
        console.error("Assign member error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This member is already assigned to this trainer"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to assign member to trainer"
        });
    }
};

// ==========================================
// DEVELOPER A: UNASSIGN MEMBER FROM USER TRAINER
// ==========================================

const unassignMemberFromTrainer = async (req, res) => {
    try {
        const { trainerId, memberId } = req.params;

        if (!isValidObjectId(trainerId) || !isValidObjectId(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID or member ID"
            });
        }

        const assignment = await TrainerAssignment.findOneAndUpdate(
            {
                trainerModel: "User",
                trainer: trainerId,
                member: memberId,
                status: "Active"
            },
            {
                $set: { status: "Inactive" }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Active trainer assignment not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Member unassigned from trainer successfully",
            assignment
        });
    } catch (error) {
        console.error("Unassign member error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to unassign member"
        });
    }
};

module.exports = {
    createAssignment,
    getAllAssignments,
    getTrainerAssignments,
    updateAssignment,
    deleteAssignment,
    getAllTrainers,
    getTrainerMembers,
    assignMemberToTrainer,
    unassignMemberFromTrainer
};
