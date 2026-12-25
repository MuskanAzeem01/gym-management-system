const mongoose = require("mongoose");

const exerciseSchema = new mongoose.Schema(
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

        muscleGroup: {
            type: String,
            required: true,
            enum: [
                "Chest",
                "Back",
                "Shoulders",
                "Arms",
                "Legs",
                "Core",
                "Cardio",
                "Full Body"
            ]
        },

        equipment: {
            type: [String],
            default: []
        },

        difficulty: {
            type: String,
            required: true,
            enum: ["Beginner", "Intermediate", "Advanced"],
            default: "Beginner"
        },

        instructions: {
            type: [String],
            default: []
        },

        isActive: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

// Indexes for exercise searching and filtering
exerciseSchema.index({ muscleGroup: 1, isActive: 1 });
exerciseSchema.index({ difficulty: 1 });
exerciseSchema.index({ name: 1 });

const Exercise =
    mongoose.models.Exercise ||
    mongoose.model("Exercise", exerciseSchema);

module.exports = Exercise;
