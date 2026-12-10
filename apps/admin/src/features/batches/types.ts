import type { CourseStatus, DurationUnit } from "@/features/courses/types";
import type { Pagination } from "@/features/users/types";

export type BatchMode = "ONLINE" | "OFFLINE" | "HYBRID";
export type BatchStatus = "UPCOMING" | "ONGOING" | "COMPLETED" | "CANCELLED";

export interface BatchTeacher {
  id: string;
  name: string;
  employeeCode: string;
  specialization: string | null;
  isPrimary: boolean;
}

export interface Batch {
  id: string;
  code: string;
  name: string;
  mode: BatchMode;
  startDate: string;
  endDate: string | null;
  capacity: number | null;
  feePaiseOverride: number | null;
  effectiveFeePaise: number;
  status: BatchStatus;
  enrollmentOpen: boolean;
  scheduleNotes: string | null;
  createdAt: string;
  updatedAt: string;
  course: {
    id: string;
    title: string;
    status: CourseStatus;
    feePaise: number;
    durationValue: number;
    durationUnit: DurationUnit;
  };
  center: { id: string; name: string; code: string } | null;
  teachers: BatchTeacher[];
  enrolledCount: number;
}

export interface BatchListResponse {
  items: Batch[];
  pagination: Pagination;
}

export interface TeacherOption {
  id: string;
  name: string;
  employeeCode: string;
  specialization: string | null;
}
