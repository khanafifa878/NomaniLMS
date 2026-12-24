import type { Pagination } from "@/features/users/types";

export type DuaCategoryKind = "GENERAL" | "MORNING" | "EVENING" | "AFTER_SALAH";

export interface DuaCategory {
  id: string;
  name: string;
  nameUrdu: string | null;
  slug: string;
  icon: string;
  kind: DuaCategoryKind;
  sortOrder: number;
  isActive: boolean;
  duaCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Dua {
  id: string;
  categoryId: string;
  title: string;
  titleUrdu: string | null;
  arabic: string;
  transliteration: string | null;
  translationUrdu: string | null;
  translationEnglish: string | null;
  reference: string | null;
  virtue: string | null;
  repeatCount: number;
  sortOrder: number;
  isPublished: boolean;
  featuredOn: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; nameUrdu: string | null; kind: DuaCategoryKind };
}

export interface DuaListResponse {
  items: Dua[];
  pagination: Pagination;
}