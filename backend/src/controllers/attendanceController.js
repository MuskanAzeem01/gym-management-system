
const mongoose = require("mongoose");

const Attendance = require("../models/attendance");

const {
    getMemberAttendanceHistory,
    getAttendanceRecords,
    softDeleteAttendance,
    createManualAttendance,
    manualCheckoutAttendance
} = require("../services/attendanceService");

const {
    getAttendanceActivityHistory
} = require("../services/attendanceActivityService");

// =====================================
// HELPERS
// =====================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

const isValidDate = (date) => {
    if (typeof date !== "string") {
        return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
    );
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

        if (fromDate && !isValidDate(fromDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid start date. Use YYYY-MM-DD."
            });
        }

        if (toDate && !isValidDate(toDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid end date. Use YYYY-MM-DD."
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

        if (attendanceDate && !isValidDate(attendanceDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance date. Use YYYY-MM-DD."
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
// CREATE MANUAL ATTENDANCE
// ADMIN ONLY
// =====================================

const createManualAttendanceController = async (req, res) => {
    try {
        const {
            memberId,
            attendanceDate,
            checkInAt,
            reason
        } = req.body;

        if (!memberId || !isValidObjectId(memberId)) {
            return res.status(400).json({
                success: false,
                message: "A valid member ID is required."
            });
        }

        if (!isValidDate(attendanceDate)) {
            return res.status(400).json({
                success: false,
                message: "A valid attendance date is required in YYYY-MM-DD format."
            });
        }

        if (checkInAt !== undefined) {
            if (
                typeof checkInAt !== "string" ||
                Number.isNaN(new Date(checkInAt).getTime())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid check-in timestamp."
                });
            }
        }

        if (
            reason !== undefined &&
            (
                typeof reason !== "string" ||
                reason.trim().length > 300
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Reason must be a string and cannot exceed 300 characters."
            });
        }

        const attendance = await createManualAttendance({
            memberId,
            attendanceDate,
            checkInAt: checkInAt
                ? new Date(checkInAt)
                : new Date(),
            recordedBy: req.user._id,
            reason: reason ? reason.trim() : null
        });

        return res.status(201).json({
            success: true,
            message: "Manual attendance created successfully.",
            attendance
        });

    } catch (error) {
        if (error.code === "MEMBER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Active member account not found."
            });
        }

        if (error.code === "ATTENDANCE_ALREADY_EXISTS") {
            return res.status(409).json({
                success: false,
                message: "Attendance already exists for this member on this date."
            });
        }

        console.error("Create manual attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create manual attendance."
        });
    }
};

// =====================================
// MANUAL CHECKOUT
// ADMIN ONLY
// =====================================

const manualCheckoutAttendanceController = async (req, res) => {
    try {
        const { id } = req.params;
        const { checkOutAt, reason } = req.body;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance record ID."
            });
        }

        if (checkOutAt !== undefined) {
            if (
                typeof checkOutAt !== "string" ||
                Number.isNaN(new Date(checkOutAt).getTime())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid checkout timestamp."
                });
            }
        }

        if (
            reason !== undefined &&
            (
                typeof reason !== "string" ||
                reason.trim().length > 300
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Reason must be a string and cannot exceed 300 characters."
            });
        }

        const attendance = await manualCheckoutAttendance({
            attendanceId: id,
            checkedOutBy: req.user._id,
            checkOutAt: checkOutAt
                ? new Date(checkOutAt)
                : new Date(),
            reason: reason ? reason.trim() : null
        });

        return res.status(200).json({
            success: true,
            message: "Manual checkout completed successfully.",
            attendance
        });

    } catch (error) {
        if (error.code === "ATTENDANCE_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        if (error.code === "ATTENDANCE_ALREADY_CHECKED_OUT") {
            return res.status(409).json({
                success: false,
                message: "Attendance is already checked out or cannot be checked out."
            });
        }

        if (error.code === "INVALID_CHECKOUT_TIME") {
            return res.status(400).json({
                success: false,
                message: "Checkout time cannot be earlier than check-in time."
            });
        }

        console.error("Manual checkout error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to complete manual checkout."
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
    createManualAttendanceController,
    manualCheckoutAttendanceController,
    deleteAttendance
};
