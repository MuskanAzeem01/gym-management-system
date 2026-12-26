
const cron = require("node-cron");
const Membership = require("../models/membership");
const { createNotification } = require("./notificationService");
const sendEmail = require("./emailService");

// Send expiry reminder or expiry notification
const sendExpiryEvent = async ({
    membership,
    member,
    plan,
    type,
    title,
    message,
    emailSubject,
    emailMessage,
    emailFlag,
    notificationFlag
}) => {
    // Send email only if it has not already been sent
    if (!membership[emailFlag]) {
        try {
            await sendEmail({
                to: member.email,
                subject: emailSubject,
                text: emailMessage
            });

            membership[emailFlag] = true;
        } catch (error) {
            console.error(
                `Membership email failed (${type}):`,
                error.message
            );
        }
    }

    // Send in-app notification only if not already sent
    if (!membership[notificationFlag]) {
        try {
            await createNotification({
                recipient: member._id,
                type,
                title,
                message,
                relatedId: membership._id
            });

            membership[notificationFlag] = true;
        } catch (error) {
            console.error(
                `Membership notification failed (${type}):`,
                error.message
            );
        }
    }

    if (type === "membership_expired") {
        membership.expiryNotificationSentAt = new Date();
    }

    await membership.save();
};

// Check memberships that are expiring or expired
const runMembershipExpiryChecks = async () => {
    const now = new Date();

    const reminderLimit = new Date(now);
    reminderLimit.setDate(reminderLimit.getDate() + 7);

    // Find memberships expiring within the next 7 days
    const expiringMemberships = await Membership.find({
        status: "Active",
        endDate: {
            $gt: now,
            $lte: reminderLimit
        }
    })
        .populate("member", "name email")
        .populate("plan", "name");

    for (const membership of expiringMemberships) {
        if (!membership.member || !membership.plan) {
            continue;
        }

        const formattedDate =
            membership.endDate.toLocaleDateString("en-PK");

        await sendExpiryEvent({
            membership,
            member: membership.member,
            plan: membership.plan,
            type: "membership_expiring",
            title: "Membership Expiring Soon",
            message:
                `Your ${membership.plan.name} membership will expire on ${formattedDate}.`,
            emailSubject: "Your GymFlow Membership Is Expiring Soon",
            emailMessage:
                `Hello ${membership.member.name},\n\n` +
                `Your GymFlow membership is expiring soon.\n\n` +
                `Membership Plan: ${membership.plan.name}\n` +
                `Expiry Date: ${formattedDate}\n\n` +
                `Please contact the gym for renewal.`,
            emailFlag: "expiryReminderEmailSent",
            notificationFlag: "expiryReminderNotificationSent"
        });
    }

    // Find memberships that have expired.
    // Include already-Expired records because controllers may update status first.
    const expiredMemberships = await Membership.find({
        status: { $in: ["Active", "Expired"] },
        endDate: { $lte: now },
       $or: [
    { expiryEmailSent: { $ne: true } },
    { expiryNotificationSent: { $ne: true } }
    ]
    })
        .populate("member", "name email")
        .populate("plan", "name");

    for (const membership of expiredMemberships) {
        if (!membership.member || !membership.plan) {
            continue;
        }

        membership.status = "Expired";

        const formattedDate =
            membership.endDate.toLocaleDateString("en-PK");

        await sendExpiryEvent({
            membership,
            member: membership.member,
            plan: membership.plan,
            type: "membership_expired",
            title: "Membership Expired",
            message:
                `Your ${membership.plan.name} membership has expired.`,
            emailSubject: "Your GymFlow Membership Has Expired",
            emailMessage:
                `Hello ${membership.member.name},\n\n` +
                `Your GymFlow membership has expired.\n\n` +
                `Membership Plan: ${membership.plan.name}\n` +
                `Expiry Date: ${formattedDate}\n` +
                `Status: Expired\n\n` +
                `Please contact the gym for renewal.`,
            emailFlag: "expiryEmailSent",
            notificationFlag: "expiryNotificationSent"
        });
    }

    console.log("Membership expiry checks completed.");
};

// Start scheduler
const startMembershipScheduler = () => {
    // Run once when backend starts
    runMembershipExpiryChecks().catch((error) => {
        console.error("Initial membership check failed:", error.message);
    });

    // Run daily at 9:00 AM Pakistan time
    cron.schedule(
        "0 9 * * *",
        () => {
            runMembershipExpiryChecks().catch((error) => {
                console.error("Scheduled membership check failed:", error.message);
            });
        },
        {
            timezone: "Asia/Karachi"
        }
    );

    console.log("Membership scheduler started.");
};

module.exports = {
    startMembershipScheduler,
    runMembershipExpiryChecks
};
