
import { apiRequest } from "@/services/api";

// =====================================
// TYPES
// =====================================

export type NotificationType =
  | "workout_assigned"
  | "attendance_check_in"
  | "attendance_check_out";

export interface GymNotification {
  _id: string;
  recipient: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// =====================================
// RESPONSE TYPES
// =====================================

export interface NotificationsResponse {
  success: boolean;
  count: number;
  unreadCount: number;
  notifications: GymNotification[];
}

export interface UnreadCountResponse {
  success: boolean;
  unreadCount: number;
}

export interface NotificationMutationResponse {
  success: boolean;
  message: string;
  notification?: GymNotification;
}

// =====================================
// GET MY NOTIFICATIONS
// =====================================

export function getMyNotifications() {
  return apiRequest<NotificationsResponse>(
    "/notifications/my"
  );
}

// =====================================
// GET UNREAD NOTIFICATION COUNT
// =====================================

export function getUnreadNotificationCount() {
  return apiRequest<UnreadCountResponse>(
    "/notifications/unread-count"
  );
}

// =====================================
// MARK SINGLE NOTIFICATION AS READ
// =====================================

export function markNotificationAsRead(
  notificationId: string
) {
  return apiRequest<NotificationMutationResponse>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: "PATCH",
    }
  );
}

// =====================================
// MARK ALL NOTIFICATIONS AS READ
// =====================================

export function markAllNotificationsAsRead() {
  return apiRequest<NotificationMutationResponse>(
    "/notifications/read-all",
    {
      method: "PATCH",
    }
  );
}
