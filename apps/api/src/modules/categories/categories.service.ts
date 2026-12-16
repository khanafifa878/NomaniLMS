import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { isUniqueViolation } from "../../lib/prisma-errors";
import { prisma } from "../../lib/prisma";
import { uniqueSlug } from "../../lib/slug";
import type { CreateCategoryInput, UpdateCategoryInput } from "./categories.schemas";

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  imageUrl: true,
  sortOrder: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { courses: true } },
} as const;

function toDto<T extends { _count: { courses: number } }>(row: T) {
  const { _count, ...rest } = row;
  return { ...rest, courseCount: _count.courses };
}

const nameTaken = () => AppError.conflict("A category with this name already exists");

async function assertNameFree(name: string, exceptId?: string): Promise<void> {
  const clash = await prisma.category.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { NOT: { id: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw nameTaken();
}

export async function listCategories() {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: categorySelect,
  });
  return rows.map(toDto);
}

export async function createCategory(actorId: string, input: CreateCategoryInput, ipAddress?: string) {
  await assertNameFree(input.name);

  const slug = await uniqueSlug(
    input.name,
    "category",
    async (candidate) =>
      (await prisma.category.findUnique({ where: { slug: candidate }, select: { id: true } })) !== null,
  );

  try {
    const row = await prisma.category.create({
      data: {
        name: input.name,
        slug,
        description: input.description ?? null,
        imageUrl: input.imageUrl ?? null,
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      },
      select: categorySelect,
    });

    await writeAudit({
      actorId,
      action: "CATEGORY_CREATED",
      entityType: "Category",
      entityId: row.id,
      metadata: { name: row.name },
      ipAddress,
    });

    return toDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw nameTaken();
    throw error;
  }
}

export async function updateCategory(
  actorId: string,
  id: string,
  input: UpdateCategoryInput,
  ipAddress?: string,
) {
  const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw AppError.notFound("Category not found");

  if (input.name) await assertNameFree(input.name, id);

  try {
    // The slug is kept when a category is renamed so existing links keep working.
    const row = await prisma.category.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        sortOrder: input.sortOrder,
        imageUrl: input.imageUrl,
        isActive: input.isActive,
      },
      select: categorySelect,
    });

    await writeAudit({
      actorId,
      action: "CATEGORY_UPDATED",
      entityType: "Category",
      entityId: id,
      metadata: { fields: Object.keys(input).join(",") },
      ipAddress,
    });

    return toDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw nameTaken();
    throw error;
  }
}

export async function deleteCategory(actorId: string, id: string, ipAddress?: string) {
  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true, name: true, _count: { select: { courses: true } } },
  });
  if (!existing) throw AppError.notFound("Category not found");

  if (existing._count.courses > 0) {
    throw AppError.conflict(
      `This category has ${existing._count.courses} course(s) and cannot be deleted. Deactivate it instead.`,
    );
  }

  await prisma.category.delete({ where: { id } });

  await writeAudit({
    actorId,
    action: "CATEGORY_DELETED",
    entityType: "Category",
    entityId: id,
    metadata: { name: existing.name },
    ipAddress,
  });
}
