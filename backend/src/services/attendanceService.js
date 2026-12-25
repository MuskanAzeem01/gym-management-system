
const mongoose = require("mongoose");

const Membership = require("../models/membership");
const Attendance = require("../models/attendance");
const User = require("../models/user");

const {
    logAttendanceActivity
} = require("./attendanceActivityService");

const {
    verifyQRToken
} = require("./qrTokenService");

const {
    consumeQRToken
} = require("./qrAttendanceService");

const {
    createNotification
} = require("./notificationService");

// =====================================
// COMMON ERROR HELPER
// =====================================

const createServiceError = (code, message) => {
    const error = new Error(message);
    error.code = code;
    return error;
};

// =====================================
// SEND ATTENDANCE NOTIFICATION
// =====================================

const sendAttendanceNotification = async ({
    memberId,
    attendanceId,
    type
}) => {
    try {
        const isCheckIn = type === "attendance_check_in";

        await createNotification({
            recipient: memberId,
            type,
            title: isCheckIn
                ? "Check-in Successful"
                : "Check-out Successful",
            message: isCheckIn
                ? "Your gym check-in has been recorded successfully."
                : "Your gym check-out has been recorded successfully.",
            relatedId: attendanceId
        });

    } catch (error) {
        // Attendance should remain successful even if notification fails.
        console.error(
            "Attendance notification error:",
            error
        );
    }
};

// =====================================
// KARACHI DATE HELPER
// =====================================

const getKarachiAttendanceDate = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const values = {};

    for (const part of parts) {
        values[part.type] = part.value;
    }

    return `${values.year}-${values.month}-${values.day}`;
};

// =====================================
// FIND MEMBER'S ATTENDANCE FOR A DATE
// =====================================

const getMemberAttendanceForDate = async ({
    memberId,
    attendanceDate
}) => {
    return Attendance.findOne({
        member: memberId,
        attendanceDate,
        isDeleted: false
    });
};

// =====================================
// GET ATTENDANCE BY ID
// =====================================

const getAttendanceById = async (attendanceId) => {
    return Attendance.findOne({
        _id: attendanceId,
        isDeleted: false
    });
};

// =====================================
// GET MEMBER ATTENDANCE HISTORY
// =====================================

const getMemberAttendanceHistory = async ({
    memberId,
    fromDate,
    toDate,
    page = 1,
    limit = 10
}) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(50, Math.max(1, Number(limit) || 10));

    const filter = {
        member: memberId,
        isDeleted: false
    };

    if (fromDate || toDate) {
        filter.attendanceDate = {};

        if (fromDate) {
            filter.attendanceDate.$gte = fromDate;
        }

        if (toDate) {
            filter.attendanceDate.$lte = toDate;
        }
    }

    const totalRecords = await Attendance.countDocuments(filter);

    const records = await Attendance.find(filter)
        .sort({
            attendanceDate: -1,
            checkInAt: -1
        })
        .skip((currentPage - 1) * perPage)
        .limit(perPage)
        .lean();

    return {
        records,
        pagination: {
            currentPage,
            totalPages: Math.ceil(totalRecords / perPage),
            totalRecords,
            limit: perPage
        }
    };
};

// =====================================
// GET ALL ATTENDANCE RECORDS
// =====================================

const getAttendanceRecords = async ({
    attendanceDate,
    status,
    page = 1,
    limit = 10
}) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(50, Math.max(1, Number(limit) || 10));

    const filter = {
        isDeleted: false
    };

    if (attendanceDate) {
        filter.attendanceDate = attendanceDate;
    }

    if (status) {
        filter.status = status;
    }

    const totalRecords = await Attendance.countDocuments(filter);

    const records = await Attendance.find(filter)
        .populate("member", "name email phone")
        .populate("checkInRecordedBy", "name email role")
        .populate("checkOutRecordedBy", "name email role")
        .sort({
            attendanceDate: -1,
            checkInAt: -1
        })
        .skip((currentPage - 1) * perPage)
        .limit(perPage)
        .lean();

    return {
        records,
        pagination: {
            currentPage,
            totalPages: Math.ceil(totalRecords / perPage),
            totalRecords,
            limit: perPage
        }
    };
};

// =====================================
// CREATE MANUAL ATTENDANCE
// ADMIN ONLY
// =====================================

const createManualAttendance = async ({
    memberId,
    attendanceDate,
    checkInAt = new Date(),
    recordedBy,
    reason = null
}) => {
    const session = await mongoose.startSession();

    try {
        let createdAttendance = null;

        await session.withTransaction(async () => {
            const member = await User.findOne({
                _id: memberId,
                role: "member",
                isActive: true
            }).session(session);

            if (!member) {
                throw createServiceError(
                    "MEMBER_NOT_FOUND",
                    "Active member account not found."
                );
            }

            const existingAttendance = await Attendance.findOne({
                member: memberId,
                attendanceDate,
                isDeleted: false
            }).session(session);

            if (existingAttendance) {
                throw createServiceError(
                    "ATTENDANCE_ALREADY_EXISTS",
                    "Attendance already exists for this member on this date."
                );
            }

            createdAttendance = new Attendance({
                member: memberId,
                attendanceDate,
                checkInAt,
                checkOutAt: null,
                checkInMethod: "MANUAL",
                checkOutMethod: null,
                status: "PRESENT",
                checkInRecordedBy: recordedBy
            });

            await createdAttendance.save({ session });

            await logAttendanceActivity({
                attendanceId: createdAttendance._id,
                memberId,
                performedBy: recordedBy,
                action: "ATTENDANCE_CREATED",
                description: "Manual attendance created by admin.",
                reason,
                changedFields: [
                    "member",
                    "attendanceDate",
                    "checkInAt",
                    "checkInMethod",
                    "status",
                    "checkInRecordedBy"
                ],
                session
            });
        });

        await sendAttendanceNotification({
            memberId,
            attendanceId: createdAttendance._id,
            type: "attendance_check_in"
        });

        return createdAttendance;

    } catch (error) {
        if (error.code === 11000) {
            throw createServiceError(
                "ATTENDANCE_ALREADY_EXISTS",
                "Attendance already exists for this member on this date."
            );
        }

        throw error;

    } finally {
        await session.endSession();
    }
};

// =====================================
// QR CHECK-IN
// MEMBER ONLY
// =====================================

const qrCheckIn = async ({
    memberId,
    token
}) => {
    const verification = verifyQRToken(token);

    if (!verification.valid) {
        throw createServiceError(
            verification.reason || "INVALID_QR_TOKEN",
            "QR token is invalid or expired."
        );
    }

    const session = await mongoose.startSession();

    try {
        let createdAttendance = null;

        await session.withTransaction(async () => {
            const member = await User.findOne({
                _id: memberId,
                role: "member",
                isActive: true
            }).session(session);

            if (!member) {
                throw createServiceError(
                    "MEMBER_NOT_FOUND",
                    "Active member account not found."
                );
            }

            // Check current membership validity.
            const now = new Date();

            const activeMembership = await Membership.findOne({
                member: memberId,
                status: "Active",
                startDate: { $lte: now },
                endDate: { $gte: now }
            }).session(session);

            if (!activeMembership) {
                throw createServiceError(
                    "ACTIVE_MEMBERSHIP_REQUIRED",
                    "An active membership is required to check in."
                );
            }

            // Consume this QR token for this member.
            await consumeQRToken({
                nonce: verification.payload.nonce,
                memberId,
                expiresAt: new Date(
                    verification.payload.expiresAt * 1000
                ),
                session
            });

            const attendanceDate = getKarachiAttendanceDate(now);

            const existingAttendance = await Attendance.findOne({
                member: memberId,
                attendanceDate,
                isDeleted: false
            }).session(session);

            if (existingAttendance) {
                throw createServiceError(
                    "ATTENDANCE_ALREADY_EXISTS",
                    "Attendance already exists for today."
                );
            }

            createdAttendance = new Attendance({
                member: memberId,
                attendanceDate,
                checkInAt: now,
                checkOutAt: null,
                checkInMethod: "QR",
                checkOutMethod: null,
                status: "PRESENT",
                checkInRecordedBy: memberId
            });

            await createdAttendance.save({ session });

            await logAttendanceActivity({
                attendanceId: createdAttendance._id,
                memberId,
                performedBy: memberId,
                action: "ATTENDANCE_CREATED",
                description: "Member checked in using gym QR code.",
                changedFields: [
                    "member",
                    "attendanceDate",
                    "checkInAt",
                    "checkInMethod",
                    "status",
                    "checkInRecordedBy"
                ],
                session
            });
        });

        await sendAttendanceNotification({
            memberId,
            attendanceId: createdAttendance._id,
            type: "attendance_check_in"
        });

        return createdAttendance;

    } catch (error) {
        if (error.code === 11000) {
            throw createServiceError(
                "ATTENDANCE_ALREADY_EXISTS",
                "Attendance already exists for today."
            );
        }

        throw error;

    } finally {
        await session.endSession();
    }
};

// =====================================
// QR CHECK-OUT
// MEMBER ONLY
// =====================================

const qrCheckOut = async ({
    memberId,
    token
}) => {
    const verification = verifyQRToken(token);

    if (!verification.valid) {
        throw createServiceError(
            verification.reason || "INVALID_QR_TOKEN",
            "QR token is invalid or expired."
        );
    }

    const session = await mongoose.startSession();

    try {
        let updatedAttendance = null;

        await session.withTransaction(async () => {
            const member = await User.findOne({
                _id: memberId,
                role: "member",
                isActive: true
            }).session(session);

            if (!member) {
                throw createServiceError(
                    "MEMBER_NOT_FOUND",
                    "Active member account not found."
                );
            }

            // Consume this QR token for this member.
            await consumeQRToken({
                nonce: verification.payload.nonce,
                memberId,
                expiresAt: new Date(
                    verification.payload.expiresAt * 1000
                ),
                session
            });

            // Find the latest open attendance.
            const attendance = await Attendance.findOne({
                member: memberId,
                isDeleted: false,
                status: "PRESENT",
                checkOutAt: null
            })
                .sort({ checkInAt: -1 })
                .session(session);

            if (!attendance) {
                throw createServiceError(
                    "OPEN_ATTENDANCE_NOT_FOUND",
                    "No open attendance record found for checkout."
                );
            }

            const now = new Date();

            if (now < attendance.checkInAt) {
                throw createServiceError(
                    "INVALID_CHECKOUT_TIME",
                    "Checkout time cannot be before check-in time."
                );
            }

            attendance.checkOutAt = now;
            attendance.checkOutMethod = "QR";
            attendance.checkOutRecordedBy = memberId;
            attendance.status = "COMPLETED";

            attendance.lastModifiedBy = memberId;
            attendance.lastModifiedAt = now;

            await attendance.save({ session });

            await logAttendanceActivity({
                attendanceId: attendance._id,
                memberId,
                performedBy: memberId,
                action: "ATTENDANCE_CORRECTED",
                description: "Member checked out using gym QR code.",
                changedFields: [
                    "checkOutAt",
                    "checkOutMethod",
                    "checkOutRecordedBy",
                    "status",
                    "lastModifiedBy",
                    "lastModifiedAt"
                ],
                session
            });

            updatedAttendance = attendance;
        });

        await sendAttendanceNotification({
            memberId,
            attendanceId: updatedAttendance._id,
            type: "attendance_check_out"
        });

        return updatedAttendance;

    } finally {
        await session.endSession();
    }
};

// =====================================
// SOFT DELETE ATTENDANCE
// =====================================

const softDeleteAttendance = async ({
    attendanceId,
    deletedBy,
    reason
}) => {
    const session = await mongoose.startSession();

    try {
        let deletedAttendance = null;

        await session.withTransaction(async () => {
            deletedAttendance = await Attendance.findOneAndUpdate(
                {
                    _id: attendanceId,
                    isDeleted: false
                },
                {
                    $set: {
                        isDeleted: true,
                        deletedAt: new Date(),
                        deletedBy
                    }
                },
                {
                    new: true,
                    session,
                    runValidators: true
                }
            );

            if (!deletedAttendance) {
                throw createServiceError(
                    "ATTENDANCE_NOT_FOUND",
                    "Attendance record not found."
                );
            }

            await logAttendanceActivity({
                attendanceId: deletedAttendance._id,
                memberId: deletedAttendance.member,
                performedBy: deletedBy,
                action: "ATTENDANCE_DELETED",
                description: "Attendance record was deleted.",
                reason,
                changedFields: [
                    "isDeleted",
                    "deletedAt",
                    "deletedBy"
                ],
                session
            });
        });

        return deletedAttendance;

    } finally {
        await session.endSession();
    }
};

// =====================================
// MANUAL CHECKOUT
// ADMIN ONLY
// =====================================

const manualCheckoutAttendance = async ({
    attendanceId,
    checkedOutBy,
    checkOutAt = new Date(),
    reason
}) => {
    const session = await mongoose.startSession();

    try {
        let updatedAttendance = null;

        await session.withTransaction(async () => {
            const attendance = await Attendance.findOne({
                _id: attendanceId,
                isDeleted: false
            }).session(session);

            if (!attendance) {
                throw createServiceError(
                    "ATTENDANCE_NOT_FOUND",
                    "Attendance record not found."
                );
            }

            if (
                attendance.status !== "PRESENT" ||
                attendance.checkOutAt
            ) {
                throw createServiceError(
                    "ATTENDANCE_ALREADY_CHECKED_OUT",
                    "Attendance is already checked out or cannot be checked out."
                );
            }

            const checkoutDate = new Date(checkOutAt);

            if (
                Number.isNaN(checkoutDate.getTime()) ||
                checkoutDate < attendance.checkInAt
            ) {
                throw createServiceError(
                    "INVALID_CHECKOUT_TIME",
                    "Invalid checkout time."
                );
            }

            attendance.checkOutAt = checkoutDate;
            attendance.checkOutMethod = "MANUAL";
            attendance.checkOutRecordedBy = checkedOutBy;
            attendance.status = "COMPLETED";

            attendance.lastModifiedBy = checkedOutBy;
            attendance.lastModifiedAt = new Date();

            if (reason) {
                attendance.correctionReason = reason;
            }

            await attendance.save({ session });

            await logAttendanceActivity({
                attendanceId: attendance._id,
                memberId: attendance.member,
                performedBy: checkedOutBy,
                action: "ATTENDANCE_CORRECTED",
                description: "Attendance manually checked out.",
                reason: reason || "Manual checkout by admin.",
                changedFields: [
                    "checkOutAt",
                    "checkOutMethod",
                    "checkOutRecordedBy",
                    "status",
                    "lastModifiedBy",
                    "lastModifiedAt"
                ],
                session
            });

            updatedAttendance = attendance;
        });

        await sendAttendanceNotification({
            memberId: updatedAttendance.member,
            attendanceId: updatedAttendance._id,
            type: "attendance_check_out"
        });

        return updatedAttendance;

    } finally {
        await session.endSession();
    }
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
    createManualAttendance,
    getMemberAttendanceForDate,
    getAttendanceById,
    getMemberAttendanceHistory,
    getAttendanceRecords,
    qrCheckIn,
    qrCheckOut,
    softDeleteAttendance,
    manualCheckoutAttendance
};
