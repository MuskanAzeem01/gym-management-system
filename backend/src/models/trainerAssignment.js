
const mongoose = require("mongoose");

const trainerAssignmentSchema = new mongoose.Schema(
    {
        // Trainer collection identify karega
        trainerModel: {
            type: String,
            enum: ["Trainer", "User"],
            default: "Trainer",
            required: true
        },

        // Trainer ID: Trainer ya User collection
        trainer: {
            type: mongoose.Schema.Types.ObjectId,
            refPath: "trainerModel",
            required: true
        },

        // Assigned member
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Assignment kis admin ne create ki
        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: function () {
                return this.trainerModel === "User";
            }
        },

        // Developer B ka existing field
        assignedDate: {
            type: Date,
            default: Date.now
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

// Duplicate active assignments prevent karna
trainerAssignmentSchema.index(
    {
        trainerModel: 1,
        trainer: 1,
        member: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            status: "Active"
        }
    }
);

// Query performance indexes
trainerAssignmentSchema.index({
    trainerModel: 1,
    trainer: 1,
    status: 1
});

trainerAssignmentSchema.index({
    member: 1,
    status: 1
});

const TrainerAssignment = mongoose.model(
    "TrainerAssignment",
    trainerAssignmentSchema
);

module.exports = TrainerAssignment;
