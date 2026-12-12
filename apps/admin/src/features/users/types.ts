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

export type Gender = "MALE" | "FEMALE" | "OTHER";

export interface StudentProfileDetail {
  id: string;
  studentCode: string;
  dateOfBirth: string | null;
  gender: Gender | null;
  guardianName: string | null;
  guardianPhone: string | null;
  addressLine: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
}

export interface TeacherProfileDetail {
  employeeCode: string;
  qualification: string | null;
  specialization: string | null;
  bio: string | null;
  experienceYears: number | null;
  joinedOn: string | null;
}

export interface UserDetail {
  id: string;
  role: UserRole;
  status: UserStatus;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  studentProfile: StudentProfileDetail | null;
  teacherProfile: TeacherProfileDetail | null;
}
