"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getMyAssignedMembers,
  type TrainerAssignedMember,
} from "@/services/workoutService";

export default function TrainerMembersPage() {
  const [members, setMembers] = useState<TrainerAssignedMember[]>([]);

  // Starts as true because members load as soon as the page mounts.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  // Fetches the members (used by the Refresh / Retry buttons).
  const fetchMembers = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      const response = await getMyAssignedMembers();

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setMembers(response.members || []);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load assigned members."
      );
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // Used by the Refresh / Retry buttons.
  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");

    await fetchMembers();
  }, [fetchMembers]);

  // Initial load when the page mounts.
  useEffect(() => {
    mountedRef.current = true;

    const requestId = ++requestIdRef.current;

    const loadInitialMembers = async () => {
      try {
        const response = await getMyAssignedMembers();

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setMembers(response.members || []);
      } catch (err) {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load assigned members."
        );
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    };

    void loadInitialMembers();

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  return (
    <div className="space-y-6" aria-busy={loading}>
      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-primary">
            TRAINER WORKSPACE
          </p>

          <h2 className="mt-2 text-2xl font-black sm:text-3xl">
            My Members
          </h2>

          <p className="mt-2 text-sm text-muted">
            View members assigned to you by the administrator.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMembers}
          disabled={loading}
          className="rounded-xl border border-border px-4 py-3 text-sm font-bold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {/* MEMBER STATISTICS */}
      <div className="rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">
          Total Assigned Members
        </p>

        <p className="mt-2 text-3xl font-black">
          {loading && members.length === 0 ? "..." : members.length}
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={loadMembers}
            disabled={loading}
            className="font-bold underline disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      {/* LOADING */}
      {loading && members.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-border border-t-primary" />

          <p className="mt-4 text-sm text-muted">
            Loading your assigned members...
          </p>
        </div>
      ) : members.length === 0 && !error ? (

        /* EMPTY STATE */
        <div className="rounded-2xl border border-border bg-surface p-10 text-center">
          <div className="text-4xl">♙</div>

          <h3 className="mt-4 text-lg font-bold">
            No Members Assigned Yet
          </h3>

          <p className="mt-2 text-sm text-muted">
            Members assigned to you by Admin will appear here.
          </p>
        </div>
      ) : members.length > 0 ? (

        /* MEMBERS LIST */
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="border-b border-border px-5 py-4">
            <h3 className="font-bold">
              Assigned Members
            </h3>

            <p className="mt-1 text-xs text-muted">
              Your currently assigned gym members.
            </p>
          </div>

          <div className="divide-y divide-border" role="list">
            {members.map((member) => (
              <div
                key={member._id}
                role="listitem"
                className="flex flex-col gap-3 p-5 transition hover:bg-background/50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {/* AVATAR */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-lg font-black text-primary">
                    {member.name?.charAt(0).toUpperCase() || "M"}
                  </div>

                  {/* MEMBER DETAILS */}
                  <div className="min-w-0">
                    <h4 className="truncate font-bold">
                      {member.name}
                    </h4>

                    <p className="mt-1 truncate text-sm text-muted">
                      {member.email}
                    </p>

                    {member.phone && (
                      <p className="mt-1 text-xs text-muted">
                        {member.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* STATUS */}
                <span className="w-fit rounded-full border border-success/20 bg-success/10 px-3 py-1.5 text-xs font-bold text-success">
                  Active Member
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}