
const mongoose = require("mongoose");

const trainerSchema = new mongoose.Schema(
    {
        // Developer A ka User account reference.
        // Optional rakha hai taake purane B trainers bhi safe rahen.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: undefined
        },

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
        // Admin Approval
isVerified: {
    type: Boolean,
    default: false
},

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

// Aik User account ke saath sirf aik Trainer profile link ho.
trainerSchema.index(
    { user: 1 },
    { unique: true, sparse: true }
);

const Trainer = mongoose.model("Trainer", trainerSchema);

module.exports = Trainer;
