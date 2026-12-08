import { api } from "@/lib/api";
import type { UserDetail } from "./types";

export async function fetchUser(id: string): Promise<UserDetail> {
  const result = await api.get<{ user: UserDetail }>(`/admin/users/${id}`);
  return result.user;
}

export async function changeUserStatus(
  id: string,
  status: "ACTIVE" | "SUSPENDED",
  reason?: string,
): Promise<UserDetail> {
  const result = await api.post<{ user: UserDetail }>(`/admin/users/${id}/status`, {
    status,
    reason: reason || undefined,
  });
  return result.user;
}

export async function resetUserPassword(id: string): Promise<string> {
  const result = await api.post<{ temporaryPassword: string }>(`/admin/users/${id}/reset-password`);
  return result.temporaryPassword;
}

export async function updateUser(id: string, payload: unknown): Promise<UserDetail> {
  const result = await api.patch<{ user: UserDetail }>(`/admin/users/${id}`, payload);
  return result.user;
}
