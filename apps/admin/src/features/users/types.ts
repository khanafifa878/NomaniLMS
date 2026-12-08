import type { UserRole } from "@/lib/api";

export type ManagedRole = "STUDENT" | "TEACHER";
export type UserStatus = "PENDING" | "ACTIVE" | "SUSPENDED";

export interface UserListItem {
  id: string;
  role: UserRole;
  status: UserStatus;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  studentProfile: { studentCode: string } | null;
  teacherProfile: { employeeCode: string } | null;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface UserListResponse {
  items: UserListItem[];
  pagination: Pagination;
}
