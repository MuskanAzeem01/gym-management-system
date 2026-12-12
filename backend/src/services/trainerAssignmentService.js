const TrainerAssignment = require("../models/trainerAssignment");

// Assign a member to a trainer
const createAssignment = async (data) => {
    return await TrainerAssignment.create(data);
};

// Get all assignments with trainer and member details
const getAllAssignments = async () => {
    return await TrainerAssignment.find()
        .populate("trainer", "fullName email specialization")
        .populate("member", "name email phone")
        .sort({ createdAt: -1 });
};

// Get assignments of a specific trainer
const getTrainerAssignments = async (trainerId) => {
    return await TrainerAssignment.find({ trainer: trainerId })
        .populate("trainer", "fullName email specialization")
        .populate("member", "name email phone");
};

// Update assignment status
const updateAssignment = async (id, data) => {
    return await TrainerAssignment.findByIdAndUpdate(
        id,
        data,
        { new: true, runValidators: true }
    );
};

// Delete an assignment
const deleteAssignment = async (id) => {
    return await TrainerAssignment.findByIdAndDelete(id);
};

module.exports = {
    createAssignment,
    getAllAssignments,
    getTrainerAssignments,
    updateAssignment,
    deleteAssignment
};