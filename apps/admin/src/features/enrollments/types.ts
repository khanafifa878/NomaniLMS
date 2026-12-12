import type { BatchMode, BatchStatus } from "@/features/batches/types";
import type { Pagination } from "@/features/users/types";

export type EnrollmentStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface Enrollment {
  id: string;
  status: EnrollmentStatus;
  feeAmountPaise: number;
  discountPaise: number;
  discountReason: string | null;
  netPaise: number;
  enrolledAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  student: {
    id: string;
    studentCode: string;
    userId: string;
    name: string;
    email: string | null;
    phone: string | null;
  };
  batch: {
    id: string;
    code: string;
    name: string;
    status: BatchStatus;
    mode: BatchMode;
    startDate: string;
    endDate: string | null;
    course: { id: string; title: string };
  };
}

export interface EnrollmentListResponse {
  items: Enrollment[];
  pagination: Pagination;
}

export type EnrollmentSummary = Record<EnrollmentStatus, number>;

export interface StudentOption {
  id: string;
  name: string;
  studentCode: string;
  email: string | null;
  phone: string | null;
  enrolledStatus: EnrollmentStatus | null;
}

export interface BatchOption {
  id: string;
  code: string;
  name: string;
  mode: BatchMode;
  startDate: string;
  endDate: string | null;
  capacity: number | null;
  seatsLeft: number | null;
  effectiveFeePaise: number;
  courseTitle: string;
  enrolledStatus: EnrollmentStatus | null;
}
