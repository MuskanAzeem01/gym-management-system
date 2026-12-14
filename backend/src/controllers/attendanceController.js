
const mongoose = require("mongoose");

const Attendance = require("../models/attendance");

const {
    getMemberAttendanceHistory,
    getAttendanceRecords,
    softDeleteAttendance
} = require("../services/attendanceService");

const {
    getAttendanceActivityHistory
} = require("../services/attendanceActivityService");

// =====================================
// HELPER
// =====================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// =====================================
// GET MY ATTENDANCE HISTORY
// MEMBER ONLY
// =====================================

const getMyAttendanceHistory = async (req, res) => {
    try {
        const memberId = req.user._id;

        const {
            fromDate,
            toDate,
            page = 1,
            limit = 10
        } = req.query;

        if (fromDate && !/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid start date format. Use YYYY-MM-DD."
            });
        }

        if (toDate && !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid end date format. Use YYYY-MM-DD."
            });
        }

        if (fromDate && toDate && fromDate > toDate) {
            return res.status(400).json({
                success: false,
                message: "Start date cannot be after end date."
            });
        }

        const result = await getMemberAttendanceHistory({
            memberId,
            fromDate,
            toDate,
            page,
            limit
        });

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error("Get my attendance history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch attendance history."
        });
    }
};

// =====================================
// GET ALL ATTENDANCE RECORDS
// ADMIN ONLY
// =====================================

const getAllAttendanceRecords = async (req, res) => {
    try {
        const {
            attendanceDate,
            status,
            page = 1,
            limit = 10
        } = req.query;

        const validStatuses = [
            "PRESENT",
            "COMPLETED",
            "AUTO_CLOSED"
        ];

        if (
            attendanceDate &&
            !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance date format. Use YYYY-MM-DD."
            });
        }

        if (status && !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance status."
            });
        }

        const result = await getAttendanceRecords({
            attendanceDate,
            status,
            page,
            limit
        });

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error("Get all attendance records error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch attendance records."
        });
    }
};

// =====================================
// GET ATTENDANCE RECORD BY ID
// ADMIN ONLY
// =====================================

const getAttendanceRecordById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance record ID."
            });
        }

        const attendance = await Attendance.findOne({
            _id: id,
            isDeleted: false
        })
            .populate("member", "name email phone")
            .populate("checkInRecordedBy", "name email role")
            .populate("checkOutRecordedBy", "name email role")
            .lean();

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        return res.status(200).json({
            success: true,
            attendance
        });
    } catch (error) {
        console.error("Get attendance record error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch attendance record."
        });
    }
};

// =====================================
// GET ATTENDANCE AUDIT HISTORY
// ADMIN ONLY
// =====================================

const getAttendanceAuditHistory = async (req, res) => {
    try {
        const { id } = req.params;
        const { page = 1, limit = 10 } = req.query;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance record ID."
            });
        }

        const attendanceExists = await Attendance.exists({
            _id: id
        });

        if (!attendanceExists) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        const result = await getAttendanceActivityHistory({
            attendanceId: id,
            page,
            limit
        });

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error("Get attendance audit history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch attendance audit history."
        });
    }
};

// =====================================
// SOFT DELETE ATTENDANCE
// ADMIN ONLY
// =====================================

const deleteAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance record ID."
            });
        }

        if (
            typeof reason !== "string" ||
            !reason.trim() ||
            reason.trim().length > 300
        ) {
            return res.status(400).json({
                success: false,
                message: "A deletion reason is required and must not exceed 300 characters."
            });
        }

        const deletedAttendance = await softDeleteAttendance({
            attendanceId: id,
            deletedBy: req.user._id,
            reason: reason.trim()
        });

        return res.status(200).json({
            success: true,
            message: "Attendance record deleted successfully.",
            attendance: deletedAttendance
        });
    } catch (error) {
        if (error.code === "ATTENDANCE_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found or already deleted."
            });
        }

        console.error("Delete attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete attendance record."
        });
    }
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
    getMyAttendanceHistory,
    getAllAttendanceRecords,
    getAttendanceRecordById,
    getAttendanceAuditHistory,
    deleteAttendance
};
