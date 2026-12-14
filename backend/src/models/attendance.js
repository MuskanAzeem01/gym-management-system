
const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Gym's local calendar date, format: YYYY-MM-DD
        // Actual timestamps are always stored in UTC.
        attendanceDate: {
            type: String,
            required: true,
            match: /^\d{4}-\d{2}-\d{2}$/
        },

        checkInAt: {
            type: Date,
            required: true
        },

        checkOutAt: {
            type: Date,
            default: null
        },

        checkInMethod: {
            type: String,
            enum: ["QR", "MANUAL"],
            required: true
        },

        checkOutMethod: {
            type: String,
            enum: ["QR", "MANUAL", "AUTO"],
            default: null
        },

        status: {
            type: String,
            enum: ["PRESENT", "COMPLETED", "AUTO_CLOSED"],
            default: "PRESENT",
            required: true
        },

        // User who recorded the check-in.
        // For QR self check-in, this is the member.
        checkInRecordedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // User who recorded the check-out.
        // For automatic closing, this can remain null.
        checkOutRecordedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Soft deletion
        isDeleted: {
            type: Boolean,
            default: false
        },

        deletedAt: {
            type: Date,
            default: null
        },

        deletedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Restoration metadata
        restoredAt: {
            type: Date,
            default: null
        },

        restoredBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Correction metadata
        correctionReason: {
            type: String,
            trim: true,
            maxlength: 300,
            default: null
        },

        lastModifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        lastModifiedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

// One active attendance record per member per gym-local date.
attendanceSchema.index(
    {
        member: 1,
        attendanceDate: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            isDeleted: false
        },
        name: "unique_active_member_daily_attendance"
    }
);

// Member attendance history, newest first.
attendanceSchema.index({
    member: 1,
    attendanceDate: -1
});

// Admin/Trainer attendance records and date filters.
attendanceSchema.index({
    attendanceDate: -1,
    status: 1
});

module.exports = mongoose.model("Attendance", attendanceSchema);
