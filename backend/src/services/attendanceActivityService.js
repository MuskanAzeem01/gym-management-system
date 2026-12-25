
const AttendanceActivity = require("../models/attendanceActivity");

// =====================================
// LOG ATTENDANCE ACTIVITY
// =====================================

const logAttendanceActivity = async ({
    attendanceId,
    memberId,
    performedBy,
    action,
    description,
    reason = null,
    changedFields = [],
    session = null
}) => {
    if (!attendanceId || !memberId || !performedBy) {
        throw new Error(
            "Attendance ID, Member ID and Performed By are required."
        );
    }

    const activity = new AttendanceActivity({
        attendance: attendanceId,
        member: memberId,
        performedBy,
        action,
        description,
        reason,
        changedFields
    });

    return activity.save(
        session ? { session } : undefined
    );
};

// =====================================
// GET ATTENDANCE ACTIVITY HISTORY
// =====================================

const getAttendanceActivityHistory = async ({
    attendanceId,
    page = 1,
    limit = 10
}) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(50, Math.max(1, Number(limit) || 10));

    const filter = {
        attendance: attendanceId
    };

    const totalRecords = await AttendanceActivity.countDocuments(filter);

    const records = await AttendanceActivity.find(filter)
        .populate("performedBy", "name email role")
        .populate("member", "name email")
        .sort({ createdAt: -1 })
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
// EXPORTS
// =====================================

module.exports = {
    logAttendanceActivity,
    getAttendanceActivityHistory
};
