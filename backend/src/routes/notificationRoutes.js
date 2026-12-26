
const express = require("express");

const {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    sendAdminNotification,
    getAdminNotificationHistory
} = require("../controllers/notificationController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// All notification routes require authentication
router.use(protect);

// Member / authenticated user routes
router.get("/my", getMyNotifications);
router.get("/unread-count", getUnreadNotificationCount);
router.patch("/read-all", markAllNotificationsAsRead);
router.patch("/:notificationId/read", markNotificationAsRead);

// Admin-only routes
router.post(
    "/admin/send",
    authorize("admin"),
    sendAdminNotification
);

router.get(
    "/admin/history",
    authorize("admin"),
    getAdminNotificationHistory
);

module.exports = router;
