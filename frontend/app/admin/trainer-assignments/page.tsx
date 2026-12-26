
"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import {
  AdminMember,
  getAllMembers,
} from "@/services/adminService";

import {
  AssignmentTrainer,
  AssignedMember,
  getAssignmentTrainers,
  getTrainerAssignedMembers,
  assignMemberToTrainer,
  unassignMemberFromTrainer,
} from "@/services/trainerAssignmentService";

const PAGE_SIZE = 10;

export default function TrainerAssignmentsPage() {
  const [trainers, setTrainers] = useState<AssignmentTrainer[]>([]);
  const [selectedTrainerId, setSelectedTrainerId] = useState("");

  const [assignedMembers, setAssignedMembers] = useState<AssignedMember[]>([]);
  const [members, setMembers] = useState<AdminMember[]>([]);

  const [memberSearchInput, setMemberSearchInput] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [memberPage, setMemberPage] = useState(1);
  const [totalMemberPages, setTotalMemberPages] = useState(0);
  const [totalMembers, setTotalMembers] = useState(0);

  const [loadingTrainers, setLoadingTrainers] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [unassigningMemberId, setUnassigningMemberId] = useState("");

  const [pageError, setPageError] = useState("");
  const [memberError, setMemberError] = useState("");
  const [assignmentError, setAssignmentError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Load active trainers.
  useEffect(() => {
    let cancelled = false;

    async function loadTrainers() {
      setLoadingTrainers(true);
      setPageError("");

      try {
        const response = await getAssignmentTrainers();

        if (cancelled) return;

        setTrainers(response.trainers || []);

        if (response.trainers?.length) {
          setSelectedTrainerId(response.trainers[0]._id);
        }
      } catch (error) {
        if (cancelled) return;

        setPageError(
          error instanceof Error
            ? error.message
            : "Unable to load trainers."
        );
      } finally {
        if (!cancelled) setLoadingTrainers(false);
      }
    }

    void loadTrainers();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load active members with search and pagination.
  useEffect(() => {
    let cancelled = false;

    async function loadMembers() {
      setLoadingMembers(true);
      setMemberError("");

      try {
        const response = await getAllMembers({
          search: memberSearch,
          status: "active",
          page: memberPage,
          limit: PAGE_SIZE,
        });

        if (cancelled) return;

        setMembers(response.members || []);
        setTotalMembers(response.pagination.totalMembers);
        setTotalMemberPages(response.pagination.totalPages);
      } catch (error) {
        if (cancelled) return;

        setMembers([]);
        setTotalMembers(0);
        setTotalMemberPages(0);

        setMemberError(
          error instanceof Error
            ? error.message
            : "Unable to load members."
        );
      } finally {
        if (!cancelled) setLoadingMembers(false);
      }
    }

    void loadMembers();

    return () => {
      cancelled = true;
    };
  }, [memberSearch, memberPage]);

  // Load members assigned to the selected trainer.
  const loadAssignments = useCallback(async (trainerId: string) => {
    if (!trainerId) {
      setAssignedMembers([]);
      return;
    }

    setLoadingAssignments(true);
    setAssignmentError("");

    try {
      const response = await getTrainerAssignedMembers(trainerId);
      setAssignedMembers(response.members || []);
    } catch (error) {
      setAssignedMembers([]);

      setAssignmentError(
        error instanceof Error
          ? error.message
          : "Unable to load assigned members."
      );
    } finally {
      setLoadingAssignments(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadSelectedTrainerAssignments() {
      if (!selectedTrainerId) {
        setAssignedMembers([]);
        return;
      }

      setLoadingAssignments(true);
      setAssignmentError("");

      try {
        const response =
          await getTrainerAssignedMembers(selectedTrainerId);

        if (!cancelled) {
          setAssignedMembers(response.members || []);
        }
      } catch (error) {
        if (!cancelled) {
          setAssignedMembers([]);
          setAssignmentError(
            error instanceof Error
              ? error.message
              : "Unable to load assigned members."
          );
        }
      } finally {
        if (!cancelled) setLoadingAssignments(false);
      }
    }

    void loadSelectedTrainerAssignments();

    return () => {
      cancelled = true;
    };
  }, [selectedTrainerId]);

  function handleMemberSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMemberPage(1);
    setMemberSearch(memberSearchInput.trim());
  }

  async function handleAssignMember(memberId: string) {
    if (!selectedTrainerId || submitting) return;

    setSubmitting(true);
    setAssignmentError("");
    setSuccessMessage("");

    try {
      const response = await assignMemberToTrainer(
        selectedTrainerId,
        memberId
      );

      setSuccessMessage(
        response.message || "Member assigned successfully."
      );

      await loadAssignments(selectedTrainerId);
    } catch (error) {
      setAssignmentError(
        error instanceof Error
          ? error.message
          : "Unable to assign member."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnassignMember(memberId: string) {
    if (!selectedTrainerId || unassigningMemberId) return;

    const confirmed = window.confirm(
      "Are you sure you want to unassign this member from the selected trainer?"
    );

    if (!confirmed) return;

    setUnassigningMemberId(memberId);
    setAssignmentError("");
    setSuccessMessage("");

    try {
      const response = await unassignMemberFromTrainer(
        selectedTrainerId,
        memberId
      );

      setSuccessMessage(
        response.message || "Member unassigned successfully."
      );

      await loadAssignments(selectedTrainerId);
    } catch (error) {
      setAssignmentError(
        error instanceof Error
          ? error.message
          : "Unable to unassign member."
      );
    } finally {
      setUnassigningMemberId("");
    }
  }

  function getInitials(name: string) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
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

  const selectedTrainer = trainers.find(
    (trainer) => trainer._id === selectedTrainerId
  );

  const assignedMemberIds = new Set(
    assignedMembers.map((member) => member._id)
  );

  const availableMembers = members.filter(
    (member) => !assignedMemberIds.has(member._id || member.id || "")
  );

  return (
    <main className="min-h-screen bg-[#15191f] px-4 py-6 text-[#f4f5f7] sm:px-6 lg:px-9 lg:py-9">
      <div className="mx-auto max-w-[1500px] space-y-7">

        {/* Page heading */}
        <header>
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#f47738]" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f47738]">
              GymFlow Administration
            </p>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Trainer Assignments
          </h1>

          <p className="mt-2 text-sm text-[#a5acb7] sm:text-base">
            Assign members to trainers and manage their current assignments.
          </p>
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

        {/* General error */}
        {pageError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
          >
            {pageError}
          </div>
        )}

        {/* Overview cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#363d47] bg-[#252b33] p-5">
            <p className="text-sm text-[#a5acb7]">Active trainers</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {trainers.length}
            </p>
            <p className="mt-2 text-xs text-[#7f8997]">
              Available trainer accounts
            </p>
          </div>

          <div className="rounded-xl border border-[#363d47] bg-[#252b33] p-5">
            <p className="text-sm text-[#a5acb7]">Assigned members</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {assignedMembers.length}
            </p>
            <p className="mt-2 text-xs text-[#7f8997]">
              Members under selected trainer
            </p>
          </div>

          <div className="rounded-xl border border-[#363d47] bg-[#252b33] p-5">
            <p className="text-sm text-[#a5acb7]">Available members</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {totalMembers}
            </p>
            <p className="mt-2 text-xs text-[#7f8997]">
              Active members matching current search
            </p>
          </div>
        </section>

        {/* Trainer selection */}
        <section className="rounded-xl border border-[#363d47] bg-[#252b33] p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-white">
            Select trainer
          </h2>

          <p className="mt-1 text-sm text-[#9ca3af]">
            Choose a trainer to view and manage their assigned members.
          </p>

          <div className="mt-5">
            <label
              htmlFor="trainer-select"
              className="mb-2 block text-sm font-medium text-[#d7dbe1]"
            >
              Active trainers
            </label>

            <select
              id="trainer-select"
              value={selectedTrainerId}
              onChange={(event) => {
                setSelectedTrainerId(event.target.value);
                setSuccessMessage("");
                setAssignmentError("");
              }}
              disabled={loadingTrainers || trainers.length === 0}
              className="w-full max-w-xl rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20 disabled:opacity-50"
            >
              <option value="">
                {loadingTrainers
                  ? "Loading trainers..."
                  : "Select a trainer"}
              </option>

              {trainers.map((trainer) => (
                <option key={trainer._id} value={trainer._id}>
                  {trainer.name} — {trainer.email}
                </option>
              ))}
            </select>

            {selectedTrainer && (
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-[#363d47] bg-[#1b2027] p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f47738]/15 text-sm font-bold text-[#ff965f]">
                  {getInitials(selectedTrainer.name)}
                </div>

                <div>
                  <p className="font-semibold text-white">
                    {selectedTrainer.name}
                  </p>
                  <p className="mt-1 text-xs text-[#9ca3af]">
                    {selectedTrainer.email}
                  </p>
                </div>

                <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400">
                  Active
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Assignment error */}
        {assignmentError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
          >
            {assignmentError}
          </div>
        )}

        {/* Assign members */}
        <section className="overflow-hidden rounded-xl border border-[#363d47] bg-[#252b33]">
          <div className="border-b border-[#363d47] px-5 py-5 sm:px-6">
            <h2 className="text-lg font-semibold text-white">
              Assign a member
            </h2>
            <p className="mt-1 text-sm text-[#9ca3af]">
              Search active members and assign them to the selected trainer.
            </p>
          </div>

          {!selectedTrainerId ? (
            <div className="p-8 text-center text-sm text-[#a5acb7]">
              Select a trainer first to assign members.
            </div>
          ) : (
            <>
              <div className="p-5 sm:p-6">
                <form
                  onSubmit={handleMemberSearch}
                  className="flex flex-col gap-3 sm:flex-row"
                >
                  <input
                    type="search"
                    value={memberSearchInput}
                    onChange={(event) =>
                      setMemberSearchInput(event.target.value)
                    }
                    placeholder="Search member by name or email..."
                    className="min-w-0 flex-1 rounded-lg border border-[#454e5b] bg-[#1b2027] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#788391] focus:border-[#f47738] focus:ring-2 focus:ring-[#f47738]/20"
                  />

                  <button
                    type="submit"
                    disabled={loadingMembers}
                    className="rounded-lg bg-[#f47738] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#e76527] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Search
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMemberSearchInput("");
                      setMemberSearch("");
                      setMemberPage(1);
                    }}
                    className="rounded-lg border border-[#454e5b] px-5 py-3 text-sm font-medium text-[#d7dbe1] transition hover:bg-[#343c47]"
                  >
                    Clear
                  </button>
                </form>
              </div>

              {loadingMembers ? (
                <div className="flex min-h-48 items-center justify-center">
                  <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#454e5b] border-t-[#f47738]" />
                </div>
              ) : memberError ? (
                <div className="p-8 text-center text-sm text-red-300">
                  {memberError}
                </div>
              ) : availableMembers.length === 0 ? (
                <div className="p-8 text-center">
                  <h3 className="font-semibold text-white">
                    No available members
                  </h3>
                  <p className="mt-2 text-sm text-[#a5acb7]">
                    No unassigned active members found on this page.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left">
                    <thead className="bg-[#1e242c]">
                      <tr className="text-xs uppercase tracking-wider text-[#929daa]">
                        <th className="px-6 py-4 font-semibold">Member</th>
                        <th className="px-6 py-4 font-semibold">Phone</th>
                        <th className="px-6 py-4 font-semibold">Joined</th>
                        <th className="px-6 py-4 text-right font-semibold">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#363d47]">
                      {availableMembers.map((member) => {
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

                                <div>
                                  <p className="font-medium text-white">
                                    {member.name}
                                  </p>
                                  <p className="mt-1 text-xs text-[#9ca3af]">
                                    {member.email}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-6 py-4 text-sm text-[#c5cbd3]">
                              {member.phone || "—"}
                            </td>

                            <td className="px-6 py-4 text-sm text-[#c5cbd3]">
                              {formatDate(member.createdAt)}
                            </td>

                            <td className="px-6 py-4 text-right">
                              <button
                                type="button"
                                disabled={
                                  !memberId ||
                                  submitting ||
                                  !selectedTrainerId
                                }
                                onClick={() => {
                                  if (memberId) {
                                    void handleAssignMember(memberId);
                                  }
                                }}
                                className="rounded-lg bg-[#f47738] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#e76527] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {submitting ? "Assigning..." : "Assign"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-[#363d47] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-sm text-[#9ca3af]">
                  Page {memberPage} of {totalMemberPages || 1}
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={memberPage <= 1 || loadingMembers}
                    onClick={() =>
                      setMemberPage((current) => current - 1)
                    }
                    className="rounded-lg border border-[#454e5b] px-4 py-2 text-sm font-medium text-[#e1e5eb] transition hover:bg-[#343c47] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={
                      memberPage >= totalMemberPages || loadingMembers
                    }
                    onClick={() =>
                      setMemberPage((current) => current + 1)
                    }
                    className="rounded-lg border border-[#454e5b] px-4 py-2 text-sm font-medium text-[#e1e5eb] transition hover:bg-[#343c47] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Assigned members */}
        <section className="overflow-hidden rounded-xl border border-[#363d47] bg-[#252b33]">
          <div className="flex flex-col justify-between gap-2 border-b border-[#363d47] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Assigned members
              </h2>
              <p className="mt-1 text-sm text-[#9ca3af]">
                Members currently assigned to{" "}
                {selectedTrainer?.name || "the selected trainer"}.
              </p>
            </div>

            <span className="w-fit rounded-full border border-[#454e5b] bg-[#1b2027] px-3 py-1.5 text-xs font-medium text-[#c5cbd3]">
              {assignedMembers.length} assigned
            </span>
          </div>

          {!selectedTrainerId ? (
            <div className="p-8 text-center text-sm text-[#a5acb7]">
              Select a trainer to view assigned members.
            </div>
          ) : loadingAssignments ? (
            <div className="flex min-h-48 items-center justify-center">
              <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#454e5b] border-t-[#f47738]" />
            </div>
          ) : assignmentError ? (
            <div className="p-8 text-center text-sm text-red-300">
              {assignmentError}
            </div>
          ) : assignedMembers.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1b2027] text-2xl text-[#f47738]">
                ♙
              </div>

              <h3 className="mt-4 font-semibold text-white">
                No members assigned yet
              </h3>

              <p className="mt-2 text-sm text-[#a5acb7]">
                Select an active member above to create the first assignment.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-[#1e242c]">
                  <tr className="text-xs uppercase tracking-wider text-[#929daa]">
                    <th className="px-6 py-4 font-semibold">Member</th>
                    <th className="px-6 py-4 font-semibold">Phone</th>
                    <th className="px-6 py-4 font-semibold">Assigned date</th>
                    <th className="px-6 py-4 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#363d47]">
                  {assignedMembers.map((member) => (
                    <tr
                      key={member.assignmentId}
                      className="transition hover:bg-[#2d343e]"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f47738]/15 text-sm font-bold text-[#ff965f]">
                            {getInitials(member.name)}
                          </div>

                          <div>
                            <p className="font-medium text-white">
                              {member.name}
                            </p>
                            <p className="mt-1 text-xs text-[#9ca3af]">
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-[#c5cbd3]">
                        {member.phone || "—"}
                      </td>

                      <td className="px-6 py-4 text-sm text-[#c5cbd3]">
                        {formatDate(member.assignedAt)}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          disabled={
                            unassigningMemberId === member._id ||
                            Boolean(unassigningMemberId)
                          }
                          onClick={() =>
                            void handleUnassignMember(member._id)
                          }
                          className="rounded-lg border border-red-500/30 px-4 py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {unassigningMemberId === member._id
                            ? "Removing..."
                            : "Unassign"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
