const mongoose = require("mongoose");

const workoutAssignmentSchema = new mongoose.Schema(
    {
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        workoutPlan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "WorkoutPlan",
            required: true
        },

        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        startDate: {
            type: Date,
            required: true,
            default: Date.now
        },

        endDate: {
            type: Date,
            default: null
        },

        status: {
            type: String,
            enum: ["active", "completed", "cancelled"],
            default: "active"
        },

        notes: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

workoutAssignmentSchema.index({ member: 1, status: 1 });
workoutAssignmentSchema.index({ workoutPlan: 1 });

const WorkoutAssignment = mongoose.model(
    "WorkoutAssignment",
    workoutAssignmentSchema
);

module.exports = WorkoutAssignment;