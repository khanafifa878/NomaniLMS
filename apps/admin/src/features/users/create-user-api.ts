import { api } from "@/lib/api";
import type { UserListItem } from "./types";

export interface CreateUserResult {
  user: UserListItem;
  temporaryPassword: string;
}

export function createUser(payload: unknown): Promise<CreateUserResult> {
  return api.post<CreateUserResult>("/admin/users", payload);
}
