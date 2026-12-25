
const Progress = require("../models/progress");
const User = require("../models/user");
const TrainerAssignment = require("../models/trainerAssignment");

// =====================================
// VALIDATE ACTIVE MEMBER
// =====================================

const getActiveMember = async (memberId) => {
    const member = await User.findOne({
        _id: memberId,
        role: "member",
        isActive: true
    }).select("_id name email");

    if (!member) {
        throw new Error("Active member not found.");
    }

    return member;
};

// =====================================
// VALIDATE ACTIVE TRAINER
// =====================================

const getActiveTrainer = async (trainerId) => {
    const trainer = await User.findOne({
        _id: trainerId,
        role: "trainer",
        isActive: true
    }).select("_id name email");

    if (!trainer) {
        throw new Error("Active trainer not found.");
    }

    return trainer;
};

// =====================================
// VERIFY TRAINER-MEMBER ASSIGNMENT
// =====================================

const verifyTrainerAssignment = async (
    trainerId,
    memberId
) => {
    const assignment = await TrainerAssignment.findOne({
        trainer: trainerId,
        member: memberId,
        status: "Active"
    }).select("_id");

    if (!assignment) {
        throw new Error(
            "You are not assigned to this member."
        );
    }

    return assignment;
};

// =====================================
// CREATE MEMBER PROGRESS
// MEMBER ONLY
// =====================================

const createProgress = async (memberId, data) => {
    const member = await getActiveMember(memberId);

    const progress = await Progress.create({
        member: member._id,
        weight: data.weight,
        bodyMeasurements: data.bodyMeasurements,
        bodyFatPercentage: data.bodyFatPercentage,
        recordedAt: data.recordedAt || new Date(),
        notes: data.notes || ""
    });

    return progress;
};

// =====================================
// GET MEMBER PROGRESS HISTORY
// MEMBER ONLY
// =====================================

const getMemberProgressHistory = async (memberId) => {
    const member = await getActiveMember(memberId);

    return Progress.find({
        member: member._id
    })
        .sort({
            recordedAt: -1,
            createdAt: -1
        })
        .lean();
};

// =====================================
// GET PROGRESS STATISTICS
// MEMBER / AUTHORIZED TRAINER
// =====================================

const getProgressStatistics = async (memberId) => {
    const member = await getActiveMember(memberId);

    const results = await Progress.aggregate([
        {
            $match: {
                member: member._id
            }
        },
        {
            $facet: {
                totalRecords: [
                    {
                        $count: "count"
                    }
                ],

                weightStatistics: [
                    {
                        $match: {
                            weight: {
                                $exists: true,
                                $ne: null
                            }
                        }
                    },
                    {
                        $sort: {
                            recordedAt: 1,
                            createdAt: 1
                        }
                    },
                    {
                        $group: {
                            _id: null,

                            startingWeight: {
                                $first: "$weight"
                            },

                            currentWeight: {
                                $last: "$weight"
                            },

                            firstRecordedAt: {
                                $first: "$recordedAt"
                            },

                            latestRecordedAt: {
                                $last: "$recordedAt"
                            }
                        }
                    }
                ],

                latestProgress: [
                    {
                        $sort: {
                            recordedAt: -1,
                            createdAt: -1
                        }
                    },
                    {
                        $limit: 1
                    },
                    {
                        $project: {
                            weight: 1,
                            bodyMeasurements: 1,
                            bodyFatPercentage: 1,
                            recordedAt: 1
                        }
                    }
                ],

                // GET LATEST AVAILABLE BODY MEASUREMENTS
                latestMeasurements: [
                    {
                        $match: {
                            bodyMeasurements: {
                                $exists: true,
                                $ne: null
                            }
                        }
                    },
                    {
                        $sort: {
                            recordedAt: -1,
                            createdAt: -1
                        }
                    },
                    {
                        $limit: 1
                    },
                    {
                        $project: {
                            bodyMeasurements: 1,
                            recordedAt: 1
                        }
                    }
                ]
            }
        }
    ]);

    const statistics = results[0];

    const weightStats =
        statistics.weightStatistics[0] || null;

    const totalRecords =
        statistics.totalRecords[0]?.count || 0;

    let weightChange = null;

    if (weightStats) {
        weightChange = Number(
            (
                weightStats.currentWeight -
                weightStats.startingWeight
            ).toFixed(2)
        );
    }

    return {
        totalRecords,

        weight: {
            starting: weightStats?.startingWeight ?? null,
            current: weightStats?.currentWeight ?? null,
            change: weightChange,
            firstRecordedAt:
                weightStats?.firstRecordedAt ?? null,
            latestRecordedAt:
                weightStats?.latestRecordedAt ?? null
        },

        latestProgress:
            statistics.latestProgress[0] || null,

        latestMeasurements:
            statistics.latestMeasurements[0] || null
    };
};

// =====================================
// TRAINER: GET ASSIGNED MEMBER HISTORY
// READ ONLY
// =====================================

const getTrainerMemberProgressHistory = async (
    trainerId,
    memberId
) => {
    const trainer = await getActiveTrainer(trainerId);

    await getActiveMember(memberId);

    await verifyTrainerAssignment(
        trainer._id,
        memberId
    );

    return Progress.find({
        member: memberId
    })
        .sort({
            recordedAt: -1,
            createdAt: -1
        })
        .lean();
};

// =====================================
// TRAINER: GET ASSIGNED MEMBER STATISTICS
// READ ONLY
// =====================================

const getTrainerMemberProgressStatistics = async (
    trainerId,
    memberId
) => {
    const trainer = await getActiveTrainer(trainerId);

    await getActiveMember(memberId);

    await verifyTrainerAssignment(
        trainer._id,
        memberId
    );

    return getProgressStatistics(memberId);
};

// =====================================
// EXPORT SERVICES
// =====================================

module.exports = {
    createProgress,
    getMemberProgressHistory,
    getProgressStatistics,
    getTrainerMemberProgressHistory,
    getTrainerMemberProgressStatistics
};
