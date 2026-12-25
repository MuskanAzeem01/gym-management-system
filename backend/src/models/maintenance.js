
const mongoose = require("mongoose");

const maintenanceSchema = new mongoose.Schema(
    {
        equipment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Equipment",
            required: [true, "Equipment reference is required"]
        },

        maintenanceType: {
            type: String,
            enum: ["Routine", "Repair", "Inspection", "Replacement"],
            required: [true, "Maintenance type is required"]
        },

        description: {
            type: String,
            required: [true, "Maintenance description is required"],
            trim: true
        },

        maintenanceDate: {
            type: Date,
            required: [true, "Maintenance date is required"],
            default: Date.now
        },

        cost: {
            type: Number,
            min: 0,
            default: 0
        },

        performedBy: {
            type: String,
            trim: true,
            default: ""
        },

        nextMaintenanceDate: {
            type: Date,
            default: null
        },

        status: {
            type: String,
            enum: ["Pending", "In Progress", "Completed"],
            default: "Completed"
        },

        notes: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

const Maintenance = mongoose.model("Maintenance", maintenanceSchema);

module.exports = Maintenance;

