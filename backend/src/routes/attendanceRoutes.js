
const express = require("express");

const router = express.Router();

const {
    getMyAttendanceHistory,
    getAllAttendanceRecords,
    getAttendanceRecordById,
    getAttendanceAuditHistory,
    deleteAttendance
} = require("../controllers/attendanceController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// All attendance routes require authentication
router.use(protect);

// Member: View own attendance history
router.get(
    "/my-history",
    authorize("member"),
    getMyAttendanceHistory
);

// Admin: View all attendance records
router.get(
    "/",
    authorize("admin"),
    getAllAttendanceRecords
);

// Admin: Delete attendance record (Soft Delete)
router.delete(
    "/:id",
    authorize("admin"),
    deleteAttendance
);

// Admin: View attendance audit history
router.get(
    "/:id/audit",
    authorize("admin"),
    getAttendanceAuditHistory
);

// Admin: View individual attendance record
router.get(
    "/:id",
    authorize("admin"),
    getAttendanceRecordById
);

module.exports = router;
