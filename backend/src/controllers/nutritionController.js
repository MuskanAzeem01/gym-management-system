const mongoose = require("mongoose");
const User = require("../models/user");
const Trainer = require("../models/trainer");
const TrainerAssignment = require("../models/trainerAssignment");
const NutritionPlan = require("../models/nutritionPlan");
const { createNotification } = require("../services/notificationService");

// Get trainer document using logged-in user's email
const getTrainer = async (user) => {
    return await Trainer.findOne({ email: user.email });
};

// Verify that member is actively assigned to trainer
const verifyMemberAssignment = async (trainerId, memberId) => {
    return await TrainerAssignment.findOne({
        trainer: trainerId,
        member: memberId,
        status: "Active"
    });
};

// Get assigned members of logged-in trainer
const getAssignedMembers = async (req, res) => {
    try {
        const trainer = await getTrainer(req.user);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer profile not found"
            });
        }

        const assignments = await TrainerAssignment.find({
            trainer: trainer._id,
            status: "Active"
        }).populate("member", "name email phone");

        const members = assignments
            .filter(item => item.member)
            .map(item => item.member);

        return res.status(200).json({
            success: true,
            count: members.length,
            data: members
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Create nutrition plan for an assigned member
const createNutritionPlan = async (req, res) => {
    try {
        const trainer = await getTrainer(req.user);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer profile not found"
            });
        }

        const {
            member,
            dailyTargets,
            meals,
            instructions,
            startDate,
            endDate
        } = req.body;

        if (!member || !dailyTargets || !startDate || !endDate) {
            return res.status(400).json({
                success: false,
                message: "Member, daily targets and plan dates are required"
            });
        }

        if (!mongoose.isValidObjectId(member)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID"
            });
        }

        const memberExists = await User.findOne({
            _id: member,
            role: "member",
            isActive: true
        });

        if (!memberExists) {
            return res.status(404).json({
                success: false,
                message: "Member not found"
            });
        }

        const assignment = await verifyMemberAssignment(
            trainer._id,
            member
        );

        if (!assignment) {
            return res.status(403).json({
                success: false,
                message: "This member is not assigned to you"
            });
        }

        const targets = ["calories", "protein", "carbs", "fats"];

        for (const field of targets) {
            if (
                dailyTargets[field] === undefined ||
                !Number.isFinite(Number(dailyTargets[field])) ||
                Number(dailyTargets[field]) < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: `Valid ${field} target is required`
                });
            }
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime()) ||
            end < start
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid plan dates"
            });
        }

        const plan = await NutritionPlan.create({
            trainer: trainer._id,
            member,
            dailyTargets,
            meals: meals || [],
            instructions: instructions || "",
            startDate: start,
            endDate: end
        });

        const populatedPlan = await NutritionPlan.findById(plan._id)
            .populate("trainer", "fullName email")
            .populate("member", "name email phone");

        // Notify the member that their trainer has assigned a nutrition plan.
        try {
            await createNotification({
                recipient: memberExists._id,
                type: "nutrition_assigned",
                title: "New Nutrition Plan Assigned",
                message: `${trainer.fullName || "Your trainer"} has assigned you a nutrition plan. Open My Nutrition to view your meals and daily targets.`,
                relatedId: plan._id
            });
        } catch (notificationError) {
            console.error("Nutrition assignment notification failed:", notificationError);
        }

        return res.status(201).json({
            success: true,
            message: "Nutrition plan created successfully",
            data: populatedPlan
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get nutrition plans created by logged-in trainer
const getTrainerNutritionPlans = async (req, res) => {
    try {
        const trainer = await getTrainer(req.user);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer profile not found"
            });
        }

        const plans = await NutritionPlan.find({
            trainer: trainer._id
        })
            .populate("member", "name email phone")
            .populate("trainer", "fullName email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: plans.length,
            data: plans
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get nutrition plans for a specific assigned member
const getMemberNutritionPlansForTrainer = async (req, res) => {
    try {
        const trainer = await getTrainer(req.user);
        const { memberId } = req.params;

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer profile not found"
            });
        }

        if (!mongoose.isValidObjectId(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID"
            });
        }

        const assignment = await verifyMemberAssignment(
            trainer._id,
            memberId
        );

        if (!assignment) {
            return res.status(403).json({
                success: false,
                message: "This member is not assigned to you"
            });
        }

        const plans = await NutritionPlan.find({
            trainer: trainer._id,
            member: memberId
        })
            .populate("member", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: plans.length,
            data: plans
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update nutrition plan
const updateNutritionPlan = async (req, res) => {
    try {
        const trainer = await getTrainer(req.user);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer profile not found"
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid nutrition plan ID"
            });
        }

        const plan = await NutritionPlan.findOne({
            _id: req.params.id,
            trainer: trainer._id
        });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Nutrition plan not found"
            });
        }

        // Do not allow changing ownership through update
        const allowedFields = [
            "dailyTargets",
            "meals",
            "instructions",
            "startDate",
            "endDate",
            "status"
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                plan[field] = req.body[field];
            }
        }

        if (
            plan.startDate &&
            plan.endDate &&
            new Date(plan.endDate) < new Date(plan.startDate)
        ) {
            return res.status(400).json({
                success: false,
                message: "End date cannot be before start date"
            });
        }

        await plan.save();

        const updatedPlan = await NutritionPlan.findById(plan._id)
            .populate("member", "name email phone")
            .populate("trainer", "fullName email");

        // Notify the member when their trainer updates the nutrition plan.
        try {
            await createNotification({
                recipient: plan.member,
                type: "nutrition_updated",
                title: "Nutrition Plan Updated",
                message: `${trainer.fullName || "Your trainer"} has updated your nutrition plan. View the latest meals and targets in My Nutrition.`,
                relatedId: plan._id
            });
        } catch (notificationError) {
            console.error("Nutrition update notification failed:", notificationError);
        }

        return res.status(200).json({
            success: true,
            message: "Nutrition plan updated successfully",
            data: updatedPlan
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Member views their own nutrition plans
const getMyNutritionPlans = async (req, res) => {
    try {
        const plans = await NutritionPlan.find({
            member: req.user._id
        })
            .populate("trainer", "fullName email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: plans.length,
            data: plans
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getAssignedMembers,
    createNutritionPlan,
    getTrainerNutritionPlans,
    getMemberNutritionPlansForTrainer,
    updateNutritionPlan,
    getMyNutritionPlans
};