import { api } from "@/lib/api";
import type { CourseDetail } from "./types";

export async function fetchCourse(id: string): Promise<CourseDetail> {
  const result = await api<{ course: CourseDetail }>(`/student/courses/${id}`);
  return result.course;
}

export function requestEnrollment(batchId: string) {
  return api<{ enrollment: { id: string; status: string } }>("/student/enrollments", {
    method: "POST",
    body: { batchId },
  });
}
