
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import {
  AdminNotificationHistoryResponse,
  GymNotification,
  NotificationAudience,
  getAdminNotificationHistory,
  sendAdminNotification,
} from "@/services/notificationService";

import {
  AdminMember,
  getAllMembers,
} from "@/services/adminService";

const MEMBER_PAGE_SIZE = 50;

type MemberRequestResult = {
  members: AdminMember[];
  totalPages: number;
};

export default function AdminNotificationsPage() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const [audience, setAudience] =
    useState<NotificationAudience>("all");

  const [members, setMembers] = useState<AdminMember[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");

  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState("");

  const [history, setHistory] = useState<GymNotification[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [retryHistory, setRetryHistory] = useState(0);
  const [retryMembers, setRetryMembers] = useState(0);

  const requestKey = JSON.stringify([
    audience,
    retryMembers,
  ]);

  const filteredMembers = useMemo(() => {
    const search = memberSearch.trim().toLowerCase();

    if (!search) return members;

    return members.filter((member) => {
      return (
        member.name.toLowerCase().includes(search) ||
        member.email.toLowerCase().includes(search)
      );
    });
  }, [members, memberSearch]);

  // =====================================
  // LOAD ALL ACTIVE MEMBERS
  // =====================================

  useEffect(() => {
    if (audience === "all") return;

    let cancelled = false;

    const loadMembers = async () => {
      setMembersLoading(true);
      setMembersError("");

      try {
        const firstResponse = await getAllMembers({
          status: "active",
          page: 1,
          limit: MEMBER_PAGE_SIZE,
        });

        const firstMembers = firstResponse.members;

        const remainingPages = Array.from(
          { length: Math.max(0, firstResponse.pagination.totalPages - 1) },
          (_, index) => index + 2
        );

        const remainingResponses = await Promise.all(
          remainingPages.map((page) =>
            getAllMembers({
              status: "active",
              page,
              limit: MEMBER_PAGE_SIZE,
            })
          )
        );

        if (cancelled) return;

        const allMembers = [
          ...firstMembers,
          ...remainingResponses.flatMap(
            (response) => response.members
          ),
        ];

        const uniqueMembers = Array.from(
          new Map(
            allMembers.map((member) => [
              member._id || member.id,
              member,
            ])
          ).values()
        );

        setMembers(uniqueMembers);
        setMembersError("");
      } catch (error) {
        if (cancelled) return;

        setMembers([]);
        setMembersError(
          error instanceof Error
            ? error.message
            : "Unable to load active members."
        );
      } finally {
        if (!cancelled) {
          setMembersLoading(false);
        }
      }
    };

    void loadMembers();

    return () => {
      cancelled = true;
    };
  }, [requestKey, audience, retryMembers]);

  // =====================================
  // LOAD NOTIFICATION HISTORY
  // =====================================

  useEffect(() => {
    let cancelled = false;

    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError("");

      try {
        const response: AdminNotificationHistoryResponse =
          await getAdminNotificationHistory();

        if (cancelled) return;

        setHistory(response.notifications);
      } catch (error) {
        if (cancelled) return;

        setHistoryError(
          error instanceof Error
            ? error.message
            : "Unable to load notification history."
        );
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    };

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [retryHistory]);

  // =====================================
  // MEMBER SELECTION
  // =====================================

  function toggleMember(memberId: string) {
    setSelectedMembers((current) =>
      current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId]
    );
  }

  function selectAllFilteredMembers() {
    const filteredIds = filteredMembers
      .map((member) => member._id || member.id)
      .filter((id): id is string => Boolean(id));

    setSelectedMembers((current) => [
      ...new Set([...current, ...filteredIds]),
    ]);
  }

  function clearSelectedMembers() {
    setSelectedMembers([]);
  }

  function handleAudienceChange(value: NotificationAudience) {
    setAudience(value);
    setSelectedMembers([]);
    setMemberSearch("");
    setErrorMessage("");
    setSuccessMessage("");
  }

  // =====================================
  // SEND NOTIFICATION
  // =====================================

  async function handleSendNotification(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSuccessMessage("");
    setErrorMessage("");

    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (!cleanTitle || !cleanMessage) {
      setErrorMessage("Please enter both title and message.");
      return;
    }

    if (cleanTitle.length > 100) {
      setErrorMessage("Title cannot exceed 100 characters.");
      return;
    }

    if (cleanMessage.length > 500) {
      setErrorMessage("Message cannot exceed 500 characters.");
      return;
    }

    if (
      (audience === "selected" || audience === "individual") &&
      selectedMembers.length === 0
    ) {
      setErrorMessage("Please select at least one member.");
      return;
    }

    if (
      audience === "individual" &&
      selectedMembers.length !== 1
    ) {
      setErrorMessage("Please select exactly one member.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await sendAdminNotification({
        title: cleanTitle,
        message: cleanMessage,
        audience,
        ...(audience !== "all"
          ? { recipientIds: selectedMembers }
          : {}),
      });

      setSuccessMessage(
        response.message ||
          `Notification sent successfully to ${response.recipientCount} member(s).`
      );

      setTitle("");
      setMessage("");
      setSelectedMembers([]);
      setMemberSearch("");
      setAudience("all");

      setRetryHistory((current) => current + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to send notification. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // HELPERS
  // =====================================

  function getRecipient(notification: GymNotification) {
    if (typeof notification.recipient === "string") {
      return {
        name: "Member",
        email: "Member ID: " + notification.recipient,
      };
    }

    return {
      name: notification.recipient.name || "Member",
      email: notification.recipient.email || "—",
    };
  }

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-[#15191f] px-4 py-6 text-[#f4f5f7] sm:px-6 lg:px-9 lg:py-9">
      <div className="mx-auto max-w-[1500px] space-y-7">

        {/* HEADER */}

        <header>
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#f47738]" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f47738]">
              GymFlow Administration
            </p>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Notifications
          </h1>

          <p className="mt-2 text-sm text-[#a5acb7] sm:text-base">
            Send announcements and keep your gym members informed.
          </p>
        </header>

        {/* SUCCESS */}

        {successMessage && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-4 text-sm text-emerald-300"
          >
            <p>{successMessage}</p>

            <button
              type="button"
              onClick={() => setSuccessMessage("")}
              aria-label="Dismiss success message"
            >
              ×
            </button>
          </div>
        )}

        {/* ERROR */}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
          >
            <p>{errorMessage}</p>

            <button
              type="button"
              onClick={() => setErrorMessage("")}
              aria-label="Dismiss error message"
            >
              ×
            </button>
          </div>
        )}

        {/* COMPOSE FORM */}

        <section className="rounded-xl border border-[#363d47] bg-[#252b33] p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-white">
              Compose Notification
            </h2>

            <p className="mt-1 text-sm text-[#9ca3af]">
              Create an announcement for your members.
            </p>
          </div>

          <form onSubmit={handleSendNotification} className="space-y-6">

            {/* TITLE */}

            <div>
              <label
                htmlFor="notification-title"
                className="mb-2 block text-sm font-medium text-[#d7dbe1]"
              >
                Notification title
              </label>

              <input
                id="notification-title"
                type="text"
                maxLength={100}
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Enter notification title..."
                className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
              />

              <p className="mt-1 text-right text-xs text-[#7f8997]">
                {title.length}/100
              </p>
            </div>

            {/* MESSAGE */}

            <div>
              <label
                htmlFor="notification-message"
                className="mb-2 block text-sm font-medium text-[#d7dbe1]"
              >
                Message
              </label>

              <textarea
                id="notification-message"
                maxLength={500}
                required
                rows={5}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your notification message..."
                className="w-full resize-y rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
              />

              <p className="mt-1 text-right text-xs text-[#7f8997]">
                {message.length}/500
              </p>
            </div>

            {/* AUDIENCE */}

            <div>
              <label
                htmlFor="notification-audience"
                className="mb-2 block text-sm font-medium text-[#d7dbe1]"
              >
                Send notification to
              </label>

              <select
                id="notification-audience"
                value={audience}
                onChange={(event) =>
                  handleAudienceChange(
                    event.target.value as NotificationAudience
                  )
                }
                disabled={submitting}
                className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
              >
                <option value="all">All active members</option>
                <option value="selected">Selected members</option>
                <option value="individual">Individual member</option>
              </select>
            </div>

            {/* MEMBER PICKER */}

            {audience !== "all" && (
              <div className="rounded-xl border border-[#454e5b] bg-[#1b2027] p-4 sm:p-5">

                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold text-white">
                      Select members
                    </h3>

                    <p className="mt-1 text-xs text-[#9ca3af]">
                      {selectedMembers.length} member(s) selected
                    </p>
                  </div>

                  {audience === "selected" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={selectAllFilteredMembers}
                        disabled={membersLoading || members.length === 0}
                        className="rounded-lg border border-[#f47738]/40 px-3 py-2 text-xs font-semibold text-[#ff965f] transition hover:bg-[#f47738]/10 disabled:opacity-40"
                      >
                        Select shown
                      </button>

                      <button
                        type="button"
                        onClick={clearSelectedMembers}
                        disabled={selectedMembers.length === 0}
                        className="rounded-lg border border-[#454e5b] px-3 py-2 text-xs font-semibold text-[#c5cbd3] transition hover:bg-[#343c47] disabled:opacity-40"
                      >
                        Clear selection
                      </button>
                    </div>
                  )}
                </div>

                <input
                  type="search"
                  value={memberSearch}
                  onChange={(event) => setMemberSearch(event.target.value)}
                  placeholder="Search active members by name or email..."
                  className="mb-4 w-full rounded-lg border border-[#454e5b] bg-[#252b33] px-4 py-3 text-sm text-white outline-none placeholder:text-[#788391] focus:border-[#f47738]"
                />

                {membersLoading ? (
                  <div className="flex min-h-36 flex-col items-center justify-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#454e5b] border-t-[#f47738]" />

                    <p className="mt-3 text-sm text-[#a5acb7]">
                      Loading active members...
                    </p>
                  </div>
                ) : membersError ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                    <p>{membersError}</p>

                    <button
                      type="button"
                      onClick={() =>
                        setRetryMembers((current) => current + 1)
                      }
                      className="mt-3 rounded-lg bg-[#f47738] px-4 py-2 font-semibold text-white"
                    >
                      Try again
                    </button>
                  </div>
                ) : filteredMembers.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#9ca3af]">
                    No active members found.
                  </p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {filteredMembers.map((member) => {
                      const memberId = member._id || member.id;

                      if (!memberId) return null;

                      const checked = selectedMembers.includes(memberId);

                      return (
                        <label
                          key={memberId}
                          className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#363d47] bg-[#252b33] p-3 transition hover:border-[#f47738]/50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={
                              audience === "individual" &&
                              selectedMembers.length === 1 &&
                              !checked
                            }
                            onChange={() => toggleMember(memberId)}
                            className="h-4 w-4 accent-[#f47738]"
                          />

                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f47738]/15 text-xs font-bold text-[#ff965f]">
                            {member.name
                              .trim()
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase())
                              .join("")}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-white">
                              {member.name}
                            </p>

                            <p className="truncate text-xs text-[#9ca3af]">
                              {member.email}
                            </p>
                          </div>

                          {checked && (
                            <span className="text-xs font-semibold text-emerald-400">
                              Selected
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* SUBMIT */}

            <div className="flex flex-col justify-between gap-4 border-t border-[#363d47] pt-5 sm:flex-row sm:items-center">
              <p className="text-xs text-[#9ca3af]">
                {audience === "all"
                  ? "This notification will be sent to all active members."
                  : `${selectedMembers.length} member(s) selected.`}
              </p>

              <button
                type="submit"
                disabled={
                  submitting ||
                  (audience !== "all" &&
                    (membersLoading ||
                      Boolean(membersError) ||
                      selectedMembers.length === 0))
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-[#f47738] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#f47738]/10 transition hover:bg-[#e76527] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Sending..." : "Send Notification"}
              </button>
            </div>
          </form>
        </section>

        {/* HISTORY */}

        <section className="overflow-hidden rounded-xl border border-[#363d47] bg-[#252b33]">
          <div className="flex flex-col justify-between gap-3 border-b border-[#363d47] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Notification History
              </h2>

              <p className="mt-1 text-sm text-[#9ca3af]">
                Recently sent admin announcements.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setRetryHistory((current) => current + 1)}
              disabled={historyLoading}
              className="w-fit rounded-lg border border-[#454e5b] px-4 py-2 text-sm font-medium text-[#e1e5eb] transition hover:bg-[#343c47] disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {historyLoading ? (
            <div className="flex min-h-48 flex-col items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#454e5b] border-t-[#f47738]" />

              <p className="mt-3 text-sm text-[#a5acb7]">
                Loading notification history...
              </p>
            </div>
          ) : historyError ? (
            <div className="p-6 text-center">
              <p className="text-sm text-red-300">{historyError}</p>

              <button
                type="button"
                onClick={() => setRetryHistory((current) => current + 1)}
                className="mt-4 rounded-lg bg-[#f47738] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1b2027] text-xl text-[#f47738]">
                ♧
              </div>

              <h3 className="mt-4 font-semibold text-white">
                No notifications yet
              </h3>

              <p className="mt-2 text-sm text-[#9ca3af]">
                Notifications you send will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-[#1e242c]">
                  <tr className="text-xs uppercase tracking-wider text-[#929daa]">
                    <th className="px-6 py-4 font-semibold">Notification</th>
                    <th className="px-6 py-4 font-semibold">Recipient</th>
                    <th className="px-6 py-4 font-semibold">Email</th>
                    <th className="px-6 py-4 font-semibold">Read status</th>
                    <th className="px-6 py-4 font-semibold">Sent date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#363d47]">
                  {history.map((notification) => {
                    const recipient = getRecipient(notification);

                    return (
                      <tr
                        key={notification._id}
                        className="transition hover:bg-[#2d343e]"
                      >
                        <td className="max-w-sm px-6 py-4">
                          <p className="font-medium text-white">
                            {notification.title}
                          </p>

                          <p className="mt-1 line-clamp-2 text-xs text-[#9ca3af]">
                            {notification.message}
                          </p>
                        </td>

                        <td className="px-6 py-4 text-sm text-[#e1e5eb]">
                          {recipient.name}
                        </td>

                        <td className="px-6 py-4 text-sm text-[#a5acb7]">
                          {recipient.email}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                              notification.isRead
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-amber-500/10 text-amber-400"
                            }`}
                          >
                            {notification.isRead ? "Read" : "Unread"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-6 py-4 text-sm text-[#c5cbd3]">
                          {formatDate(notification.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!historyLoading && !historyError && history.length > 0 && (
            <div className="border-t border-[#363d47] px-5 py-4 text-sm text-[#9ca3af] sm:px-6">
              Showing {history.length} notification record(s).
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
