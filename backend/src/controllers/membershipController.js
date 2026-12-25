
const Membership = require("../models/membership");
const MembershipPlan = require("../models/membershipPlan");
const User = require("../models/user");

// Helper: Check and update membership expiry status
const updateExpiryStatus = async (membership) => {
    if (
        membership.status === "Active" &&
        new Date(membership.endDate) < new Date()
    ) {
        membership.status = "Expired";
        await membership.save();
    }

    return membership;
};

// Assign a membership plan to a member
const assignMembership = async (req, res) => {
    try {
        const { memberId, planId } = req.body;

        // Validate member
        const member = await User.findById(memberId);

        if (!member || member.role !== "member") {
            return res.status(404).json({
                success: false,
                message: "Member not found"
            });
        }

        // Validate membership plan
        const plan = await MembershipPlan.findById(planId);

        if (!plan || plan.status !== "Active") {
            return res.status(404).json({
                success: false,
                message: "Active membership plan not found"
            });
        }

        // Update expired memberships before checking active membership
        const existingMemberships = await Membership.find({
            member: memberId,
            status: "Active"
        });

        for (const membership of existingMemberships) {
            await updateExpiryStatus(membership);
        }

        // Prevent overlapping active memberships
        const activeMembership = await Membership.findOne({
            member: memberId,
            status: "Active"
        });

        if (activeMembership) {
            return res.status(409).json({
                success: false,
                message: "Member already has an active membership"
            });
        }

        // Calculate membership expiry date
        const startDate = new Date();
        const endDate = new Date(startDate);

        endDate.setDate(endDate.getDate() + plan.durationDays);

        // Create membership
        const membership = await Membership.create({
            member: memberId,
            plan: planId,
            startDate,
            endDate
        });

        res.status(201).json({
            success: true,
            message: "Membership assigned successfully",
            membership
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get all memberships
const getAllMemberships = async (req, res) => {
    try {
        const memberships = await Membership.find()
            .populate("member", "name email phone")
            .populate("plan", "name durationDays price")
            .sort({ createdAt: -1 });

        // Automatically mark expired memberships
        for (const membership of memberships) {
            await updateExpiryStatus(membership);
        }

        res.status(200).json({
            success: true,
            count: memberships.length,
            memberships
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const mongoose = require("mongoose");

// Get memberships of one member
const getMemberMemberships = async (req, res) => {
    try {
        const { memberId } = req.params;

        // Validate member ID
        if (!mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID"
            });
        }

        // Members can only access their own memberships
        if (
            req.user.role === "member" &&
            req.user._id.toString() !== memberId
        ) {
            return res.status(403).json({
                success: false,
                message: "You can only view your own memberships"
            });
        }

        // Only admin and member are allowed
        if (!["admin", "member"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to view memberships"
            });
        }

        const memberships = await Membership.find({
            member: memberId
        })
            .populate("plan", "name durationDays price")
            .sort({ createdAt: -1 });

        for (const membership of memberships) {
            await updateExpiryStatus(membership);
        }

        res.status(200).json({
            success: true,
            count: memberships.length,
            memberships
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Renew an existing membership
const renewMembership = async (req, res) => {
    try {
        const membership = await Membership.findById(req.params.id);

        if (!membership) {
            return res.status(404).json({
                success: false,
                message: "Membership not found"
            });
        }

        if (membership.status === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled membership cannot be renewed"
            });
        }

        const plan = await MembershipPlan.findById(membership.plan);

        if (!plan || plan.status !== "Active") {
            return res.status(400).json({
                success: false,
                message: "Membership plan is unavailable"
            });
        }

        const now = new Date();
        const previousEndDate = new Date(membership.endDate);

        // If expired, renew from today; otherwise extend current expiry
        const newStartDate =
            previousEndDate > now ? previousEndDate : now;

        const newEndDate = new Date(newStartDate);
        newEndDate.setDate(newEndDate.getDate() + plan.durationDays);

        // Save renewal history
        membership.renewalHistory.push({
            renewedAt: now,
            previousEndDate,
            newEndDate
        });

        membership.startDate =
            membership.startDate || now;

        membership.endDate = newEndDate;
        membership.status = "Active";

        await membership.save();

        res.status(200).json({
            success: true,
            message: "Membership renewed successfully",
            membership
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Cancel membership
const cancelMembership = async (req, res) => {
    try {
        const membership = await Membership.findById(req.params.id);

        if (!membership) {
            return res.status(404).json({
                success: false,
                message: "Membership not found"
            });
        }

        membership.status = "Cancelled";
        await membership.save();

        res.status(200).json({
            success: true,
            message: "Membership cancelled successfully",
            membership
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    assignMembership,
    getAllMemberships,
    getMemberMemberships,
    renewMembership,
    cancelMembership
};
