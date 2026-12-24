import { AppError } from "../../lib/app-error";
import { prisma } from "../../lib/prisma";
import { DuaCategoryKind } from "../../generated/prisma/client";
import type { StudentDuasQuery } from "./duas.schemas";

function studentSelect(userId: string) {
  return {
    id: true,
    title: true,
    titleUrdu: true,
    arabic: true,
    transliteration: true,
    translationUrdu: true,
    translationEnglish: true,
    reference: true,
    virtue: true,
    repeatCount: true,
    category: { select: { id: true, name: true, nameUrdu: true, kind: true, icon: true } },
    favorites: { where: { userId }, select: { userId: true } },
  } as const;
}

function toStudentDua<T extends { favorites: { userId: string }[] }>(row: T) {
  const { favorites, ...rest } = row;
  return { ...rest, isFavorite: favorites.length > 0 };
}

// India Standard Time has no daylight saving, so the day is the clock plus 5 hours 30 minutes.
function istDay() {
  const key = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const midnight = new Date(`${key}T00:00:00.000Z`);
  return { date: midnight, dayNumber: Math.floor(midnight.getTime() / 86_400_000) };
}

export async function listDuaCategoriesForStudent() {
  const rows = await prisma.duaCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      nameUrdu: true,
      slug: true,
      icon: true,
      kind: true,
      _count: { select: { duas: { where: { isPublished: true } } } },
    },
  });

  const items = rows
    .filter((row) => row._count.duas > 0)
    .map(({ _count, ...category }) => ({ ...category, duaCount: _count.duas }));
  return { items };
}

export async function listDuasForStudent(userId: string, query: StudentDuasQuery) {
  const search = query.search;
  const where = {
    isPublished: true,
    category: { isActive: true },
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.favorites ? { favorites: { some: { userId } } } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { titleUrdu: { contains: search, mode: "insensitive" as const } },
            { transliteration: { contains: search, mode: "insensitive" as const } },
            { translationEnglish: { contains: search, mode: "insensitive" as const } },
            { translationUrdu: { contains: search, mode: "insensitive" as const } },
            { category: { name: { contains: search, mode: "insensitive" as const } } },
            { arabic: { contains: search } },
          ],
        }
      : {}),
  };

  const rows = await prisma.dua.findMany({
    where,
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { title: "asc" }],
    take: 500,
    select: studentSelect(userId),
  });
  return { items: rows.map(toStudentDua) };
}

// The dua scheduled for today, otherwise one that changes every day.
export async function getDuaOfTheDay(userId: string) {
  const today = istDay();

  const scheduled = await prisma.dua.findFirst({
    where: { isPublished: true, featuredOn: today.date, category: { isActive: true } },
    orderBy: { sortOrder: "asc" },
    select: studentSelect(userId),
  });
  if (scheduled) return { dua: toStudentDua(scheduled) };

  const pool = await prisma.dua.findMany({
    where: { isPublished: true, category: { isActive: true, kind: DuaCategoryKind.GENERAL } },
    orderBy: { id: "asc" },
    select: { id: true },
  });
  if (pool.length === 0) return { dua: null };

  const pick = pool[today.dayNumber % pool.length];
  const row = await prisma.dua.findUnique({ where: { id: pick.id }, select: studentSelect(userId) });
  return { dua: row ? toStudentDua(row) : null };
}

export async function setFavorite(userId: string, duaId: string, on: boolean) {
  const dua = await prisma.dua.findFirst({
    where: { id: duaId, isPublished: true, category: { isActive: true } },
    select: { id: true },
  });
  if (!dua) throw AppError.notFound("Dua not found");

  if (on) {
    await prisma.duaFavorite.upsert({
      where: { userId_duaId: { userId, duaId } },
      create: { userId, duaId },
      update: {},
    });
  } else {
    await prisma.duaFavorite.deleteMany({ where: { userId, duaId } });
  }
  return { isFavorite: on };
}