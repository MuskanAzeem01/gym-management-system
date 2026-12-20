
const mongoose = require("mongoose");

const gymClassSchema = new mongoose.Schema(
    {
        // Class ka naam
        name: {
            type: String,
            required: [true, "Class name is required"],
            trim: true
        },

        // Class ki description
        description: {
            type: String,
            trim: true,
            default: ""
        },

        // Class conduct karne wala trainer
        trainer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Trainer",
            required: true
        },

        // Class ki category
        category: {
            type: String,
            required: [true, "Class category is required"],
            trim: true
        },
        // Number of members currently booked in this class
bookedCount: {
    type: Number,
    default: 0,
    min: 0
},

        // Class kis date ko hogi
        date: {
            type: Date,
            required: [true, "Class date is required"]
        },

        // Class ka starting time (24-hour format)
        startTime: {
            type: String,
            required: [true, "Start time is required"],
            match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid start time"]
        },

        // Class ki duration minutes mein
        duration: {
            type: Number,
            required: true,
            min: 15
        },

        // Maximum members jo class book kar sakte hain
        capacity: {
            type: Number,
            required: true,
            min: 1
        },

        // Class ki current status
        status: {
            type: String,
            enum: ["Scheduled", "Cancelled", "Completed"],
            default: "Scheduled"
        }
    },
    {
        timestamps: true
    }
);

// Trainer ke schedule ko efficiently search karne ke liye
gymClassSchema.index({ trainer: 1, date: 1, startTime: 1 });

// Date ke according classes retrieve karne ke liye
gymClassSchema.index({ date: 1, status: 1 });

const GymClass = mongoose.model("GymClass", gymClassSchema);

module.exports = GymClass;
