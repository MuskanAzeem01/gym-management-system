
const mongoose = require("mongoose");
const FoodLog = require("../models/foodLog");
const NutritionPlan = require("../models/nutritionPlan");

// Member creates or updates their daily food log
const saveFoodLog = async (req, res) => {
    try {
        const { logDate, meals, notes, nutritionPlan } = req.body;

        if (!logDate || !Array.isArray(meals)) {
            return res.status(400).json({
                success: false,
                message: "Log date and meals are required"
            });
        }

        const date = new Date(logDate);

        if (Number.isNaN(date.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid log date"
            });
        }

        // Validate optional nutrition plan ownership
        if (nutritionPlan) {
            if (!mongoose.isValidObjectId(nutritionPlan)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid nutrition plan ID"
                });
            }

            const plan = await NutritionPlan.findOne({
                _id: nutritionPlan,
                member: req.user._id
            });

            if (!plan) {
                return res.status(404).json({
                    success: false,
                    message: "Nutrition plan not found"
                });
            }
        }

        // Normalize date to UTC calendar day
        date.setUTCHours(0, 0, 0, 0);

        const log = await FoodLog.findOneAndUpdate(
            {
                member: req.user._id,
                logDate: date
            },
            {
                $set: {
                    meals,
                    notes: notes || "",
                    nutritionPlan: nutritionPlan || null
                },
                $setOnInsert: {
                    member: req.user._id,
                    logDate: date
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        )
            .populate("member", "name email")
            .populate("nutritionPlan");

        return res.status(200).json({
            success: true,
            message: "Food log saved successfully",
            data: log
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Member views their own food logs
const getMyFoodLogs = async (req, res) => {
    try {
        const logs = await FoodLog.find({
            member: req.user._id
        })
            .populate("nutritionPlan")
            .sort({ logDate: -1 });

        return res.status(200).json({
            success: true,
            count: logs.length,
            data: logs
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Trainer views food logs of an assigned member
const getMemberFoodLogs = async (req, res) => {
    try {
        const trainer = await require("../models/trainer").findOne({
            email: req.user.email
        });

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer profile not found"
            });
        }

        const { memberId } = req.params;

        if (!mongoose.isValidObjectId(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID"
            });
        }

        const assignment = await require("../models/trainerAssignment").findOne({
            trainer: trainer._id,
            member: memberId,
            status: "Active"
        });

        if (!assignment) {
            return res.status(403).json({
                success: false,
                message: "This member is not assigned to you"
            });
        }

        const logs = await FoodLog.find({
            member: memberId
        })
            .populate("member", "name email phone")
            .populate("nutritionPlan")
            .sort({ logDate: -1 });

        return res.status(200).json({
            success: true,
            count: logs.length,
            data: logs
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    saveFoodLog,
    getMyFoodLogs,
    getMemberFoodLogs
};
