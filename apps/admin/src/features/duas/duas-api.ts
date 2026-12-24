import { api } from "@/lib/api";
import type { Dua, DuaCategory, DuaListResponse } from "./types";

export interface FetchDuasParams {
  search: string;
  published: string;
  categoryId: string;
  page: number;
  pageSize: number;
}

export function fetchDuas(params: FetchDuasParams): Promise<DuaListResponse> {
  const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  if (params.search) query.set("search", params.search);
  if (params.published) query.set("published", params.published);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  return api.get<DuaListResponse>(`/admin/duas?${query.toString()}`);
}

export async function fetchDuaCategories(): Promise<DuaCategory[]> {
  const result = await api.get<{ items: DuaCategory[] }>("/admin/dua-categories");
  return result.items;
}

export async function saveDua(id: string | null, payload: unknown): Promise<Dua> {
  const result = id
    ? await api.patch<{ dua: Dua }>(`/admin/duas/${id}`, payload)
    : await api.post<{ dua: Dua }>("/admin/duas", payload);
  return result.dua;
}

export async function setDuaReviewed(id: string, reviewed: boolean): Promise<Dua> {
  const result = await api.post<{ dua: Dua }>(`/admin/duas/${id}/review`, { reviewed });
  return result.dua;
}

export async function deleteDua(id: string): Promise<void> {
  await api.delete<{ message: string }>(`/admin/duas/${id}`);
}