import { api } from "@/lib/api";
import type { Course, CourseListResponse, CourseStatus } from "./types";

export interface FetchCoursesParams {
  search: string;
  status: string;
  categoryId: string;
  page: number;
  pageSize: number;
}

export function fetchCourses(params: FetchCoursesParams): Promise<CourseListResponse> {
  const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  return api.get<CourseListResponse>(`/admin/courses?${query.toString()}`);
}

export async function fetchCourse(id: string): Promise<Course> {
  const result = await api.get<{ course: Course }>(`/admin/courses/${id}`);
  return result.course;
}

export async function saveCourse(id: string | null, payload: unknown): Promise<Course> {
  const result = id
    ? await api.patch<{ course: Course }>(`/admin/courses/${id}`, payload)
    : await api.post<{ course: Course }>("/admin/courses", payload);
  return result.course;
}

export async function changeCourseStatus(id: string, status: CourseStatus): Promise<Course> {
  const result = await api.post<{ course: Course }>(`/admin/courses/${id}/status`, { status });
  return result.course;
}

export async function deleteCourse(id: string): Promise<void> {
  await api.delete<{ message: string }>(`/admin/courses/${id}`);
}
