
const mongoose = require("mongoose");

const Membership = require("../models/membership");
const MembershipPlan = require("../models/membershipPlan");
const User = require("../models/user");

const {
    createNotification
} = require("../services/notificationService");

const sendEmail = require("../services/emailService");

// =====================================
// MEMBERSHIP NOTIFICATION + EMAIL
// =====================================

const notifyMembershipEvent = async ({
    member,
    membership,
    type,
    title,
    message,
    emailSubject,
    emailMessage
}) => {
    // In-app notification
    try {
        await createNotification({
            recipient: member._id,
            type,
            title,
            message,
            relatedId: membership._id
        });
    } catch (error) {
        console.error(
            "Membership in-app notification error:",
            error.message
        );
    }

    // Email notification
    try {
        if (member.email) {
            await sendEmail({
                to: member.email,
                subject: emailSubject,
                text: emailMessage
            });
        }
    } catch (error) {
        console.error(
            "Membership email notification error:",
            error.message
        );
    }
};

// =====================================
// HELPER: CHECK MEMBERSHIP EXPIRY
// =====================================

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

// =====================================
// ASSIGN MEMBERSHIP
// =====================================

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

        // Update expired memberships
        const existingMemberships = await Membership.find({
            member: memberId,
            status: "Active"
        });

        for (const existing of existingMemberships) {
            await updateExpiryStatus(existing);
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

        // Calculate dates
        const startDate = new Date();
        const endDate = new Date(startDate);

        endDate.setDate(
            endDate.getDate() + plan.durationDays
        );

        // Create membership
        const membership = await Membership.create({
            member: memberId,
            plan: planId,
            startDate,
            endDate
        });

        // Send notifications
        const formattedStartDate = startDate.toLocaleDateString("en-PK");
        const formattedEndDate = endDate.toLocaleDateString("en-PK");

        await notifyMembershipEvent({
            member,
            plan,
            membership,
            type: "membership_assigned",
            title: "Membership Activated",
            message: `Your ${plan.name} membership has been activated successfully.`,
            emailSubject: "Your GymFlow Membership Is Activated!",
            emailMessage:
                `Hello ${member.name},\n\n` +
                `Welcome to GymFlow!\n\n` +
                `Your membership has been successfully activated.\n\n` +
                `Membership Plan: ${plan.name}\n` +
                `Start Date: ${formattedStartDate}\n` +
                `Expiry Date: ${formattedEndDate}\n` +
                `Status: Active\n\n` +
                `Thank you for choosing GymFlow!`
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

// =====================================
// GET ALL MEMBERSHIPS
// =====================================

const getAllMemberships = async (req, res) => {
    try {
        const memberships = await Membership.find()
            .populate("member", "name email phone")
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

// =====================================
// GET MEMBER MEMBERSHIPS
// =====================================

const getMemberMemberships = async (req, res) => {
    try {
        const { memberId } = req.params;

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

// =====================================
// RENEW MEMBERSHIP
// =====================================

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

        const plan = await MembershipPlan.findById(
            membership.plan
        );

        if (!plan || plan.status !== "Active") {
            return res.status(400).json({
                success: false,
                message: "Membership plan is unavailable"
            });
        }

        const member = await User.findById(membership.member);

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Membership member not found"
            });
        }

        const now = new Date();
        const previousEndDate = new Date(membership.endDate);

        const newStartDate =
            previousEndDate > now ? previousEndDate : now;

        const newEndDate = new Date(newStartDate);

        newEndDate.setDate(
            newEndDate.getDate() + plan.durationDays
        );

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

        // Reset expiry tracking after renewal
        membership.expiryReminderEmailSent = false;
        membership.expiryReminderNotificationSent = false;
        membership.expiryEmailSent = false;
        membership.expiryNotificationSent = false;
        membership.expiryNotificationSentAt = null;

        await membership.save();

        // Send notifications
        const formattedEndDate =
            newEndDate.toLocaleDateString("en-PK");

        await notifyMembershipEvent({
            member,
            plan,
            membership,
            type: "membership_renewed",
            title: "Membership Renewed",
            message: `Your ${plan.name} membership has been renewed successfully.`,
            emailSubject: "Your GymFlow Membership Has Been Renewed!",
            emailMessage:
                `Hello ${member.name},\n\n` +
                `Your GymFlow membership has been successfully renewed.\n\n` +
                `Membership Plan: ${plan.name}\n` +
                `New Expiry Date: ${formattedEndDate}\n` +
                `Status: Active\n\n` +
                `Thank you for staying with GymFlow!`
        });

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

// =====================================
// CANCEL MEMBERSHIP
// =====================================

const cancelMembership = async (req, res) => {
    try {
        const membership = await Membership.findById(
            req.params.id
        );

        if (!membership) {
            return res.status(404).json({
                success: false,
                message: "Membership not found"
            });
        }

        const member = await User.findById(membership.member);

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Membership member not found"
            });
        }

        const plan = await MembershipPlan.findById(
            membership.plan
        );

        membership.status = "Cancelled";

        await membership.save();

        // Send notifications
        await notifyMembershipEvent({
            member,
            plan,
            membership,
            type: "membership_cancelled",
            title: "Membership Cancelled",
            message: `Your ${plan?.name || "GymFlow"} membership has been cancelled.`,
            emailSubject: "Your GymFlow Membership Has Been Cancelled",
            emailMessage:
                `Hello ${member.name},\n\n` +
                `Your GymFlow membership has been cancelled.\n\n` +
                `Membership Plan: ${plan?.name || "GymFlow Membership"}\n` +
                `Status: Cancelled\n\n` +
                `If you have questions, please contact GymFlow administration.`
        });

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

// =====================================
// EXPORTS
// =====================================

module.exports = {
    assignMembership,
    getAllMemberships,
    getMemberMemberships,
    renewMembership,
    cancelMembership
};
