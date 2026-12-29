
const mongoose = require("mongoose");
const Notification = require("../models/notification");
const User = require("../models/user");

const {
    createBulkNotifications
} = require("../services/notificationService");

// =====================================
// GET MY NOTIFICATIONS
// =====================================

const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user._id
        })
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            isRead: false
        });

        return res.status(200).json({
            success: true,
            count: notifications.length,
            unreadCount,
            notifications
        });

    } catch (error) {
        console.error("Get notifications error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch notifications."
        });
    }
};

// =====================================
// GET UNREAD NOTIFICATION COUNT
// =====================================

const getUnreadNotificationCount = async (req, res) => {
    try {
        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            isRead: false
        });

        return res.status(200).json({
            success: true,
            unreadCount
        });

    } catch (error) {
        console.error("Unread notification count error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch unread notification count."
        });
    }
};

// =====================================
// MARK SINGLE NOTIFICATION AS READ
// =====================================

const markNotificationAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: notificationId,
                recipient: req.user._id
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });

    } catch (error) {
        console.error("Mark notification as read error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });
    }
};

// =====================================
// MARK ALL NOTIFICATIONS AS READ
// =====================================

const markAllNotificationsAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                recipient: req.user._id,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read."
        });

    } catch (error) {
        console.error("Mark all notifications as read error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
};

// =====================================
// ADMIN: SEND NOTIFICATION
// =====================================

const sendAdminNotification = async (req, res) => {
    try {
        const {
            title,
            message,
            audience,
            recipientIds
        } = req.body;

        // Validate title
        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Title is required and must not exceed 100 characters."
            });
        }

        // Validate message
        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Message is required and must not exceed 500 characters."
            });
        }

        // Validate audience
        const allowedAudiences = [
            "all",
            "selected",
            "individual"
        ];

        if (!allowedAudiences.includes(audience)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification audience."
            });
        }

        let recipients = [];

        // Send to all active members
        if (audience === "all") {
            recipients = await User.find({
                role: "member",
                isActive: true
            })
                .select("_id")
                .lean();
        }

        // Send to selected or individual members
        else {
            if (
                !Array.isArray(recipientIds) ||
                recipientIds.length === 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "At least one recipient is required."
                });
            }

            if (
                audience === "individual" &&
                recipientIds.length !== 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Individual notifications require exactly one recipient."
                });
            }

            if (
                audience === "selected" &&
                recipientIds.length > 500
            ) {
                return res.status(400).json({
                    success: false,
                    message: "You can select a maximum of 500 members at once."
                });
            }

            // Validate recipient IDs
            const validIds = recipientIds.every(
                (id) =>
                    typeof id === "string" &&
                    /^[a-f\d]{24}$/i.test(id)
            );

            if (!validIds) {
                return res.status(400).json({
                    success: false,
                    message: "One or more recipient IDs are invalid."
                });
            }

            // Prevent duplicate recipients
            const uniqueIds = [...new Set(recipientIds)];

            if (uniqueIds.length !== recipientIds.length) {
                return res.status(400).json({
                    success: false,
                    message: "Duplicate recipients are not allowed."
                });
            }

            recipients = await User.find({
                _id: { $in: uniqueIds },
                role: "member",
                isActive: true
            })
                .select("_id")
                .lean();

            // Reject invalid, inactive or non-member accounts
            if (recipients.length !== uniqueIds.length) {
                return res.status(400).json({
                    success: false,
                    message: "One or more selected recipients are invalid, inactive or not members."
                });
            }
        }

        if (recipients.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No active members found."
            });
        }

        // Prepare notifications
        const notifications = recipients.map((user) => ({
            recipient: user._id,
            type: "admin_announcement",
            title: title.trim(),
            message: message.trim(),
            relatedId: null,
            isRead: false
        }));

        // Save notifications
        const createdNotifications =
            await createBulkNotifications(notifications);

        return res.status(201).json({
            success: true,
            message: "Notification sent successfully.",
            recipientCount: createdNotifications.length
        });

    } catch (error) {
        console.error("Send admin notification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send notification."
        });
    }
};

// =====================================
// ADMIN: NOTIFICATION HISTORY
// =====================================

const getAdminNotificationHistory = async (req, res) => {
    try {
        const notifications = await Notification.find({
            type: "admin_announcement"
        })
            .populate("recipient", "name email")
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        return res.status(200).json({
            success: true,
            count: notifications.length,
            notifications
        });

    } catch (error) {
        console.error("Admin notification history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch notification history."
        });
    }
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    sendAdminNotification,
    getAdminNotificationHistory
};
