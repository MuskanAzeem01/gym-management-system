const mongoose = require("mongoose");

const workoutPlanSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        exercises: [
            {
                exercise: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Exercise",
                    required: true
                },

                sets: {
                    type: Number,
                    required: true,
                    min: 1
                },

                reps: {
                    type: Number,
                    required: true,
                    min: 1
                },

                restSeconds: {
                    type: Number,
                    min: 0,
                    default: 60
                },

                notes: {
                    type: String,
                    trim: true,
                    default: ""
                }
            }
        ],

        durationWeeks: {
            type: Number,
            required: true,
            min: 1
        },

        difficulty: {
            type: String,
            enum: ["Beginner", "Intermediate", "Advanced"],
            default: "Beginner"
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

workoutPlanSchema.index({ name: 1 });
workoutPlanSchema.index({ isActive: 1 });

const WorkoutPlan = mongoose.model("WorkoutPlan", workoutPlanSchema);

module.exports = WorkoutPlan;