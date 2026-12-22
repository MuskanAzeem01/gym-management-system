const mongoose = require("mongoose");
const User = require("../models/user");
const Trainer = require("../models/trainer");
const assignmentService = require("../services/trainerAssignmentService");

// Assign a member to a trainer
const createAssignment = async (req, res) => {
    try {
        const { trainer, member } = req.body;

        // Check required IDs
        if (!trainer || !member) {
            return res.status(400).json({
                success: false,
                message: "Trainer ID and Member ID are required"
            });
        }

        // Validate MongoDB IDs
        if (
            !mongoose.isValidObjectId(trainer) ||
            !mongoose.isValidObjectId(member)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer or member ID"
            });
        }

        // Check whether trainer exists
        const trainerExists = await Trainer.findById(trainer);

        if (!trainerExists) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found"
            });
        }

        // Check whether user exists and has member role
        const memberExists = await User.findOne({
            _id: member,
            role: "member"
        });

        if (!memberExists) {
            return res.status(404).json({
                success: false,
                message: "Member not found"
            });
        }

        // Create assignment
        const assignment = await assignmentService.createAssignment({
            trainer,
            member
        });

        res.status(201).json({
            success: true,
            message: "Member assigned to trainer successfully",
            data: assignment
        });

    } catch (error) {
        // Prevent duplicate trainer-member assignments
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This member is already assigned to this trainer"
            });
        }

        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get all trainer-member assignments
const getAllAssignments = async (req, res) => {
    try {
        const assignments = await assignmentService.getAllAssignments();

        res.status(200).json({
            success: true,
            count: assignments.length,
            data: assignments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get assignments for a specific trainer
const getTrainerAssignments = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID"
            });
        }

        const trainer = await Trainer.findById(req.params.trainerId);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found"
            });
        }

        const assignments = await assignmentService.getTrainerAssignments(
            req.params.trainerId
        );

        res.status(200).json({
            success: true,
            count: assignments.length,
            data: assignments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update assignment status
const updateAssignment = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const { status } = req.body;

        // Only allow Active or Inactive status
        if (!["Active", "Inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Active or Inactive"
            });
        }

        const assignment = await assignmentService.updateAssignment(
            req.params.id,
            { status }
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Assignment updated successfully",
            data: assignment
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Delete assignment
const deleteAssignment = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignment ID"
            });
        }

        const assignment = await assignmentService.deleteAssignment(
            req.params.id
        );

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Assignment deleted successfully"
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createAssignment,
    getAllAssignments,
    getTrainerAssignments,
    updateAssignment,
    deleteAssignment
};