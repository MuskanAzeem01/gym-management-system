
import { apiRequest } from "@/services/api";

export type AttendanceStatus = "PRESENT" | "COMPLETED" | "AUTO_CLOSED";
export type AttendanceMethod = "QR" | "MANUAL" | "AUTO";

export interface AttendancePerson {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  role?: string;
}

export interface AttendanceRecord {
  _id: string;
  member: AttendancePerson | string;
  attendanceDate: string;
  checkInAt: string;
  checkOutAt: string | null;
  checkInMethod: "QR" | "MANUAL";
  checkOutMethod: AttendanceMethod | null;
  status: AttendanceStatus;
  checkInRecordedBy?: AttendancePerson | string;
  checkOutRecordedBy?: AttendancePerson | string | null;
  isDeleted?: boolean;
  correctionReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AttendancePagination {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  limit: number;
}

export interface AttendanceListResponse {
  success: boolean;
  records: AttendanceRecord[];
  pagination: AttendancePagination;
}

export interface AttendanceRecordResponse {
  success: boolean;
  attendance: AttendanceRecord;
}

export interface AttendanceMutationResponse {
  success: boolean;
  message: string;
  attendance: AttendanceRecord;
}

export interface QRTokenResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    expiresAt: string;
    validitySeconds: number;
  };
}

export interface QRAttendanceResponse {
  success: boolean;
  message: string;
  data: AttendanceRecord;
}

export interface AttendanceAuditEntry {
  _id: string;
  attendance: string;
  member: AttendancePerson | string;
  performedBy: AttendancePerson | string;
  action: string;
  description: string;
  reason?: string | null;
  changedFields?: string[];
  createdAt: string;
}

export interface AttendanceAuditResponse {
  success: boolean;
  records: AttendanceAuditEntry[];
  pagination: AttendancePagination;
}

function queryString(
  values: Record<string, string | number | undefined>
) {
  const query = new URLSearchParams();

  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  return query.toString();
}

// MEMBER: Get own attendance history
export function getMyAttendanceHistory(
  params: {
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const query = queryString(params);

  return apiRequest<AttendanceListResponse>(
    `/attendance/my-history${query ? `?${query}` : ""}`
  );
}

// ADMIN: Get all attendance records
export function getAttendanceRecords(
  params: {
    attendanceDate?: string;
    status?: AttendanceStatus | "";
    page?: number;
    limit?: number;
  } = {}
) {
  const query = queryString(params);

  return apiRequest<AttendanceListResponse>(
    `/attendance${query ? `?${query}` : ""}`
  );
}

// ADMIN: Get one attendance record
export function getAttendanceRecord(id: string) {
  return apiRequest<AttendanceRecordResponse>(
    `/attendance/${encodeURIComponent(id)}`
  );
}

// ADMIN: Get attendance audit history
export function getAttendanceAudit(
  id: string,
  page = 1,
  limit = 10
) {
  const query = queryString({ page, limit });

  return apiRequest<AttendanceAuditResponse>(
    `/attendance/${encodeURIComponent(id)}/audit?${query}`
  );
}

// ADMIN: Create manual attendance
export function createManualAttendance(payload: {
  memberId: string;
  attendanceDate: string;
  checkInAt?: string;
  reason?: string;
}) {
  return apiRequest<AttendanceMutationResponse>(
    "/attendance/manual",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

// ADMIN: Manual checkout
export function manualCheckoutAttendance(
  id: string,
  payload: {
    checkOutAt?: string;
    reason?: string;
  }
) {
  return apiRequest<AttendanceMutationResponse>(
    `/attendance/${encodeURIComponent(id)}/manual-checkout`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

// ADMIN: Soft delete attendance
export function deleteAttendance(
  id: string,
  reason: string
) {
  return apiRequest<AttendanceMutationResponse>(
    `/attendance/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      body: JSON.stringify({ reason }),
    }
  );
}

// ADMIN: Generate gym QR token
export function generateGymQR() {
  return apiRequest<QRTokenResponse>(
    "/attendance/qr-token",
    {
      method: "POST",
    }
  );
}

// MEMBER: QR check-in
export function qrCheckIn(token: string) {
  return apiRequest<QRAttendanceResponse>(
    "/attendance/qr-check-in",
    {
      method: "POST",
      body: JSON.stringify({ token }),
    }
  );
}

// MEMBER: QR check-out
export function qrCheckOut(token: string) {
  return apiRequest<QRAttendanceResponse>(
    "/attendance/qr-check-out",
    {
      method: "POST",
      body: JSON.stringify({ token }),
    }
  );
}
