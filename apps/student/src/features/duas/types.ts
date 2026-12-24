export type DuaCategoryKind = "GENERAL" | "MORNING" | "EVENING" | "AFTER_SALAH";

export interface StudentDuaCategory {
  id: string;
  name: string;
  nameUrdu: string | null;
  slug: string;
  icon: string;
  kind: DuaCategoryKind;
  duaCount: number;
}

export interface StudentDua {
  id: string;
  title: string;
  titleUrdu: string | null;
  arabic: string;
  transliteration: string | null;
  translationUrdu: string | null;
  translationEnglish: string | null;
  reference: string | null;
  virtue: string | null;
  repeatCount: number;
  category: { id: string; name: string; nameUrdu: string | null; kind: DuaCategoryKind; icon: string };
  isFavorite: boolean;
}