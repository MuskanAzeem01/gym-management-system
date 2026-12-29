
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type GymNotification,
} from "@/services/notificationService";

export default function NotificationsPage() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<GymNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      setError("");
      const response = await getMyNotifications();

      setNotifications(response.notifications);
      setUnreadCount(response.unreadCount);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadNotifications();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadNotifications]);

  const handleMarkAsRead = async (notificationId: string) => {
    if (markingId || markingAll) return;

    const selected = notifications.find(
      (notification) => notification._id === notificationId
    );

    if (!selected || selected.isRead) return;

    setMarkingId(notificationId);
    setError("");

    try {
      await markNotificationAsRead(notificationId);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? {
                ...notification,
                isRead: true,
                readAt: new Date().toISOString(),
              }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update notification."
      );
    } finally {
      setMarkingId(null);
    }
  };

  const handleOpenNotification = async (
    notification: GymNotification
  ) => {
    if (
      notification.type !== "nutrition_assigned" &&
      notification.type !== "nutrition_updated"
    ) {
      return;
    }

    if (!notification.isRead) {
      try {
        await markNotificationAsRead(notification._id);

        setNotifications((previous) =>
          previous.map((item) =>
            item._id === notification._id
              ? {
                  ...item,
                  isRead: true,
                  readAt: new Date().toISOString(),
                }
              : item
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to update notification."
        );
        return;
      }
    }

    router.push("/dashboard/nutrition");
  };

  const handleMarkAllAsRead = async () => {
    if (markingAll || markingId || unreadCount === 0) return;

    setMarkingAll(true);
    setError("");

    try {
      await markAllNotificationsAsRead();

      const readAt = new Date().toISOString();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
          readAt: notification.readAt || readAt,
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const getNotificationIcon = (type: GymNotification["type"]) => {
    switch (type) {
      case "workout_assigned":
        return "🏋️";
      case "nutrition_assigned":
        return "🥗";
      case "nutrition_updated":
        return "🍎";
      case "attendance_check_in":
        return "✓";
      case "attendance_check_out":
        return "↗";
      case "membership_assigned":
        return "🎫";
      case "membership_renewed":
        return "🔄";
      case "membership_cancelled":
        return "✕";
      case "membership_expiring":
        return "⏳";
      case "membership_expired":
        return "⚠️";
      case "admin_announcement":
        return "📢";
      default:
        return "🔔";
    }
  };

  const getNotificationLabel = (type: GymNotification["type"]) => {
    switch (type) {
      case "workout_assigned":
        return "Workout";
      case "nutrition_assigned":
        return "Nutrition Plan Assigned";
      case "nutrition_updated":
        return "Nutrition Plan Updated";
      case "attendance_check_in":
        return "Check-in";
      case "attendance_check_out":
        return "Check-out";
      case "membership_assigned":
        return "Membership Assigned";
      case "membership_renewed":
        return "Membership Renewed";
      case "membership_cancelled":
        return "Membership Cancelled";
      case "membership_expiring":
        return "Expiry Reminder";
      case "membership_expired":
        return "Membership Expired";
      case "admin_announcement":
        return "Announcement";
      default:
        return "Notification";
    }
  };

  const getNotificationColor = (type: GymNotification["type"]) => {
    switch (type) {
      case "attendance_check_in":
        return "bg-emerald-500/10 text-emerald-400";
      case "attendance_check_out":
        return "bg-violet-500/10 text-violet-400";
      case "nutrition_assigned":
      case "nutrition_updated":
        return "bg-lime-500/10 text-lime-400";
      case "membership_expiring":
        return "bg-amber-500/10 text-amber-400";
      case "membership_expired":
      case "membership_cancelled":
        return "bg-red-500/10 text-red-400";
      case "membership_renewed":
      case "membership_assigned":
        return "bg-emerald-500/10 text-emerald-400";
      default:
        return "bg-primary/10 text-primary";
    }
  };

  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return new Intl.DateTimeFormat("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(parsedDate);
  };

  return (
    <main className="min-h-screen bg-background px-4 py-7 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center gap-4 border-b border-border pb-6">
          <Link
            href="/dashboard"
            aria-label="Back to dashboard"
            title="Back"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-xl transition hover:border-primary hover:bg-primary/10 hover:text-primary"
          >
            ←
          </Link>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-primary">
              GYMFLOW
            </p>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">
              Notifications
            </h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Your latest updates and activities.
            </p>
          </div>

          {unreadCount > 0 && (
            <div className="hidden rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary sm:block">
              {unreadCount} unread
            </div>
          )}
        </header>

        <section className="mt-7 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-medium text-muted sm:text-sm">
              Total notifications
            </p>
            <p className="mt-2 text-3xl font-black tabular-nums">
              {notifications.length}
            </p>
          </div>

          <div className="rounded-2xl border border-primary/20 bg-primary/6 p-5">
            <p className="text-xs font-medium text-muted sm:text-sm">
              Unread notifications
            </p>
            <p className="mt-2 text-3xl font-black tabular-nums text-primary">
              {unreadCount}
            </p>
          </div>
        </section>

        <section className="mt-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold sm:text-xl">
                All Notifications
              </h2>
              <p className="mt-1 text-xs text-muted sm:text-sm">
                Your workout, nutrition, attendance and membership updates.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => void loadNotifications()}
                disabled={loading}
                aria-label="Refresh notifications"
                title="Refresh"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-lg text-muted transition hover:border-primary hover:text-primary disabled:opacity-40"
              >
                ↻
              </button>

              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  disabled={markingAll || markingId !== null}
                  className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-xs font-bold text-primary transition hover:bg-primary/20 disabled:opacity-40 sm:px-4"
                >
                  {markingAll ? "Updating..." : "Mark all as read"}
                </button>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-5 py-20">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary" />
              <p className="mt-4 text-sm text-muted">
                Loading notifications...
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface px-5 py-20 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-3xl">
                🔔
              </div>

              <h3 className="mt-5 text-lg font-bold">
                You&apos;re all caught up!
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                New workout assignments, nutrition plans, attendance and
                membership updates will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => {
                const isNutritionNotification =
                  notification.type === "nutrition_assigned" ||
                  notification.type === "nutrition_updated";

                return (
                  <article
                    key={notification._id}
                    onClick={() => {
                      if (isNutritionNotification) {
                        void handleOpenNotification(notification);
                      }
                    }}
                    onKeyDown={(event) => {
                      if (
                        isNutritionNotification &&
                        (event.key === "Enter" || event.key === " ")
                      ) {
                        event.preventDefault();
                        void handleOpenNotification(notification);
                      }
                    }}
                    role={isNutritionNotification ? "link" : undefined}
                    tabIndex={isNutritionNotification ? 0 : undefined}
                    aria-label={
                      isNutritionNotification
                        ? `${notification.title}. Open My Nutrition`
                        : undefined
                    }
                    className={`relative overflow-hidden rounded-2xl border p-4 transition duration-200 sm:p-5 ${
                      notification.isRead
                        ? "border-border bg-surface"
                        : "border-primary/30 bg-surface shadow-md shadow-primary/4"
                    } ${
                      isNutritionNotification
                        ? "cursor-pointer hover:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary"
                        : ""
                    }`}
                  >
                    {!notification.isRead && (
                      <span className="absolute bottom-0 left-0 top-0 w-1 bg-primary" />
                    )}

                    <div className="flex items-start gap-4">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl ${getNotificationColor(
                          notification.type
                        )}`}
                      >
                        {getNotificationIcon(notification.type)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <h3
                            className={`text-sm leading-6 sm:text-base ${
                              notification.isRead
                                ? "font-medium text-foreground"
                                : "font-extrabold text-foreground"
                            }`}
                          >
                            {notification.title}
                          </h3>

                          {!notification.isRead && (
                            <span
                              className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
                              title="Unread"
                            />
                          )}
                        </div>

                        <p
                          className={`mt-1.5 text-sm leading-6 ${
                            notification.isRead
                              ? "font-normal text-muted"
                              : "font-semibold text-foreground/90"
                          }`}
                        >
                          {notification.message}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                            <span>
                              {getNotificationLabel(notification.type)}
                            </span>
                            <span className="text-border">•</span>
                            <span>{formatDate(notification.createdAt)}</span>
                          </div>

                          {isNutritionNotification && (
                            <span className="text-xs font-bold text-primary">
                              View nutrition plan →
                            </span>
                          )}

                          {!notification.isRead && (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                void handleMarkAsRead(notification._id);
                              }}
                              disabled={
                                markingId !== null || markingAll
                              }
                              className="text-xs font-bold text-primary transition hover:text-orange-300 disabled:opacity-40"
                            >
                              {markingId === notification._id
                                ? "Updating..."
                                : "Mark as read"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs text-muted">
          © {2026} GYMFLOW. Member Portal.
        </footer>
      </div>
    </main>
  );
}
