const mongoose = require("mongoose");

// Trainer aur Member ke darmiyan assignment ka schema
const trainerAssignmentSchema = new mongoose.Schema(
    {
        // Assigned trainer ki MongoDB ID
        trainer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Trainer",
            required: true
        },

        // Assigned member ki User model ID
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Assignment create hone ki date
        assignedDate: {
            type: Date,
            default: Date.now
        },

        // Assignment ki current status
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

// Ek member ko same trainer ke saath duplicate active assignment se bachana
trainerAssignmentSchema.index(
    { trainer: 1, member: 1 },
    { unique: true }
);

const TrainerAssignment = mongoose.model(
    "TrainerAssignment",
    trainerAssignmentSchema
);

module.exports = TrainerAssignment;