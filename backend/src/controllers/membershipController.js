
const mongoose = require("mongoose");

const Membership = require("../models/membership");
const MembershipPlan = require("../models/membershipPlan");
const User = require("../models/user");
const Payment = require("../models/payment");
const MembershipUpgrade = require("../models/membershipUpgrade");
const MembershipRenewal = require("../models/membershipRenewal");

const { createNotification } = require("../services/notificationService");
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
    try {
        await createNotification({
            recipient: member._id,
            type,
            title,
            message,
            relatedId: membership._id
        });
    } catch (error) {
        console.error("Membership notification error:", error.message);
    }

    try {
        if (member.email) {
            await sendEmail({
                to: member.email,
                subject: emailSubject,
                text: emailMessage
            });
        }
    } catch (error) {
        console.error("Membership email error:", error.message);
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
    const { memberId, planId } = req.body;

    if (
        !mongoose.Types.ObjectId.isValid(memberId) ||
        !mongoose.Types.ObjectId.isValid(planId)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid member or membership plan ID."
        });
    }

    const session = await mongoose.startSession();

    try {
        let createdMembership;
        let createdPayment;

        await session.withTransaction(async () => {
            const member = await User.findOne({
                _id: memberId,
                role: "member",
                isActive: true
            }).session(session);

            if (!member) {
                throw new Error("Active member account not found.");
            }

            const plan = await MembershipPlan.findOne({
                _id: planId,
                status: "Active"
            }).session(session);

            if (!plan) {
                throw new Error("Selected membership plan is not active.");
            }

            if (
                !Number.isFinite(Number(plan.price)) ||
                Number(plan.price) <= 0 ||
                !Number.isInteger(Number(plan.durationDays)) ||
                Number(plan.durationDays) < 1
            ) {
                throw new Error("Membership plan has invalid price or duration.");
            }

            const existingActive = await Membership.findOne({
                member: memberId,
                status: "Active"
            }).session(session);

            if (existingActive) {
                throw new Error("This member already has an active membership.");
            }

            const existingPending = await Membership.findOne({
                member: memberId,
                status: "Pending"
            }).session(session);

            if (existingPending) {
                throw new Error(
                    "This member already has a pending membership payment."
                );
            }

            const now = new Date();

            const provisionalEndDate = new Date(now);
            provisionalEndDate.setDate(
                provisionalEndDate.getDate() + Number(plan.durationDays)
            );

            const [membership] = await Membership.create(
                [{
                    member: memberId,
                    plan: planId,
                    startDate: now,
                    endDate: provisionalEndDate,
                    status: "Pending"
                }],
                { session }
            );

            const [payment] = await Payment.create(
                [{
                    member: memberId,
                    membership: membership._id,
                    paymentType: "Membership",
                    totalAmount: Number(plan.price),
                    discount: 0,
                    finalAmount: Number(plan.price),
                    status: "Pending",
                    transactions: [],
                    refunds: []
                }],
                { session }
            );

            createdMembership = membership;
            createdPayment = payment;
        });

        return res.status(201).json({
            success: true,
            message: "Membership created. Full payment is required for activation.",
            data: {
                membership: createdMembership,
                payment: createdPayment
            }
        });

    } catch (error) {
        console.error("Assign membership error:", error);

        return res.status(400).json({
            success: false,
            message: error.message || "Unable to create membership."
        });

    } finally {
        await session.endSession();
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

        return res.status(200).json({
            success: true,
            count: memberships.length,
            memberships
        });

    } catch (error) {
        return res.status(500).json({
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
                message: "You do not have permission"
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

        return res.status(200).json({
            success: true,
            count: memberships.length,
            memberships
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// =====================================
// RENEW MEMBERSHIP
// =====================================

const renewMembership = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid membership ID"
            });
        }

        let createdRenewalId;

        await session.withTransaction(async () => {
            const membership = await Membership.findById(id).session(session);

            if (!membership) {
                throw new Error("Membership not found");
            }

            if (membership.status === "Cancelled") {
                throw new Error("Cancelled membership cannot be renewed");
            }

            const pendingUpgrade = await MembershipUpgrade.findOne({
                membership: membership._id,
                status: "Pending"
            }).session(session);

            if (pendingUpgrade) {
                throw new Error(
                    "Resolve the pending upgrade before renewing"
                );
            }

            const pendingRenewal = await MembershipRenewal.findOne({
                membership: membership._id,
                status: "Pending"
            }).session(session);

            if (pendingRenewal) {
                throw new Error(
                    "A pending renewal already exists for this membership"
                );
            }

            const plan = await MembershipPlan.findOne({
                _id: membership.plan,
                status: "Active"
            }).session(session);

            if (!plan) {
                throw new Error("Membership plan is unavailable");
            }

            if (
                !Number.isFinite(plan.price) ||
                plan.price <= 0 ||
                !Number.isInteger(plan.durationDays) ||
                plan.durationDays < 1
            ) {
                throw new Error("Membership plan price or duration is invalid");
            }

            const member = await User.findById(
                membership.member
            ).session(session);

            if (!member || member.role !== "member") {
                throw new Error("Membership member not found");
            }

            const amount = Number(Number(plan.price).toFixed(2));

            const [renewal] = await MembershipRenewal.create(
                [{
                    member: membership.member,
                    membership: membership._id,
                    plan: plan._id,
                    amount,
                    durationDays: plan.durationDays,
                    originalEndDate: membership.endDate,
                    status: "Pending"
                }],
                { session }
            );

            const [payment] = await Payment.create(
                [{
                    member: membership.member,
                    membership: membership._id,
                    paymentType: "Renewal",
                    renewalRequest: renewal._id,
                    totalAmount: amount,
                    discount: 0,
                    finalAmount: amount,
                    status: "Pending",
                    transactions: [],
                    refunds: []
                }],
                { session }
            );

            renewal.payment = payment._id;
            await renewal.save({ session });

            createdRenewalId = renewal._id;
        });

        const result = await MembershipRenewal.findById(createdRenewalId)
            .populate("member", "name email")
            .populate("plan", "name price durationDays")
            .populate("membership", "startDate endDate status")
            .populate("payment");

        return res.status(201).json({
            success: true,
            message:
                "Renewal payment created. Record the full payment to renew membership.",
            data: {
                renewal: result,
                payment: result.payment
            }
        });

    } catch (error) {
        console.error("Membership renewal request error:", error);

        return res.status(error.code === 11000 ? 409 : 400).json({
            success: false,
            message: error.code === 11000
                ? "A pending renewal already exists for this membership"
                : error.message
        });

    } finally {
        await session.endSession();
    }
};

// =====================================
// CANCEL MEMBERSHIP
// =====================================

const cancelMembership = async (req, res) => {
    try {
        const membership = await Membership.findById(req.params.id);

        if (!membership) {
            return res.status(404).json({
                success: false,
                message: "Membership not found"
            });
        }

        const pendingUpgrade = await MembershipUpgrade.findOne({
            membership: membership._id,
            status: "Pending"
        });

        if (pendingUpgrade) {
            return res.status(409).json({
                success: false,
                message: "Resolve the pending upgrade before cancelling"
            });
        }

        const pendingRenewal = await MembershipRenewal.findOne({
            membership: membership._id,
            status: "Pending"
        });

        if (pendingRenewal) {
            return res.status(409).json({
                success: false,
                message: "Resolve the pending renewal payment before cancelling"
            });
        }

        const member = await User.findById(membership.member);

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Membership member not found"
            });
        }

        const plan = await MembershipPlan.findById(membership.plan);

        membership.status = "Cancelled";

        await membership.save();

        await notifyMembershipEvent({
            member,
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
                `Please contact GymFlow administration if you have questions.`
        });

        return res.status(200).json({
            success: true,
            message: "Membership cancelled successfully",
            membership
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// =====================================
// ADMIN: CREATE MEMBERSHIP UPGRADE
// =====================================

const createMembershipUpgrade = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { newPlanId } = req.body;
        const { id: membershipId } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(membershipId) ||
            !mongoose.Types.ObjectId.isValid(newPlanId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid membership or plan ID"
            });
        }

        let createdUpgradeId;

        await session.withTransaction(async () => {
            const membership = await Membership.findById(
                membershipId
            ).session(session);

            if (!membership) {
                throw new Error("Membership not found");
            }

            if (
                membership.status !== "Active" ||
                new Date(membership.endDate) <= new Date()
            ) {
                throw new Error("Only active memberships can be upgraded");
            }

            const pendingRenewal = await MembershipRenewal.findOne({
                membership: membership._id,
                status: "Pending"
            }).session(session);

            if (pendingRenewal) {
                throw new Error(
                    "Resolve the pending renewal before upgrading"
                );
            }

            const pendingUpgrade = await MembershipUpgrade.findOne({
                membership: membership._id,
                status: "Pending"
            }).session(session);

            if (pendingUpgrade) {
                throw new Error("A pending upgrade already exists");
            }

            const [oldPlan, newPlan] = await Promise.all([
                MembershipPlan.findById(membership.plan).session(session),
                MembershipPlan.findOne({
                    _id: newPlanId,
                    status: "Active"
                }).session(session)
            ]);

            if (!oldPlan || !newPlan) {
                throw new Error("Current or selected plan is unavailable");
            }

            if (oldPlan._id.toString() === newPlan._id.toString()) {
                throw new Error("Member already has this plan");
            }

            if (
                !Number.isFinite(oldPlan.price) ||
                !Number.isFinite(newPlan.price) ||
                !Number.isFinite(oldPlan.durationDays) ||
                !Number.isFinite(newPlan.durationDays) ||
                oldPlan.durationDays <= 0 ||
                newPlan.durationDays <= 0
            ) {
                throw new Error("Invalid membership plan pricing");
            }

            const now = new Date();
            const originalEndDate = new Date(membership.endDate);

            const remainingDays = Math.ceil(
                (originalEndDate.getTime() - now.getTime()) /
                (1000 * 60 * 60 * 24)
            );

            if (remainingDays <= 0) {
                throw new Error("Membership has expired");
            }

            const oldDailyRate = oldPlan.price / oldPlan.durationDays;
            const newDailyRate = newPlan.price / newPlan.durationDays;

            if (newDailyRate <= oldDailyRate) {
                throw new Error("Only a higher-value plan can be selected");
            }

            const amount = Number(
                ((newDailyRate - oldDailyRate) * remainingDays).toFixed(2)
            );

            if (!Number.isFinite(amount) || amount < 0.01) {
                throw new Error("Calculated upgrade amount is invalid");
            }

            const [upgrade] = await MembershipUpgrade.create(
                [{
                    member: membership.member,
                    membership: membership._id,
                    oldPlan: oldPlan._id,
                    newPlan: newPlan._id,
                    amount,
                    remainingDays,
                    oldDailyRate,
                    newDailyRate,
                    originalEndDate,
                    status: "Pending"
                }],
                { session }
            );

            const [payment] = await Payment.create(
                [{
                    member: membership.member,
                    membership: membership._id,
                    paymentType: "Upgrade",
                    upgradeRequest: upgrade._id,
                    totalAmount: amount,
                    discount: 0,
                    finalAmount: amount,
                    status: "Pending",
                    transactions: [],
                    refunds: []
                }],
                { session }
            );

            upgrade.payment = payment._id;
            await upgrade.save({ session });

            createdUpgradeId = upgrade._id;
        });

        const result = await MembershipUpgrade.findById(createdUpgradeId)
            .populate("member", "name email")
            .populate("oldPlan", "name price durationDays")
            .populate("newPlan", "name price durationDays")
            .populate("membership", "startDate endDate status")
            .populate("payment");

        return res.status(201).json({
            success: true,
            message: "Upgrade created. Record payment to activate the new plan.",
            data: result
        });

    } catch (error) {
        console.error("Admin membership upgrade error:", error);

        return res.status(error.code === 11000 ? 409 : 400).json({
            success: false,
            message: error.code === 11000
                ? "A pending upgrade already exists"
                : error.message
        });

    } finally {
        await session.endSession();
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
    cancelMembership,
    createMembershipUpgrade
};
