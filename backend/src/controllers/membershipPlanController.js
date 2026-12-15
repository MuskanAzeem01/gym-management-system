
const MembershipPlan = require("../models/membershipPlan");
const Membership = require("../models/membership");

// Create a new membership plan
const createPlan = async (req, res) => {
    try {
        const { name, description, durationDays, price, features } = req.body;

        const plan = await MembershipPlan.create({
            name,
            description,
            durationDays,
            price,
            features
        });

        res.status(201).json({
            success: true,
            message: "Membership plan created successfully",
            plan
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get all membership plans
const getAllPlans = async (req, res) => {
    try {
        const plans = await MembershipPlan.find().sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: plans.length,
            plans
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get one membership plan
const getPlanById = async (req, res) => {
    try {
        const plan = await MembershipPlan.findById(req.params.id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Membership plan not found"
            });
        }

        res.status(200).json({
            success: true,
            plan
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Update membership plan
const updatePlan = async (req, res) => {
    try {
        const plan = await MembershipPlan.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Membership plan not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Membership plan updated successfully",
            plan
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Delete membership plan safely
const deletePlan = async (req, res) => {
    try {
        const assignedMembership = await Membership.exists({
            plan: req.params.id
        });

        if (assignedMembership) {
            return res.status(409).json({
                success: false,
                message: "This plan is already assigned. Deactivate it instead."
            });
        }

        const plan = await MembershipPlan.findByIdAndDelete(req.params.id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Membership plan not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Membership plan deleted successfully"
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createPlan,
    getAllPlans,
    getPlanById,
    updatePlan,
    deletePlan
};
