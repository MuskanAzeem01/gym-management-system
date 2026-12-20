
import { apiRequest } from "@/services/api";

// =====================================
// TYPES
// =====================================

export interface BodyMeasurements {
  chest?: number;
  waist?: number;
  hips?: number;
  leftArm?: number;
  rightArm?: number;
  leftThigh?: number;
  rightThigh?: number;
  neck?: number;
}

export interface ProgressRecord {
  _id: string;
  member: string;
  weight?: number;
  bodyMeasurements?: BodyMeasurements;
  bodyFatPercentage?: number;
  recordedAt: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProgressStatistics {
  totalRecords: number;
  weight: {
    starting: number | null;
    current: number | null;
    change: number | null;
    firstRecordedAt: string | null;
    latestRecordedAt: string | null;
  };
  latestProgress: ProgressRecord | null;
  latestMeasurements: {
  bodyMeasurements: BodyMeasurements;
  recordedAt: string;
} | null;
}

// =====================================
// RESPONSE TYPES
// =====================================

export interface ProgressMutationResponse {
  success: boolean;
  message: string;
  progress: ProgressRecord;
}

export interface ProgressHistoryResponse {
  success: boolean;
  count: number;
  history: ProgressRecord[];
}

export interface ProgressStatisticsResponse {
  success: boolean;
  statistics: ProgressStatistics;
}

// =====================================
// MEMBER: ADD OWN PROGRESS
// =====================================

export function createMyProgress(payload: {
  weight?: number;
  bodyMeasurements?: BodyMeasurements;
  bodyFatPercentage?: number;
  recordedAt?: string;
  notes?: string;
}) {
  return apiRequest<ProgressMutationResponse>(
    "/progress",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

// =====================================
// MEMBER: GET OWN HISTORY
// =====================================

export function getMyProgressHistory() {
  return apiRequest<ProgressHistoryResponse>(
    "/progress/my-history"
  );
}

// =====================================
// MEMBER: GET OWN STATISTICS
// =====================================

export function getMyProgressStatistics() {
  return apiRequest<ProgressStatisticsResponse>(
    "/progress/my-statistics"
  );
}

// =====================================
// TRAINER: GET ASSIGNED MEMBER HISTORY
// =====================================

export function getAssignedMemberProgressHistory(
  memberId: string
) {
  return apiRequest<ProgressHistoryResponse>(
    `/progress/member/${encodeURIComponent(memberId)}/history`
  );
}

// =====================================
// TRAINER: GET ASSIGNED MEMBER STATISTICS
// =====================================

export function getAssignedMemberProgressStatistics(
  memberId: string
) {
  return apiRequest<ProgressStatisticsResponse>(
    `/progress/member/${encodeURIComponent(memberId)}/statistics`
  );
}
