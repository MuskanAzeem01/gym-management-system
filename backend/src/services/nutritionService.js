
const NutritionPlan = require("../models/nutritionPlan");
const FoodLog = require("../models/foodLog");

// Create a nutrition plan
const createPlan = async (data) => {
    return await NutritionPlan.create(data);
};

// Get plans created by a trainer
const getTrainerPlans = async (trainerId) => {
    return await NutritionPlan.find({ trainer: trainerId })
        .populate("trainer", "fullName email")
        .populate("member", "name email phone")
        .sort({ createdAt: -1 });
};

// Get plans assigned to a member
const getMemberPlans = async (memberId) => {
    return await NutritionPlan.find({ member: memberId })
        .populate("trainer", "fullName email")
        .sort({ createdAt: -1 });
};

// Get one plan
const getPlanById = async (id) => {
    return await NutritionPlan.findById(id)
        .populate("trainer", "fullName email")
        .populate("member", "name email phone");
};

// Update a nutrition plan
const updatePlan = async (id, data) => {
    return await NutritionPlan.findByIdAndUpdate(
        id,
        data,
        {
            new: true,
            runValidators: true
        }
    )
        .populate("trainer", "fullName email")
        .populate("member", "name email phone");
};

// Save or update a member's daily food log
const saveFoodLog = async (data) => {
    return await FoodLog.findOneAndUpdate(
        {
            member: data.member,
            logDate: data.logDate
        },
        {
            $set: {
                meals: data.meals,
                notes: data.notes || "",
                nutritionPlan: data.nutritionPlan || null
            },
            $setOnInsert: {
                member: data.member,
                logDate: data.logDate
            }
        },
        {
            new: true,
            upsert: true,
            runValidators: true
        }
    );
};

// Get food logs of a member
const getMemberFoodLogs = async (memberId) => {
    return await FoodLog.find({ member: memberId })
        .populate("member", "name email")
        .populate("nutritionPlan")
        .sort({ logDate: -1 });
};

module.exports = {
    createPlan,
    getTrainerPlans,
    getMemberPlans,
    getPlanById,
    updatePlan,
    saveFoodLog,
    getMemberFoodLogs
};
