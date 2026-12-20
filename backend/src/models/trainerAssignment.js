
const mongoose = require("mongoose");

const trainerAssignmentSchema = new mongoose.Schema(
    {
        trainer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate active assignments.
trainerAssignmentSchema.index(
    { trainer: 1, member: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: "Active"
        }
    }
);

trainerAssignmentSchema.index({ trainer: 1, status: 1 });
trainerAssignmentSchema.index({ member: 1, status: 1 });

const TrainerAssignment = mongoose.model(
    "TrainerAssignment",
    trainerAssignmentSchema
);

module.exports = TrainerAssignment;
