import { api } from "@/lib/api";
import type { MyEnrollment } from "./types";

export async function fetchMyEnrollments(): Promise<MyEnrollment[]> {
  const result = await api<{ items: MyEnrollment[] }>("/student/enrollments");
  return result.items;
}
