import { api } from "@/lib/api";
import type { Batch, BatchListResponse, BatchStatus, TeacherOption } from "./types";

export interface FetchBatchesParams {
  search: string;
  status: string;
  courseId: string;
  page: number;
  pageSize: number;
}

export function fetchBatches(params: FetchBatchesParams): Promise<BatchListResponse> {
  const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.courseId) query.set("courseId", params.courseId);
  return api.get<BatchListResponse>(`/admin/batches?${query.toString()}`);
}

export async function fetchBatch(id: string): Promise<Batch> {
  const result = await api.get<{ batch: Batch }>(`/admin/batches/${id}`);
  return result.batch;
}

export async function saveBatch(id: string | null, payload: unknown): Promise<Batch> {
  const result = id
    ? await api.patch<{ batch: Batch }>(`/admin/batches/${id}`, payload)
    : await api.post<{ batch: Batch }>("/admin/batches", payload);
  return result.batch;
}

export async function changeBatchStatus(id: string, status: BatchStatus, reason?: string): Promise<Batch> {
  const result = await api.post<{ batch: Batch }>(`/admin/batches/${id}/status`, {
    status,
    reason: reason?.trim() || undefined,
  });
  return result.batch;
}

export async function setBatchEnrollment(id: string, open: boolean): Promise<Batch> {
  const result = await api.post<{ batch: Batch }>(`/admin/batches/${id}/enrollment`, { open });
  return result.batch;
}

export async function setBatchTeachers(
  id: string,
  teachers: { teacherId: string; isPrimary: boolean }[],
): Promise<Batch> {
  const result = await api.put<{ batch: Batch }>(`/admin/batches/${id}/teachers`, { teachers });
  return result.batch;
}

export async function deleteBatch(id: string): Promise<void> {
  await api.delete<{ message: string }>(`/admin/batches/${id}`);
}

export async function fetchTeacherOptions(): Promise<TeacherOption[]> {
  const result = await api.get<{ items: TeacherOption[] }>("/admin/batches/teacher-options");
  return result.items;
}
