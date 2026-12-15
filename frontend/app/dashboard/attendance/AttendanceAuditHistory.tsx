
"use client";

import { useEffect, useState } from "react";

import {
  getAttendanceAudit,
} from "@/services/attendanceService";

import type {
  AttendanceAuditEntry,
} from "@/services/attendanceService";

interface Props {
  attendanceId: string;
  onClose: () => void;
}

export default function AttendanceAuditHistory({
  attendanceId,
  onClose,
}: Props) {
  const [records, setRecords] = useState<AttendanceAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadAudit = async () => {
      try {
        const response = await getAttendanceAudit(
          attendanceId,
          1,
          20
        );

        if (!active) return;

        setRecords(response.records || []);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load audit history."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAudit();

    return () => {
      active = false;
    };
  }, [attendanceId]);

  const getPersonName = (
    person: AttendanceAuditEntry["performedBy"]
  ) => {
    if (typeof person === "string") return person;

    return person?.name || "Unknown user";
  };

  return (
    <div className="mt-3 min-w-72 rounded-xl border border-border bg-background p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-bold">
          Audit History
        </h3>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary"
        >
          Close
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-muted">
          Loading audit history...
        </p>
      ) : error ? (
        <p className="text-sm text-red-500">
          {error}
        </p>
      ) : records.length === 0 ? (
        <p className="text-sm text-muted">
          No audit history found.
        </p>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <div
              key={record._id}
              className="border-l-2 border-primary pl-3"
            >
              <p className="text-sm font-bold">
                {record.action.replaceAll("_", " ")}
              </p>

              <p className="mt-1 text-sm text-muted">
                {record.description}
              </p>

              <p className="mt-2 text-xs text-muted">
                By: {getPersonName(record.performedBy)}
              </p>

              <p className="mt-1 text-xs text-muted">
                {new Date(record.createdAt).toLocaleString()}
              </p>

              {record.reason && (
                <p className="mt-2 text-xs">
                  Reason: {record.reason}
                </p>
              )}

              {record.changedFields?.length ? (
                <p className="mt-2 text-xs text-muted">
                  Changed: {record.changedFields.join(", ")}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
