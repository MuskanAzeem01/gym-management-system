
const mongoose = require("mongoose");

const equipmentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Equipment name is required"],
            trim: true
        },

        category: {
            type: String,
            required: [true, "Equipment category is required"],
            enum: [
                "Cardio",
                "Strength",
                "Free Weights",
                "Accessories",
                "Other"
            ]
        },

        brand: {
            type: String,
            trim: true,
            default: ""
        },

        model: {
            type: String,
            trim: true,
            default: ""
        },

        serialNumber: {
            type: String,
            trim: true,
            default: ""
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            default: 1
        },

        purchaseDate: {
            type: Date,
            default: null
        },

        purchaseCost: {
            type: Number,
            min: 0,
            default: 0
        },

        location: {
            type: String,
            required: [true, "Equipment location is required"],
            trim: true
        },

        condition: {
            type: String,
            enum: ["New", "Good", "Fair", "Poor"],
            default: "Good"
        },

        status: {
            type: String,
            enum: ["Available", "In Maintenance", "Out of Service"],
            default: "Available"
        },

        description: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

const Equipment = mongoose.model("Equipment", equipmentSchema);

module.exports = Equipment;
