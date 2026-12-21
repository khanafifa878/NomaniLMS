import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { prisma } from "../../lib/prisma";
import { isUniqueViolation } from "../../lib/prisma-errors";
import { uniqueSlug } from "../../lib/slug";
import type {
  CreateDuaCategoryInput,
  CreateDuaInput,
  ListDuasQuery,
  UpdateDuaCategoryInput,
  UpdateDuaInput,
} from "./duas.schemas";

const categorySelect = {
  id: true,
  name: true,
  nameUrdu: true,
  slug: true,
  icon: true,
  kind: true,
  sortOrder: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { duas: true } },
} as const;

const duaSelect = {
  id: true,
  categoryId: true,
  title: true,
  titleUrdu: true,
  arabic: true,
  transliteration: true,
  translationUrdu: true,
  translationEnglish: true,
  reference: true,
  virtue: true,
  repeatCount: true,
  sortOrder: true,
  isPublished: true,
  featuredOn: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, nameUrdu: true, kind: true } },
} as const;

function categoryDto<T extends { _count: { duas: number } }>(row: T) {
  const { _count, ...rest } = row;
  return { ...rest, duaCount: _count.duas };
}

const nameTaken = () => AppError.conflict("A category with this name already exists");

const toDate = (value: string | null | undefined): Date | null | undefined =>
  value === undefined ? undefined : value === null ? null : new Date(`${value}T00:00:00.000Z`);

async function assertCategoryNameFree(name: string, exceptId?: string): Promise<void> {
  const clash = await prisma.duaCategory.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { NOT: { id: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw nameTaken();
}

async function requireCategory(id: string): Promise<void> {
  const found = await prisma.duaCategory.findUnique({ where: { id }, select: { id: true } });
  if (!found) {
    throw new AppError(400, "Choose a valid category", "VALIDATION_ERROR", [
      { path: "categoryId", message: "Choose a valid category" },
    ]);
  }
}

// ---------- categories ----------
export async function listDuaCategories() {
  const rows = await prisma.duaCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: categorySelect,
  });
  return rows.map(categoryDto);
}

export async function createDuaCategory(actorId: string, input: CreateDuaCategoryInput, ipAddress?: string) {
  await assertCategoryNameFree(input.name);
  const slug = await uniqueSlug(
    input.name,
    "dua-category",
    async (candidate) =>
      (await prisma.duaCategory.findUnique({ where: { slug: candidate }, select: { id: true } })) !== null,
  );

  try {
    const row = await prisma.duaCategory.create({
      data: {
        name: input.name,
        nameUrdu: input.nameUrdu ?? null,
        slug,
        icon: input.icon,
        kind: input.kind,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      },
      select: categorySelect,
    });
    await writeAudit({
      actorId,
      action: "DUA_CATEGORY_CREATED",
      entityType: "DuaCategory",
      entityId: row.id,
      metadata: { name: row.name },
      ipAddress,
    });
    return categoryDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw nameTaken();
    throw error;
  }
}

export async function updateDuaCategory(actorId: string, id: string, input: UpdateDuaCategoryInput, ipAddress?: string) {
  const existing = await prisma.duaCategory.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw AppError.notFound("Category not found");
  if (input.name) await assertCategoryNameFree(input.name, id);

  try {
    const row = await prisma.duaCategory.update({
      where: { id },
      data: {
        name: input.name,
        nameUrdu: input.nameUrdu,
        icon: input.icon,
        kind: input.kind,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      },
      select: categorySelect,
    });
    await writeAudit({
      actorId,
      action: "DUA_CATEGORY_UPDATED",
      entityType: "DuaCategory",
      entityId: id,
      metadata: { fields: Object.keys(input).join(",") },
      ipAddress,
    });
    return categoryDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw nameTaken();
    throw error;
  }
}

export async function deleteDuaCategory(actorId: string, id: string, ipAddress?: string) {
  const existing = await prisma.duaCategory.findUnique({
    where: { id },
    select: { id: true, name: true, _count: { select: { duas: true } } },
  });
  if (!existing) throw AppError.notFound("Category not found");
  if (existing._count.duas > 0) {
    throw AppError.conflict(
      `This category has ${existing._count.duas} dua(s) and cannot be deleted. Deactivate it instead.`,
    );
  }
  await prisma.duaCategory.delete({ where: { id } });
  await writeAudit({
    actorId,
    action: "DUA_CATEGORY_DELETED",
    entityType: "DuaCategory",
    entityId: id,
    metadata: { name: existing.name },
    ipAddress,
  });
}

// ---------- duas ----------
export async function listDuas(query: ListDuasQuery) {
  const search = query.search;
  const where = {
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.published ? { isPublished: query.published === "true" } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { titleUrdu: { contains: search, mode: "insensitive" as const } },
            { translationEnglish: { contains: search, mode: "insensitive" as const } },
            { arabic: { contains: search } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.dua.count({ where }),
    prisma.dua.findMany({
      where,
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { title: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: duaSelect,
    }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getDua(id: string) {
  const row = await prisma.dua.findUnique({ where: { id }, select: duaSelect });
  if (!row) throw AppError.notFound("Dua not found");
  return row;
}

export async function createDua(actorId: string, input: CreateDuaInput, ipAddress?: string) {
  await requireCategory(input.categoryId);

  const row = await prisma.dua.create({
    data: {
      categoryId: input.categoryId,
      title: input.title,
      titleUrdu: input.titleUrdu ?? null,
      arabic: input.arabic,
      transliteration: input.transliteration ?? null,
      translationUrdu: input.translationUrdu ?? null,
      translationEnglish: input.translationEnglish ?? null,
      reference: input.reference ?? null,
      virtue: input.virtue ?? null,
      repeatCount: input.repeatCount ?? 1,
      sortOrder: input.sortOrder ?? 0,
      isPublished: input.isPublished ?? false,
      featuredOn: toDate(input.featuredOn) ?? null,
    },
    select: duaSelect,
  });

  await writeAudit({
    actorId,
    action: "DUA_CREATED",
    entityType: "Dua",
    entityId: row.id,
    metadata: { title: row.title },
    ipAddress,
  });
  return row;
}

export async function updateDua(actorId: string, id: string, input: UpdateDuaInput, ipAddress?: string) {
  const existing = await prisma.dua.findUnique({ where: { id }, select: { id: true, arabic: true, categoryId: true } });
  if (!existing) throw AppError.notFound("Dua not found");
  if (input.categoryId && input.categoryId !== existing.categoryId) await requireCategory(input.categoryId);

  // Changed Arabic text must be checked again, so its reviewed mark is cleared.
  const arabicChanged = input.arabic !== undefined && input.arabic !== existing.arabic;

  const row = await prisma.dua.update({
    where: { id },
    data: {
      categoryId: input.categoryId,
      title: input.title,
      titleUrdu: input.titleUrdu,
      arabic: input.arabic,
      transliteration: input.transliteration,
      translationUrdu: input.translationUrdu,
      translationEnglish: input.translationEnglish,
      reference: input.reference,
      virtue: input.virtue,
      repeatCount: input.repeatCount,
      sortOrder: input.sortOrder,
      isPublished: input.isPublished,
      featuredOn: toDate(input.featuredOn),
      ...(arabicChanged ? { reviewedAt: null } : {}),
    },
    select: duaSelect,
  });

  await writeAudit({
    actorId,
    action: "DUA_UPDATED",
    entityType: "Dua",
    entityId: id,
    metadata: { fields: Object.keys(input).join(",") },
    ipAddress,
  });
  return row;
}

export async function setDuaReviewed(actorId: string, id: string, reviewed: boolean, ipAddress?: string) {
  const existing = await prisma.dua.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw AppError.notFound("Dua not found");

  const row = await prisma.dua.update({
    where: { id },
    data: { reviewedAt: reviewed ? new Date() : null },
    select: duaSelect,
  });
  await writeAudit({
    actorId,
    action: reviewed ? "DUA_REVIEWED" : "DUA_REVIEW_CLEARED",
    entityType: "Dua",
    entityId: id,
    ipAddress,
  });
  return row;
}

export async function deleteDua(actorId: string, id: string, ipAddress?: string) {
  const existing = await prisma.dua.findUnique({ where: { id }, select: { id: true, title: true } });
  if (!existing) throw AppError.notFound("Dua not found");
  await prisma.dua.delete({ where: { id } });
  await writeAudit({
    actorId,
    action: "DUA_DELETED",
    entityType: "Dua",
    entityId: id,
    metadata: { title: existing.title },
    ipAddress,
  });
}