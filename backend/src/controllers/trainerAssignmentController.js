const mongoose = require("mongoose");

const User = require("../models/user");
const TrainerAssignment = require("../models/trainerAssignment");

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// ================================
// GET ALL ACTIVE TRAINERS
// ================================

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
            message: "Unable to fetch trainers."
        });
    }
};

// ================================
// GET TRAINER'S ASSIGNED MEMBERS
// ================================

const getTrainerMembers = async (req, res) => {
    try {
        const { trainerId } = req.params;

        if (!isValidObjectId(trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID."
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
                message: "Active trainer not found."
            });
        }

        const assignments = await TrainerAssignment.find({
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
            message: "Unable to fetch trainer members."
        });
    }
};

// ================================
// ASSIGN MEMBER TO TRAINER
// ================================

const assignMemberToTrainer = async (req, res) => {
    try {
        const { trainerId } = req.params;
        const { memberId } = req.body;

        if (
            !isValidObjectId(trainerId) ||
            !isValidObjectId(memberId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid trainer ID and member ID are required."
            });
        }

        if (trainerId === memberId) {
            return res.status(400).json({
                success: false,
                message: "A trainer cannot be assigned as their own member."
            });
        }

        const trainer = await User.findOne({
            _id: trainerId,
            role: "trainer",
            isActive: true
        }).select("_id name");

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Active trainer not found."
            });
        }

        const member = await User.findOne({
            _id: memberId,
            role: "member",
            isActive: true
        }).select("_id name");

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Active member not found."
            });
        }

        const existingAssignment = await TrainerAssignment.findOne({
            trainer: trainerId,
            member: memberId,
            status: "Active"
        });

        if (existingAssignment) {
            return res.status(409).json({
                success: false,
                message: "This member is already assigned to this trainer."
            });
        }

        const assignment = await TrainerAssignment.create({
            trainer: trainerId,
            member: memberId,
            assignedBy: req.user._id || req.user.id,
            status: "Active"
        });

        return res.status(201).json({
            success: true,
            message: "Member assigned to trainer successfully.",
            assignment
        });
    } catch (error) {
        console.error("Assign member to trainer error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This member is already assigned to this trainer."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to assign member to trainer."
        });
    }
};

// ================================
// UNASSIGN MEMBER FROM TRAINER
// ================================

const unassignMemberFromTrainer = async (req, res) => {
    try {
        const { trainerId, memberId } = req.params;

        if (
            !isValidObjectId(trainerId) ||
            !isValidObjectId(memberId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID or member ID."
            });
        }

        const assignment = await TrainerAssignment.findOneAndUpdate(
            {
                trainer: trainerId,
                member: memberId,
                status: "Active"
            },
            {
                $set: {
                    status: "Inactive"
                }
            },
            {
                new: true
            }
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Active trainer assignment not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Member unassigned from trainer successfully.",
            assignment
        });
    } catch (error) {
        console.error("Unassign member error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to unassign member from trainer."
        });
    }
};

module.exports = {
    getAllTrainers,
    getTrainerMembers,
    assignMemberToTrainer,
    unassignMemberFromTrainer
};