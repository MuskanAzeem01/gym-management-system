
const mongoose = require("mongoose");

// Individual food item inside a meal
const foodItemSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        quantity: {
            type: String,
            required: true,
            trim: true
        },
        calories: {
            type: Number,
            min: 0,
            default: 0
        }
    },
    { _id: true }
);

// Meal structure
const mealSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["Breakfast", "Lunch", "Dinner", "Snacks"],
            required: true
        },
        time: {
            type: String,
            trim: true,
            default: ""
        },
        foods: {
            type: [foodItemSchema],
            default: []
        }
    },
    { _id: true }
);

// Main nutrition plan schema
const nutritionPlanSchema = new mongoose.Schema(
    {
        trainer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Trainer",
            required: true
        },

        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        dailyTargets: {
            calories: {
                type: Number,
                min: 0,
                required: true
            },
            protein: {
                type: Number,
                min: 0,
                required: true
            },
            carbs: {
                type: Number,
                min: 0,
                required: true
            },
            fats: {
                type: Number,
                min: 0,
                required: true
            }
        },

        meals: {
            type: [mealSchema],
            default: []
        },

        instructions: {
            type: String,
            trim: true,
            default: ""
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: ["Active", "Completed", "Cancelled"],
            default: "Active"
        }
    },
    { timestamps: true }
);

// Query optimization
nutritionPlanSchema.index({ trainer: 1, member: 1 });
nutritionPlanSchema.index({ member: 1, status: 1 });

const NutritionPlan = mongoose.model(
    "NutritionPlan",
    nutritionPlanSchema
);

module.exports = NutritionPlan;
