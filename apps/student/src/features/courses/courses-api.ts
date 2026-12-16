import { api } from "@/lib/api";
import type { CourseListResponse, StudentCategory } from "./types";

interface FetchCoursesParams {
  page: number;
  pageSize: number;
  search: string;
  categoryId: string | null;
}

export function fetchCourses({ page, pageSize, search, categoryId }: FetchCoursesParams): Promise<CourseListResponse> {
  let query = `page=${page}&pageSize=${pageSize}`;
  if (search) query += `&search=${encodeURIComponent(search)}`;
  if (categoryId) query += `&categoryId=${encodeURIComponent(categoryId)}`;
  return api<CourseListResponse>(`/student/courses?${query}`);
}

export async function fetchCategories(): Promise<StudentCategory[]> {
  const result = await api<{ items: StudentCategory[] }>("/student/categories");
  return result.items;
}
