const Notification = require("../models/notification");

// =====================================
// CREATE SINGLE NOTIFICATION
// =====================================

const createNotification = async ({
    recipient,
    type,
    title,
    message,
    relatedId = null
}) => {
    return Notification.create({
        recipient,
        type,
        title,
        message,
        relatedId
    });
};

// =====================================
// CREATE MULTIPLE NOTIFICATIONS
// =====================================

const createBulkNotifications = async (notifications) => {
    if (!Array.isArray(notifications) || notifications.length === 0) {
        return [];
    }

    return Notification.insertMany(notifications, {
        ordered: true
    });
};

module.exports = {
    createNotification,
    createBulkNotifications
};