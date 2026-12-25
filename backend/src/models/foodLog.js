
const mongoose = require("mongoose");

// Food consumed by a member
const consumedFoodSchema = new mongoose.Schema(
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
        },
        protein: {
            type: Number,
            min: 0,
            default: 0
        },
        carbs: {
            type: Number,
            min: 0,
            default: 0
        },
        fats: {
            type: Number,
            min: 0,
            default: 0
        }
    },
    { _id: true }
);

// Daily food log schema
const foodLogSchema = new mongoose.Schema(
    {
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        nutritionPlan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "NutritionPlan",
            default: null
        },

        logDate: {
            type: Date,
            required: true
        },

        meals: {
            type: [consumedFoodSchema],
            default: []
        },

        notes: {
            type: String,
            trim: true,
            default: ""
        }
    },
    { timestamps: true }
);

// One daily log per member per calendar date
foodLogSchema.index(
    { member: 1, logDate: 1 },
    { unique: true }
);

const FoodLog = mongoose.model("FoodLog", foodLogSchema);

module.exports = FoodLog;
