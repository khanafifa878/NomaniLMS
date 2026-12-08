import { api } from "@/lib/api";
import type { ManagedRole, UserListResponse } from "./types";

export interface FetchUsersParams {
  role: ManagedRole;
  search: string;
  status: string;
  page: number;
  pageSize: number;
}

export function fetchUsers(params: FetchUsersParams): Promise<UserListResponse> {
  const query = new URLSearchParams({
    role: params.role,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);

  return api.get<UserListResponse>(`/admin/users?${query.toString()}`);
}
