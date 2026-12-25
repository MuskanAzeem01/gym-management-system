
const User = require("../models/user");
const Trainer = require("../models/trainer");
const Membership = require("../models/membership");
const Equipment = require("../models/equipment");
const Payment = require("../models/payment");

// ==========================================
// ADMIN DASHBOARD OVERVIEW
// ==========================================

const getDashboardOverview = async (req, res) => {
    try {
        const now = new Date();

        // Last 6 months, including current month (UTC)
        const startDate = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
        );

        const endDate = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
        );

        // ----------------------------------
        // 1. MEMBER STATISTICS
        // ----------------------------------

        const [
            totalMembers,
            activeMembers,
            inactiveMembers,
            totalTrainers,
            activeMemberships,
            totalMemberships,
            totalEquipment,
            availableEquipment,
            equipmentInMaintenance,
            equipmentOutOfService
        ] = await Promise.all([
            User.countDocuments({ role: "member" }),

            User.countDocuments({
                role: "member",
                isActive: true
            }),

            User.countDocuments({
                role: "member",
                isActive: false
            }),

            Trainer.countDocuments(),

            Membership.countDocuments({
                status: "Active",
                startDate: { $lte: now },
                endDate: { $gte: now }
            }),

            Membership.countDocuments(),

            Equipment.countDocuments(),

            Equipment.countDocuments({
                status: "Available"
            }),

            Equipment.countDocuments({
                status: "In Maintenance"
            }),

            Equipment.countDocuments({
                status: "Out of Service"
            })
        ]);

        // ----------------------------------
        // 2. TOTAL REVENUE
        // ----------------------------------

        const paymentStats = await Payment.aggregate([
            {
                $unwind: "$transactions"
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: {
                        $sum: "$transactions.amount"
                    }
                }
            }
        ]);

        // ----------------------------------
        // 3. TOTAL REFUNDS
        // ----------------------------------

        const refundStats = await Payment.aggregate([
            {
                $unwind: "$refunds"
            },
            {
                $group: {
                    _id: null,
                    totalRefunds: {
                        $sum: "$refunds.amount"
                    }
                }
            }
        ]);

        // ----------------------------------
        // 4. PENDING DUES
        // ----------------------------------

        const duesStats = await Payment.aggregate([
            {
                $project: {
                    finalAmount: {
                        $ifNull: ["$finalAmount", 0]
                    },

                    received: {
                        $reduce: {
                            input: {
                                $ifNull: ["$transactions", []]
                            },
                            initialValue: 0,
                            in: {
                                $add: [
                                    "$$value",
                                    { $ifNull: ["$$this.amount", 0] }
                                ]
                            }
                        }
                    },

                    refunded: {
                        $reduce: {
                            input: {
                                $ifNull: ["$refunds", []]
                            },
                            initialValue: 0,
                            in: {
                                $add: [
                                    "$$value",
                                    { $ifNull: ["$$this.amount", 0] }
                                ]
                            }
                        }
                    }
                }
            },
            {
                $project: {
                    pendingDue: {
                        $max: [
                            0,
                            {
                                $subtract: [
                                    "$finalAmount",
                                    {
                                        $subtract: [
                                            "$received",
                                            "$refunded"
                                        ]
                                    }
                                ]
                            }
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalPendingDues: {
                        $sum: "$pendingDue"
                    }
                }
            }
        ]);

        // ----------------------------------
        // 5. MONTHLY INCOME TREND
        // ----------------------------------

        const monthlyIncomeStats = await Payment.aggregate([
            {
                $unwind: "$transactions"
            },
            {
                $match: {
                    "transactions.paymentDate": {
                        $gte: startDate,
                        $lt: endDate
                    }
                }
            },
            {
                $group: {
                    _id: {
                        year: {
                            $year: "$transactions.paymentDate"
                        },
                        month: {
                            $month: "$transactions.paymentDate"
                        }
                    },
                    amount: {
                        $sum: "$transactions.amount"
                    }
                }
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1
                }
            }
        ]);

        // ----------------------------------
        // 6. MONTHLY REFUND TREND
        // ----------------------------------

        const monthlyRefundStats = await Payment.aggregate([
            {
                $unwind: "$refunds"
            },
            {
                $match: {
                    "refunds.refundedAt": {
                        $gte: startDate,
                        $lt: endDate
                    }
                }
            },
            {
                $group: {
                    _id: {
                        year: {
                            $year: "$refunds.refundedAt"
                        },
                        month: {
                            $month: "$refunds.refundedAt"
                        }
                    },
                    amount: {
                        $sum: "$refunds.amount"
                    }
                }
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1
                }
            }
        ]);

        // ----------------------------------
        // 7. PREPARE SIX MONTHS CHART DATA
        // ----------------------------------

        const monthLabels = [
            "Jan", "Feb", "Mar", "Apr",
            "May", "Jun", "Jul", "Aug",
            "Sep", "Oct", "Nov", "Dec"
        ];

        const monthlyIncomeMap = new Map(
            monthlyIncomeStats.map((item) => [
                `${item._id.year}-${item._id.month}`,
                item.amount
            ])
        );

        const monthlyRefundMap = new Map(
            monthlyRefundStats.map((item) => [
                `${item._id.year}-${item._id.month}`,
                item.amount
            ])
        );

        const monthlyIncome = [];
        const revenueRefundTrend = [];

        for (let i = 0; i < 6; i++) {
            const date = new Date(
                Date.UTC(
                    now.getUTCFullYear(),
                    now.getUTCMonth() - 5 + i,
                    1
                )
            );

            const year = date.getUTCFullYear();
            const month = date.getUTCMonth() + 1;
            const label = monthLabels[month - 1];

            const key = `${year}-${month}`;

            const revenue = monthlyIncomeMap.get(key) || 0;
            const refunds = monthlyRefundMap.get(key) || 0;

            monthlyIncome.push({
                month: label,
                year,
                amount: revenue
            });

            revenueRefundTrend.push({
                month: label,
                year,
                revenue,
                refunds
            });
        }

        // ----------------------------------
        // 8. FINAL FINANCE VALUES
        // ----------------------------------

        const totalRevenue =
            paymentStats[0]?.totalRevenue || 0;

        const totalRefunds =
            refundStats[0]?.totalRefunds || 0;

        const totalPendingDues =
            duesStats[0]?.totalPendingDues || 0;

        // ----------------------------------
        // 9. FINAL RESPONSE
        // ----------------------------------

        return res.status(200).json({
            success: true,
            message: "Dashboard overview fetched successfully.",

            data: {
                members: {
                    total: totalMembers,
                    active: activeMembers,
                    inactive: inactiveMembers
                },

                trainers: {
                    total: totalTrainers
                },

                memberships: {
                    total: totalMemberships,
                    active: activeMemberships
                },

                equipment: {
                    total: totalEquipment,
                    available: availableEquipment,
                    inMaintenance: equipmentInMaintenance,
                    outOfService: equipmentOutOfService
                },

                finance: {
                    totalRevenue,
                    totalRefunds,
                    netRevenue: totalRevenue - totalRefunds,
                    pendingDues: totalPendingDues,

                    monthlyIncome,
                    revenueRefundTrend
                }
            }
        });

    } catch (error) {
        console.error("Dashboard overview error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard overview."
        });
    }
};

module.exports = {
    getDashboardOverview
};
