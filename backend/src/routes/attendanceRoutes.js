
const express = require("express");

const {
    getMyAttendanceHistory,
    getAllAttendanceRecords,
    getAttendanceRecordById,
    getAttendanceAuditHistory,
    deleteAttendance,
    createManualAttendanceController,
    manualCheckoutAttendanceController
} = require("../controllers/attendanceController");

const {
    generateGymQR,
    qrCheckInController,
    qrCheckOutController
} = require("../controllers/qrAttendanceController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// All attendance routes require authentication
router.use(protect);

// =====================================
// MEMBER ATTENDANCE HISTORY
// =====================================

router.get(
    "/my-history",
    authorize("member"),
    getMyAttendanceHistory
);

// =====================================
// GENERATE ROTATING GYM QR
// ADMIN ONLY
// =====================================

router.post(
    "/qr-token",
    authorize("admin"),
    generateGymQR
);

// =====================================
// QR CHECK-IN
// MEMBER ONLY
// =====================================

router.post(
    "/qr-check-in",
    authorize("member"),
    qrCheckInController
);

// =====================================
// QR CHECK-OUT
// MEMBER ONLY
// =====================================

router.post(
    "/qr-check-out",
    authorize("member"),
    qrCheckOutController
);

// =====================================
// CREATE MANUAL ATTENDANCE
// ADMIN ONLY
// =====================================

router.post(
    "/manual",
    authorize("admin"),
    createManualAttendanceController
);

// =====================================
// MANUAL CHECKOUT
// ADMIN ONLY
// =====================================

router.patch(
    "/:id/manual-checkout",
    authorize("admin"),
    manualCheckoutAttendanceController
);

// =====================================
// GET ALL ATTENDANCE RECORDS
// ADMIN ONLY
// =====================================

router.get(
    "/",
    authorize("admin"),
    getAllAttendanceRecords
);

// =====================================
// DELETE ATTENDANCE
// ADMIN ONLY
// =====================================

router.delete(
    "/:id",
    authorize("admin"),
    deleteAttendance
);

// =====================================
// GET ATTENDANCE AUDIT HISTORY
// ADMIN ONLY
// =====================================

router.get(
    "/:id/audit",
    authorize("admin"),
    getAttendanceAuditHistory
);

// =====================================
// GET ATTENDANCE BY ID
// ADMIN ONLY
// =====================================

router.get(
    "/:id",
    authorize("admin"),
    getAttendanceRecordById
);

module.exports = router;
