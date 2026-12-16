import type { Pagination } from "@/features/users/types";

export type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type DurationUnit = "DAYS" | "WEEKS" | "MONTHS";
export type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface Course {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  durationValue: number;
  durationUnit: DurationUnit;
  feePaise: number;
  currency: string;
  status: CourseStatus;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; isActive: boolean };
  batchCount: number;
}

export interface CourseListResponse {
  items: Course[];
  pagination: Pagination;
}
