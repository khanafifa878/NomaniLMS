import { api } from "@/lib/api";
import type {
  BatchOption,
  Enrollment,
  EnrollmentListResponse,
  EnrollmentStatus,
  EnrollmentSummary,
  StudentOption,
} from "./types";

export interface FetchEnrollmentsParams {
  search: string;
  status: string;
  batchId: string;
  studentId: string;
  page: number;
  pageSize: number;
}

export function fetchEnrollments(params: FetchEnrollmentsParams): Promise<EnrollmentListResponse> {
  const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.batchId) query.set("batchId", params.batchId);
  if (params.studentId) query.set("studentId", params.studentId);
  return api.get<EnrollmentListResponse>(`/admin/enrollments?${query.toString()}`);
}

export async function fetchEnrollment(id: string): Promise<Enrollment> {
  const result = await api.get<{ enrollment: Enrollment }>(`/admin/enrollments/${id}`);
  return result.enrollment;
}

export async function fetchEnrollmentSummary(): Promise<EnrollmentSummary> {
  const result = await api.get<{ summary: EnrollmentSummary }>("/admin/enrollments/summary");
  return result.summary;
}

export async function fetchStudentOptions(search: string, batchId: string): Promise<StudentOption[]> {
  const query = new URLSearchParams();
  if (search) query.set("search", search);
  if (batchId) query.set("batchId", batchId);
  const result = await api.get<{ items: StudentOption[] }>(`/admin/enrollments/student-options?${query.toString()}`);
  return result.items;
}

export async function fetchBatchOptions(studentId: string): Promise<BatchOption[]> {
  const query = new URLSearchParams();
  if (studentId) query.set("studentId", studentId);
  const result = await api.get<{ items: BatchOption[] }>(`/admin/enrollments/batch-options?${query.toString()}`);
  return result.items;
}

export async function createEnrollment(payload: unknown): Promise<Enrollment> {
  const result = await api.post<{ enrollment: Enrollment }>("/admin/enrollments", payload);
  return result.enrollment;
}

export async function updateEnrollment(id: string, payload: unknown): Promise<Enrollment> {
  const result = await api.patch<{ enrollment: Enrollment }>(`/admin/enrollments/${id}`, payload);
  return result.enrollment;
}

export async function changeEnrollmentStatus(
  id: string,
  status: EnrollmentStatus,
  reason?: string,
): Promise<Enrollment> {
  const result = await api.post<{ enrollment: Enrollment }>(`/admin/enrollments/${id}/status`, {
    status,
    reason: reason?.trim() || undefined,
  });
  return result.enrollment;
}
