
const mongoose = require("mongoose");

// =====================================
// BODY MEASUREMENTS SUB-SCHEMA
// =====================================

const bodyMeasurementsSchema = new mongoose.Schema(
    {
        chest: {
            type: Number,
            min: 0,
            max: 300
        },

        waist: {
            type: Number,
            min: 0,
            max: 300
        },

        hips: {
            type: Number,
            min: 0,
            max: 300
        },

        leftArm: {
            type: Number,
            min: 0,
            max: 150
        },

        rightArm: {
            type: Number,
            min: 0,
            max: 150
        },

        leftThigh: {
            type: Number,
            min: 0,
            max: 150
        },

        rightThigh: {
            type: Number,
            min: 0,
            max: 150
        },

        neck: {
            type: Number,
            min: 0,
            max: 150
        }
    },
    {
        _id: false
    }
);

// =====================================
// PROGRESS SCHEMA
// =====================================

const progressSchema = new mongoose.Schema(
    {
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        weight: {
            type: Number,
            min: 1,
            max: 500,
            default: undefined
        },

        bodyMeasurements: {
            type: bodyMeasurementsSchema,
            default: undefined
        },

        bodyFatPercentage: {
            type: Number,
            min: 1,
            max: 100,
            default: undefined
        },

        recordedAt: {
            type: Date,
            required: true,
            default: Date.now,
            validate: {
                validator: function (value) {
                    return value <= new Date();
                },
                message: "Progress date cannot be in the future."
            }
        },

        notes: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// =====================================
// VALIDATE PROGRESS DATA
// At least one measurement is required.
// =====================================

progressSchema.pre("validate", function () {
    const hasWeight = this.weight !== undefined &&
        this.weight !== null;

    const hasBodyFat = this.bodyFatPercentage !== undefined &&
        this.bodyFatPercentage !== null;

    const measurements = this.bodyMeasurements || {};

    const hasMeasurements = Object.values(
        measurements.toObject
            ? measurements.toObject()
            : measurements
    ).some(
        value => value !== undefined && value !== null
    );

    if (!hasWeight && !hasBodyFat && !hasMeasurements) {
        this.invalidate(
            "weight",
            "At least one progress measurement is required."
        );
    }
});

// =====================================
// DATABASE INDEXES
// =====================================

progressSchema.index({
    member: 1,
    recordedAt: -1
});

progressSchema.index({
    member: 1,
    createdAt: -1
});

// =====================================
// MODEL
// =====================================

const Progress = mongoose.model(
    "Progress",
    progressSchema
);

module.exports = Progress;
