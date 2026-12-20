
const mongoose = require("mongoose");

const {
    createProgress,
    getMemberProgressHistory,
    getProgressStatistics,
    getTrainerMemberProgressHistory,
    getTrainerMemberProgressStatistics
} = require("../services/progressService");

// =====================================
// HELPERS
// =====================================

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

const handleProgressError = (res, error, label) => {
    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    if (error.message === "Active member not found.") {
        return res.status(404).json({
            success: false,
            message: error.message
        });
    }

    if (error.message === "Active trainer not found.") {
        return res.status(403).json({
            success: false,
            message: error.message
        });
    }

    if (error.message === "You are not assigned to this member.") {
        return res.status(403).json({
            success: false,
            message: error.message
        });
    }

    console.error(label, error);

    return res.status(500).json({
        success: false,
        message: "Unable to process progress request."
    });
};

// =====================================
// CREATE MY PROGRESS
// MEMBER ONLY
// =====================================

const createMyProgress = async (req, res) => {
    try {
        const {
            weight,
            bodyMeasurements,
            bodyFatPercentage,
            recordedAt,
            notes
        } = req.body;

        if (
            weight !== undefined &&
            (
                typeof weight !== "number" ||
                !Number.isFinite(weight)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Weight must be a valid number."
            });
        }

        if (
            bodyFatPercentage !== undefined &&
            (
                typeof bodyFatPercentage !== "number" ||
                !Number.isFinite(bodyFatPercentage)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Body fat percentage must be a valid number."
            });
        }

        if (
            bodyMeasurements !== undefined &&
            (
                typeof bodyMeasurements !== "object" ||
                bodyMeasurements === null ||
                Array.isArray(bodyMeasurements)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Body measurements must be a valid object."
            });
        }

        if (
            recordedAt !== undefined &&
            (
                typeof recordedAt !== "string" ||
                Number.isNaN(new Date(recordedAt).getTime())
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid progress recording date."
            });
        }

        if (
            notes !== undefined &&
            (
                typeof notes !== "string" ||
                notes.trim().length > 500
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Notes must be text and cannot exceed 500 characters."
            });
        }

        const progress = await createProgress(
            req.user._id,
            {
                weight,
                bodyMeasurements,
                bodyFatPercentage,
                recordedAt,
                notes: notes ? notes.trim() : ""
            }
        );

        return res.status(201).json({
            success: true,
            message: "Progress recorded successfully.",
            progress
        });

    } catch (error) {
        return handleProgressError(
            res,
            error,
            "Create progress error:"
        );
    }
};

// =====================================
// GET MY PROGRESS HISTORY
// MEMBER ONLY
// =====================================

const getMyProgressHistory = async (req, res) => {
    try {
        const history = await getMemberProgressHistory(
            req.user._id
        );

        return res.status(200).json({
            success: true,
            count: history.length,
            history
        });

    } catch (error) {
        return handleProgressError(
            res,
            error,
            "Get member progress history error:"
        );
    }
};

// =====================================
// GET MY PROGRESS STATISTICS
// MEMBER ONLY
// =====================================

const getMyProgressStatistics = async (req, res) => {
    try {
        const statistics = await getProgressStatistics(
            req.user._id
        );

        return res.status(200).json({
            success: true,
            statistics
        });

    } catch (error) {
        return handleProgressError(
            res,
            error,
            "Get member progress statistics error:"
        );
    }
};

// =====================================
// GET ASSIGNED MEMBER PROGRESS HISTORY
// TRAINER ONLY
// =====================================

const getAssignedMemberProgressHistory = async (req, res) => {
    try {
        const { memberId } = req.params;

        if (!isValidObjectId(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        const history = await getTrainerMemberProgressHistory(
            req.user._id,
            memberId
        );

        return res.status(200).json({
            success: true,
            count: history.length,
            history
        });

    } catch (error) {
        return handleProgressError(
            res,
            error,
            "Get trainer member progress history error:"
        );
    }
};

// =====================================
// GET ASSIGNED MEMBER PROGRESS STATISTICS
// TRAINER ONLY
// =====================================

const getAssignedMemberProgressStatistics = async (req, res) => {
    try {
        const { memberId } = req.params;

        if (!isValidObjectId(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        const statistics =
            await getTrainerMemberProgressStatistics(
                req.user._id,
                memberId
            );

        return res.status(200).json({
            success: true,
            statistics
        });

    } catch (error) {
        return handleProgressError(
            res,
            error,
            "Get trainer member progress statistics error:"
        );
    }
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
    createMyProgress,
    getMyProgressHistory,
    getMyProgressStatistics,
    getAssignedMemberProgressHistory,
    getAssignedMemberProgressStatistics
};
