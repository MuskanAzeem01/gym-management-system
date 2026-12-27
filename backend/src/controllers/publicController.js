
const User = require("../models/user");
const Trainer = require("../models/trainer");
const Membership = require("../models/membership");
const MembershipPlan = require("../models/membershipPlan");
const GymClass = require("../models/gymClass");

const getPublicHomeData = async (req, res) => {
    try {
        const now = new Date();

        // Find only active trainers whose email is verified.
        const verifiedTrainerUsers = await User.find({
            role: "trainer",
            isActive: true,
            isEmailVerified: true
        })
            .select("_id")
            .lean();

        const verifiedTrainerUserIds = verifiedTrainerUsers.map(
            (user) => user._id
        );

        // Trainer must also be approved by admin and have an active profile.
        const verifiedTrainerFilter = {
            user: { $in: verifiedTrainerUserIds },
            status: "Active",
            isVerified: true
        };

        const [
            trainers,
            plans,
            classes,
            totalMembers,
            activeMemberships,
            totalTrainers,
            upcomingClasses
        ] = await Promise.all([
            // Public trainers: email verified + admin approved + active.
            Trainer.find(verifiedTrainerFilter)
                .select("fullName specialization experience")
                .sort({ createdAt: -1 })
                .limit(8)
                .lean(),

            // Only active membership plans.
            MembershipPlan.find({
                status: "Active"
            })
                .select("name description durationDays price features")
                .sort({ price: 1 })
                .lean(),

            // Upcoming scheduled classes only.
            GymClass.find({
                status: "Scheduled",
                date: { $gte: now }
            })
                .select(
                    "name description category date startTime duration capacity bookedCount trainer"
                )
                .populate("trainer", "fullName specialization")
                .sort({ date: 1, startTime: 1 })
                .limit(6)
                .lean(),

            // Active members count.
            User.countDocuments({
                role: "member",
                isActive: true
            }),

            // Currently active memberships.
            Membership.countDocuments({
                status: "Active",
                startDate: { $lte: now },
                endDate: { $gte: now }
            }),

            // Count only publicly eligible trainers.
            Trainer.countDocuments(verifiedTrainerFilter),

            // Upcoming classes count.
            GymClass.countDocuments({
                status: "Scheduled",
                date: { $gte: now }
            })
        ]);

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            data: {
                trainers,
                plans,
                classes,
                stats: {
                    totalMembers,
                    activeMemberships,
                    totalTrainers,
                    upcomingClasses
                }
            }
        });

    } catch (error) {
        console.error("Public homepage data error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load homepage data."
        });
    }
};

module.exports = {
    getPublicHomeData
};
