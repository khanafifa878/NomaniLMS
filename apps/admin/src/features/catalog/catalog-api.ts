import { api } from "@/lib/api";
import type { Category, Center } from "./types";

export async function fetchCategories(): Promise<Category[]> {
  const result = await api.get<{ items: Category[] }>("/admin/categories");
  return result.items;
}

export async function saveCategory(id: string | null, payload: unknown): Promise<Category> {
  const result = id
    ? await api.patch<{ category: Category }>(`/admin/categories/${id}`, payload)
    : await api.post<{ category: Category }>("/admin/categories", payload);
  return result.category;
}

export async function deleteCategory(id: string): Promise<void> {
  await api.delete<{ message: string }>(`/admin/categories/${id}`);
}

export async function fetchCenters(): Promise<Center[]> {
  const result = await api.get<{ items: Center[] }>("/admin/centers");
  return result.items;
}

export async function saveCenter(id: string | null, payload: unknown): Promise<Center> {
  const result = id
    ? await api.patch<{ center: Center }>(`/admin/centers/${id}`, payload)
    : await api.post<{ center: Center }>("/admin/centers", payload);
  return result.center;
}

export async function deleteCenter(id: string): Promise<void> {
  await api.delete<{ message: string }>(`/admin/centers/${id}`);
}
