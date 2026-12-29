
import { apiRequest } from "@/services/api";

// =====================================
// TYPES
// =====================================

export type NotificationType =
  | "workout_assigned"
  | "nutrition_assigned"
  | "nutrition_updated"
  | "attendance_check_in"
  | "attendance_check_out"
  | "membership_assigned"
  | "membership_renewed"
  | "membership_cancelled"
  | "membership_expiring"
  | "membership_expired"
  | "admin_announcement";

export interface GymNotification {
  _id: string;
  recipient: string | {
    _id: string;
    name: string;
    email: string;
  };
  type: NotificationType;
  title: string;
  message: string;
  relatedId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NotificationAudience =
  | "all"
  | "selected"
  | "individual";

export interface SendAdminNotificationPayload {
  title: string;
  message: string;
  audience: NotificationAudience;
  recipientIds?: string[];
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

export interface AdminNotificationResponse {
  success: boolean;
  message: string;
  recipientCount: number;
}

export interface AdminNotificationHistoryResponse {
  success: boolean;
  count: number;
  notifications: GymNotification[];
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

// =====================================
// ADMIN: SEND NOTIFICATION
// =====================================

export function sendAdminNotification(
  payload: SendAdminNotificationPayload
) {
  return apiRequest<AdminNotificationResponse>(
    "/notifications/admin/send",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

// =====================================
// ADMIN: GET NOTIFICATION HISTORY
// =====================================

export function getAdminNotificationHistory() {
  return apiRequest<AdminNotificationHistoryResponse>(
    "/notifications/admin/history"
  );
}
