
const mongoose = require("mongoose");

const trainerSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: [true, "Trainer name is required"],
            trim: true
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true
        },

        specialization: {
            type: String,
            required: [true, "Specialization is required"],
            trim: true
        },

        experience: {
            type: Number,
            required: true,
            min: 0
        },

        salary: {
            type: Number,
            required: true,
            min: 0
        },

        joiningDate: {
            type: Date,
            default: Date.now
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        },
                // Trainer ke available working days
        availableDays: {
            type: [String],
            enum: [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday"
            ],
            default: []
        },

        // Trainer ke daily working hours
        workingHours: {
            startTime: {
                type: String,
                default: "09:00"
            },
            endTime: {
                type: String,
                default: "17:00"
            }
        },

        // Trainer ki current availability
        availabilityStatus: {
            type: String,
            enum: ["Available", "Unavailable"],
            default: "Available"
        }
    },
    {
        timestamps: true
    }
);

const Trainer = mongoose.model("Trainer", trainerSchema);

module.exports = Trainer;
