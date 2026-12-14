
const mongoose = require("mongoose");

const attendanceActivitySchema = new mongoose.Schema(
    {
        attendance: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Attendance",
            required: true,
            index: true
        },

        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        action: {
            type: String,
            enum: [
                "ATTENDANCE_CREATED",
                "ATTENDANCE_CORRECTED",
                "ATTENDANCE_DELETED",
                "ATTENDANCE_RESTORED",
                "ATTENDANCE_AUTO_CLOSED"
            ],
            required: true
        },

        description: {
            type: String,
            required: true,
            maxlength: 300
        },

        reason: {
            type: String,
            trim: true,
            maxlength: 300,
            default: null
        },

        changedFields: {
            type: [String],
            default: []
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

attendanceActivitySchema.index({
    attendance: 1,
    createdAt: -1
});

attendanceActivitySchema.index({
    member: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "AttendanceActivity",
    attendanceActivitySchema
);
