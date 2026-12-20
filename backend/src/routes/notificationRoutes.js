
const express = require("express");

const {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require("../controllers/notificationController");

const {
    protect
} = require("../middleware/authMiddleware");

const router = express.Router();

// All notification routes require authentication
router.use(protect);

// Get notification history
router.get(
    "/my",
    getMyNotifications
);

// Get unread notification count
router.get(
    "/unread-count",
    getUnreadNotificationCount
);

// Mark all notifications as read
router.patch(
    "/read-all",
    markAllNotificationsAsRead
);

// Mark a single notification as read
router.patch(
    "/:notificationId/read",
    markNotificationAsRead
);

module.exports = router;
