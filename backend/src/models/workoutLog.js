const mongoose = require("mongoose");

const workoutLogSchema = new mongoose.Schema(
    {
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        assignment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "WorkoutAssignment",
            required: true
        },

        exercise: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Exercise",
            required: true
        },

        setsCompleted: {
            type: Number,
            required: true,
            min: 0
        },

        repsCompleted: {
            type: Number,
            required: true,
            min: 0
        },

        weightUsed: {
            type: Number,
            min: 0,
            default: 0
        },

        durationMinutes: {
            type: Number,
            min: 0,
            default: 0
        },

        notes: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        workoutDate: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

workoutLogSchema.index({ member: 1, workoutDate: -1 });
workoutLogSchema.index({ assignment: 1 });

const WorkoutLog = mongoose.model("WorkoutLog", workoutLogSchema);

module.exports = WorkoutLog;