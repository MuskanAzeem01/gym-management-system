
const mongoose = require("mongoose");

const Attendance = require("../models/attendance");
const User = require("../models/user");

const {
    logAttendanceActivity
} = require("./attendanceActivityService");

// =====================================
// CREATE ATTENDANCE RECORD
// =====================================

const createAttendance = async (attendanceData) => {
    return Attendance.create(attendanceData);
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
        .sort({ attendanceDate: -1, checkInAt: -1 })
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
// GET ATTENDANCE RECORDS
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
        .sort({ attendanceDate: -1, checkInAt: -1 })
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
            // Verify that the selected account is an active member.
            const member = await User.findOne({
                _id: memberId,
                role: "member",
                isActive: true
            }).session(session);

            if (!member) {
                const error = new Error(
                    "Active member account not found."
                );

                error.code = "MEMBER_NOT_FOUND";
                throw error;
            }

            // Prevent duplicate active attendance for the same date.
            const existingAttendance = await Attendance.findOne({
                member: memberId,
                attendanceDate,
                isDeleted: false
            }).session(session);

            if (existingAttendance) {
                const error = new Error(
                    "Attendance already exists for this member on this date."
                );

                error.code = "ATTENDANCE_ALREADY_EXISTS";
                throw error;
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

            // Save audit activity in the same transaction.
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

        return createdAttendance;
    } catch (error) {
        // Handle duplicate-key race conditions from the unique index.
        if (error.code === 11000) {
            const duplicateError = new Error(
                "Attendance already exists for this member on this date."
            );

            duplicateError.code = "ATTENDANCE_ALREADY_EXISTS";
            throw duplicateError;
        }

        throw error;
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
                const error = new Error(
                    "Attendance record not found."
                );

                error.code = "ATTENDANCE_NOT_FOUND";
                throw error;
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
// EXPORTS
// =====================================

module.exports = {
    createAttendance,
    createManualAttendance,
    getMemberAttendanceForDate,
    getAttendanceById,
    getMemberAttendanceHistory,
    getAttendanceRecords,
    softDeleteAttendance
};
