import { api } from "@/lib/api";
import type { StudentDua, StudentDuaCategory } from "./types";

export async function fetchDuaCategories(): Promise<StudentDuaCategory[]> {
  const result = await api<{ items: StudentDuaCategory[] }>("/student/duas/categories");
  return result.items;
}

export async function fetchAllDuas(): Promise<StudentDua[]> {
  const result = await api<{ items: StudentDua[] }>("/student/duas");
  return result.items;
}

export async function fetchDuaOfTheDay(): Promise<StudentDua | null> {
  const result = await api<{ dua: StudentDua | null }>("/student/duas/today");
  return result.dua;
}

export function setDuaFavorite(id: string, on: boolean) {
  return api<{ isFavorite: boolean }>(`/student/duas/${id}/favorite`, { method: on ? "PUT" : "DELETE" });
}