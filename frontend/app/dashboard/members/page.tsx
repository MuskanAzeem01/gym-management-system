"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import {
  AdminMember,
  getAllMembers,
  createMember,
} from "@/services/adminService";

import {
  verifyEmail,
  resendVerificationOTP,
} from "@/services/authService";

type MemberStatus = "all" | "active" | "inactive";

const PAGE_SIZE = 10;

export default function MembersPage() {
  const pathname = usePathname();

  const [members, setMembers] = useState<AdminMember[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<MemberStatus>("all");
  const [page, setPage] = useState(1);

  const [totalMembers, setTotalMembers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Incremented to force the member list to reload.
  const [retryCount, setRetryCount] = useState(0);

  // Identifies the current request. Whenever search, status, page or
  // retryCount changes, this key changes and a new request starts.
  const requestKey = JSON.stringify([search, status, page, retryCount]);

  // The key of the request that has finished loading.
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  // The error from a request, together with the key it belongs to.
  const [loadError, setLoadError] = useState<{
    key: string;
    message: string;
  } | null>(null);

  // Loading while the current request has not finished yet.
  const loading = loadedKey !== requestKey;

  // Only show an error that belongs to the current request.
  const error = loadError?.key === requestKey ? loadError.message : "";

  // Add member form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Reception email-verification modal state
  const [verificationMember, setVerificationMember] = useState<{
    name: string;
    email: string;
  } | null>(null);

  const [verificationOtp, setVerificationOtp] = useState("");
  const [verificationSubmitting, setVerificationSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [verificationError, setVerificationError] = useState("");
  const [verificationInfo, setVerificationInfo] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  useEffect(() => {
    let cancelled = false;

    const loadMembers = async () => {
      try {
        const response = await getAllMembers({
          search,
          status,
          page,
          limit: PAGE_SIZE,
        });

        if (cancelled) return;

        setMembers(response.members);
        setTotalMembers(response.pagination.totalMembers);
        setTotalPages(response.pagination.totalPages);
        setLoadError(null);
      } catch (err) {
        if (cancelled) return;

        setMembers([]);
        setTotalMembers(0);
        setTotalPages(0);

        setLoadError({
          key: requestKey,
          message:
            err instanceof Error
              ? err.message
              : "Unable to load members. Please try again.",
        });
      } finally {
        if (!cancelled) setLoadedKey(requestKey);
      }
    };

    void loadMembers();

    return () => {
      cancelled = true;
    };
  }, [requestKey, search, status, page]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleStatusChange(value: MemberStatus) {
    setStatus(value);
    setPage(1);
  }

  function handleFormChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function openAddForm() {
    setCreateError("");
    setSuccessMessage("");
    setShowAddForm(true);
  }

  function closeAddForm() {
    if (submitting) return;

    setShowAddForm(false);
    setCreateError("");
  }

  async function handleCreateMember(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setCreateError("");
    setSuccessMessage("");

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();
    const password = formData.password;

    if (!name || !email || !phone || !password) {
      setCreateError("Please fill in all fields.");
      return;
    }

    if (name.length > 80) {
      setCreateError("Name cannot exceed 80 characters.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      setCreateError("Please enter a valid email address.");
      return;
    }

    if (email.length > 254) {
      setCreateError("Email address is too long.");
      return;
    }

    if (phone.length > 20) {
      setCreateError("Phone number cannot exceed 20 characters.");
      return;
    }

    if (password.length < 8) {
      setCreateError("Password must be at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setCreateError("Password is too long. Please use a shorter password.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await createMember({
        name,
        email,
        phone,
        password,
      });

      setFormData({
        name: "",
        email: "",
        phone: "",
        password: "",
      });

      setShowAddForm(false);
      setSuccessMessage("");

      // Open the reception verification modal for the newly created member.
      setVerificationMember({
        name: response.member.name || name,
        email: response.member.email || email,
      });

      setVerificationOtp("");
      setVerificationError("");
      setVerificationInfo(
        "A verification code has been sent to the member's email address. Ask the member to check their inbox."
      );

      // Show the newly created member in the directory.
      setSearchInput("");
      setSearch("");
      setStatus("all");
      setPage(1);

      // Refresh the member directory.
      setRetryCount((count) => count + 1);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : "Unable to create member. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function closeVerificationModal() {
    if (verificationSubmitting || resendingOtp) return;

    setVerificationMember(null);
    setVerificationOtp("");
    setVerificationError("");
    setVerificationInfo("");
  }

  async function handleVerifyMemberEmail(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!verificationMember) return;

    if (!/^\d{6}$/.test(verificationOtp)) {
      setVerificationError("Please enter a valid 6-digit verification code.");
      return;
    }

    setVerificationSubmitting(true);
    setVerificationError("");
    setVerificationInfo("");

    try {
      const response = await verifyEmail({
        email: verificationMember.email,
        otp: verificationOtp,
      });

      setSuccessMessage(
        response.message ||
          `${verificationMember.name}'s email has been verified successfully.`
      );

      setVerificationMember(null);
      setVerificationOtp("");
      setVerificationInfo("");

      // Refresh the directory so the email status changes to Verified.
      setRetryCount((count) => count + 1);
    } catch (err) {
      setVerificationError(
        err instanceof Error
          ? err.message
          : "Unable to verify email. Please try again."
      );
    } finally {
      setVerificationSubmitting(false);
    }
  }

  async function handleResendMemberOTP() {
    if (!verificationMember) return;

    setResendingOtp(true);
    setVerificationError("");
    setVerificationInfo("");

    try {
      const response = await resendVerificationOTP({
        email: verificationMember.email,
      });

      setVerificationInfo(
        response.message ||
          "If the account requires verification, a new code will be sent."
      );

      setVerificationOtp("");
    } catch (err) {
      setVerificationError(
        err instanceof Error
          ? err.message
          : "Unable to resend verification code. Please try again."
      );
    } finally {
      setResendingOtp(false);
    }
  }

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function getInitials(name: string) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
  }

  return (
    <main className="min-h-screen bg-[#15191f] px-4 py-6 text-[#f4f5f7] sm:px-6 lg:px-9 lg:py-9">
      <div className="mx-auto max-w-[1500px] space-y-7">

        {/* Page heading */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#f47738]" />
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f47738]">
                GymFlow Administration
              </p>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Members
            </h1>

            <p className="mt-2 text-sm text-[#a5acb7] sm:text-base">
              Manage your gym community from one place.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={openAddForm}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#f47738] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#f47738]/10 transition hover:bg-[#e76527]"
            >
              <span className="text-lg">+</span>
              Add Member
            </button>

            <div className="flex items-center gap-3 rounded-xl border border-[#363d47] bg-[#252b33] px-4 py-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f47738]/15 text-xl text-[#f47738]">
                ♙
              </div>

              <div>
                <p className="text-xs font-medium text-[#a5acb7]">
                  Total registered members
                </p>

                <p className="mt-0.5 text-2xl font-bold text-white">
                  {totalMembers}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Success message */}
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
              className="text-lg leading-none"
            >
              ×
            </button>
          </div>
        )}

        {/* Overview cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#363d47] bg-[#252b33] p-5">
            <p className="text-sm text-[#a5acb7]">Total members</p>

            <p className="mt-3 text-3xl font-bold text-white">
              {totalMembers}
            </p>

            <p className="mt-2 text-xs text-[#7f8997]">
              Registered member accounts
            </p>
          </div>

          <div className="rounded-xl border border-[#363d47] bg-[#252b33] p-5">
            <p className="text-sm text-[#a5acb7]">Current page</p>

            <p className="mt-3 text-3xl font-bold text-white">
              {members.length}
            </p>

            <p className="mt-2 text-xs text-[#7f8997]">
              Members currently displayed
            </p>
          </div>

          <div className="rounded-xl border border-[#363d47] bg-[#252b33] p-5">
            <p className="text-sm text-[#a5acb7]">Total pages</p>

            <p className="mt-3 text-3xl font-bold text-white">
              {totalPages}
            </p>

            <p className="mt-2 text-xs text-[#7f8997]">
              Based on current filters
            </p>
          </div>
        </section>

        {/* Search and filters */}
        <section className="rounded-xl border border-[#363d47] bg-[#252b33] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white">
              Find a member
            </h2>

            <p className="mt-1 text-sm text-[#9ca3af]">
              Search by member name or email and filter by account status.
            </p>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
            <form
              onSubmit={handleSearch}
              className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row"
            >
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="member-search"
                  className="mb-2 block text-sm font-medium text-[#d7dbe1]"
                >
                  Search members
                </label>

                <input
                  id="member-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Enter name or email address..."
                  className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="self-end rounded-lg bg-[#f47738] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#e76527] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Search
              </button>
            </form>

            <div className="w-full lg:w-56">
              <label
                htmlFor="member-status"
                className="mb-2 block text-sm font-medium text-[#d7dbe1]"
              >
                Account status
              </label>

              <select
                id="member-status"
                value={status}
                onChange={(event) =>
                  handleStatusChange(event.target.value as MemberStatus)
                }
                className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
              >
                <option value="all">All members</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </section>

        {/* Members table */}
        <section className="overflow-hidden rounded-xl border border-[#363d47] bg-[#252b33]">
          <div className="flex flex-col justify-between gap-2 border-b border-[#363d47] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Member directory
              </h2>

              <p className="mt-1 text-sm text-[#9ca3af]">
                Member accounts and verification details.
              </p>
            </div>

            <span className="w-fit rounded-full border border-[#454e5b] bg-[#1b2027] px-3 py-1.5 text-xs font-medium text-[#c5cbd3]">
              {members.length} shown
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center">
              <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#454e5b] border-t-[#f47738]" />

              <p className="mt-4 text-sm text-[#a5acb7]">
                Loading members...
              </p>
            </div>
          ) : error ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-xl text-red-400">
                !
              </div>

              <h3 className="mt-4 font-semibold text-white">
                Unable to load members
              </h3>

              <p className="mt-2 max-w-md text-sm text-[#a5acb7]">
                {error}
              </p>

              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="mt-5 rounded-lg bg-[#f47738] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e76527]"
              >
                Try again
              </button>
            </div>
          ) : members.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1b2027] text-2xl text-[#f47738]">
                ♙
              </div>

              <h3 className="mt-4 font-semibold text-white">
                No members found
              </h3>

              <p className="mt-2 max-w-sm text-sm text-[#a5acb7]">
                Try changing your search or selecting a different account status.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-[#1e242c]">
                    <tr className="text-xs uppercase tracking-wider text-[#929daa]">
                      <th className="px-6 py-4 font-semibold">Member</th>
                      <th className="px-6 py-4 font-semibold">Phone</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold">Email</th>
                      <th className="px-6 py-4 font-semibold">Joined date</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#363d47]">
                    {members.map((member) => {
                      const memberId = member._id || member.id;

                      return (
                        <tr
                          key={memberId || member.email}
                          className="transition hover:bg-[#2d343e]"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f47738]/15 text-sm font-bold text-[#ff965f]">
                                {getInitials(member.name)}
                              </div>

                              <div className="min-w-0">
                                {memberId ? (
                                  <Link
                                    href={`${
                                      pathname.startsWith("/admin")
                                        ? "/admin/members"
                                        : "/dashboard/members"
                                    }/${encodeURIComponent(memberId)}`}
                                    aria-label={`View details for ${member.name}`}
                                    className="rounded-sm font-medium text-white transition hover:text-[#f47738] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f47738]"
                                  >
                                    {member.name}
                                  </Link>
                                ) : (
                                  <p className="font-medium text-white">
                                    {member.name}
                                  </p>
                                )}

                                <p className="mt-1 text-xs text-[#9ca3af]">
                                  {member.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4 text-sm text-[#c5cbd3]">
                            {member.phone || "—"}
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                member.isActive
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-[#454e5b]/40 text-[#c0c6cf]"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  member.isActive
                                    ? "bg-emerald-400"
                                    : "bg-[#9ca3af]"
                                }`}
                              />

                              {member.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                                member.isEmailVerified
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-amber-500/10 text-amber-400"
                              }`}
                            >
                              {member.isEmailVerified
                                ? "Verified"
                                : "Pending"}
                            </span>

                            {!member.isEmailVerified && (
                              <button
                                type="button"
                                onClick={() => {
                                  setVerificationMember({
                                    name: member.name,
                                    email: member.email,
                                  });

                                  setVerificationOtp("");
                                  setVerificationError("");
                                  setVerificationInfo(
                                    "Ask the member to check their inbox and enter the 6-digit verification code."
                                  );

                                  setSuccessMessage("");
                                }}
                                className="ml-2 rounded-md border border-[#f47738]/40 px-2.5 py-1.5 text-xs font-semibold text-[#ff965f] transition hover:bg-[#f47738]/10"
                              >
                                Verify
                              </button>
                            )}
                          </td>

                          <td className="px-6 py-4 text-sm text-[#c5cbd3]">
                            {formatDate(member.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-4 border-t border-[#363d47] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-sm text-[#9ca3af]">
                  Showing {members.length} of {totalMembers} members
                </p>

                <div className="flex items-center gap-3">
                  <span className="text-sm text-[#a5acb7]">
                    Page {page} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-[#454e5b] px-4 py-2 text-sm font-medium text-[#e1e5eb] transition hover:bg-[#343c47] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-[#454e5b] px-4 py-2 text-sm font-medium text-[#e1e5eb] transition hover:bg-[#343c47] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Member Email Verification Modal */}
      {verificationMember && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeVerificationModal();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="verification-title"
            className="my-auto w-full max-w-md rounded-2xl border border-[#3b444f] bg-[#252b33] p-6 shadow-2xl"
          >
            <div className="mb-5">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f47738]/15 text-2xl text-[#f47738]">
                ✉
              </div>

              <h2
                id="verification-title"
                className="text-2xl font-bold text-white"
              >
                Verify Member Email
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#a5acb7]">
                Ask the member to check their inbox and enter the 6-digit
                verification code below.
              </p>

              <p className="mt-3 break-all text-sm font-semibold text-[#f47738]">
                {verificationMember.name} · {verificationMember.email}
              </p>
            </div>

            {verificationError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                {verificationError}
              </div>
            )}

            {verificationInfo && (
              <div
                role="status"
                className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
              >
                {verificationInfo}
              </div>
            )}

            <form
              onSubmit={handleVerifyMemberEmail}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="member-verification-otp"
                  className="mb-2 block text-sm font-medium text-[#e1e5eb]"
                >
                  6-digit verification code
                </label>

                <input
                  id="member-verification-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
                  autoFocus
                  value={verificationOtp}
                  onChange={(event) =>
                    setVerificationOtp(
                      event.target.value.replace(/\D/g, "").slice(0, 6)
                    )
                  }
                  placeholder="000000"
                  className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-white outline-none transition placeholder:text-[#59616d] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
                />
              </div>

              <button
                type="submit"
                disabled={
                  verificationSubmitting ||
                  resendingOtp ||
                  verificationOtp.length !== 6
                }
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f47738] px-5 py-3 font-semibold text-white transition hover:bg-[#e76527] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {verificationSubmitting
                  ? "Verifying..."
                  : "Verify Email"}
              </button>
            </form>

            <div className="mt-5 flex flex-col gap-3 border-t border-[#3b444f] pt-5">
              <p className="text-center text-xs text-[#929daa]">
                Didn&apos;t receive the code? Check the spam folder or request a
                new one.
              </p>

              <button
                type="button"
                onClick={handleResendMemberOTP}
                disabled={resendingOtp || verificationSubmitting}
                className="rounded-lg border border-[#454e5b] px-4 py-3 text-sm font-semibold text-[#e1e5eb] transition hover:bg-[#343c47] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resendingOtp ? "Sending..." : "Resend Verification Code"}
              </button>

              <button
                type="button"
                onClick={closeVerificationModal}
                disabled={verificationSubmitting || resendingOtp}
                className="text-sm text-[#9ca3af] transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Continue Later
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-8 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAddForm();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-member-title"
            className="my-auto w-full max-w-xl rounded-2xl border border-[#3b444f] bg-[#252b33] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#3b444f] px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f47738]">
                  GymFlow Administration
                </p>

                <h2
                  id="add-member-title"
                  className="mt-2 text-2xl font-bold text-white"
                >
                  Add New Member
                </h2>

                <p className="mt-1 text-sm text-[#a5acb7]">
                  Register a new member at the gym reception.
                </p>
              </div>

              <button
                type="button"
                onClick={closeAddForm}
                disabled={submitting}
                aria-label="Close form"
                className="rounded-lg px-3 py-1 text-2xl text-[#9ca3af] transition hover:bg-[#343c47] hover:text-white disabled:opacity-40"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="space-y-5 p-6">
              {createError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                >
                  {createError}
                </div>
              )}

              <div>
                <label
                  htmlFor="member-name"
                  className="mb-2 block text-sm font-medium text-[#e1e5eb]"
                >
                  Full name
                </label>

                <input
                  id="member-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  required
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="Enter member's full name"
                  className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="member-email"
                  className="mb-2 block text-sm font-medium text-[#e1e5eb]"
                >
                  Email address
                </label>

                <input
                  id="member-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={formData.email}
                  onChange={handleFormChange}
                  placeholder="member@example.com"
                  className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="member-phone"
                  className="mb-2 block text-sm font-medium text-[#e1e5eb]"
                >
                  Phone number
                </label>

                <input
                  id="member-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  required
                  value={formData.phone}
                  onChange={handleFormChange}
                  placeholder="Enter phone number"
                  className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="member-password"
                  className="mb-2 block text-sm font-medium text-[#e1e5eb]"
                >
                  Temporary password
                </label>

                <input
                  id="member-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={formData.password}
                  onChange={handleFormChange}
                  placeholder="At least 8 characters"
                  className="w-full rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
                />

                <p className="mt-2 text-xs leading-5 text-[#929daa]">
                  The member should use this temporary password for their
                  initial login. Do not reuse another member&apos;s password.
                </p>
              </div>

              <div className="rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3">
                <p className="text-sm font-medium text-[#e1e5eb]">
                  Email verification required
                </p>

                <p className="mt-1 text-xs leading-5 text-[#9ca3af]">
                  A verification email will be sent to the member after
                  registration. Their email will remain unverified until
                  they complete verification.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#3b444f] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeAddForm}
                  disabled={submitting}
                  className="rounded-lg border border-[#454e5b] px-5 py-3 text-sm font-semibold text-[#d7dbe1] transition hover:bg-[#343c47] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#f47738] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#e76527] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}

                  {submitting ? "Creating member..." : "Create Member"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}