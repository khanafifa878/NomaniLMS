import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { isUniqueViolation } from "../../lib/prisma-errors";
import { prisma } from "../../lib/prisma";
import type { CreateCenterInput, UpdateCenterInput } from "./centers.schemas";

const centerSelect = {
  id: true,
  name: true,
  code: true,
  addressLine: true,
  city: true,
  state: true,
  postalCode: true,
  phone: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { batches: true } },
} as const;

function toDto<T extends { _count: { batches: number } }>(row: T) {
  const { _count, ...rest } = row;
  return { ...rest, batchCount: _count.batches };
}

const codeTaken = () => AppError.conflict("A center with this code already exists");

export async function listCenters() {
  const rows = await prisma.center.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: centerSelect,
  });
  return rows.map(toDto);
}

export async function createCenter(actorId: string, input: CreateCenterInput, ipAddress?: string) {
  if (await prisma.center.findUnique({ where: { code: input.code }, select: { id: true } })) {
    throw codeTaken();
  }

  try {
    const row = await prisma.center.create({
      data: {
        name: input.name,
        code: input.code,
        addressLine: input.addressLine ?? null,
        city: input.city ?? null,
        state: input.state ?? null,
        postalCode: input.postalCode ?? null,
        phone: input.phone ?? null,
        isActive: input.isActive ?? true,
      },
      select: centerSelect,
    });

    await writeAudit({
      actorId,
      action: "CENTER_CREATED",
      entityType: "Center",
      entityId: row.id,
      metadata: { name: row.name, code: row.code },
      ipAddress,
    });

    return toDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw codeTaken();
    throw error;
  }
}

export async function updateCenter(
  actorId: string,
  id: string,
  input: UpdateCenterInput,
  ipAddress?: string,
) {
  const existing = await prisma.center.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw AppError.notFound("Center not found");

  if (
    input.code &&
    (await prisma.center.findFirst({
      where: { code: input.code, NOT: { id } },
      select: { id: true },
    }))
  ) {
    throw codeTaken();
  }

  try {
    const row = await prisma.center.update({
      where: { id },
      data: {
        name: input.name,
        code: input.code,
        addressLine: input.addressLine,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        phone: input.phone,
        isActive: input.isActive,
      },
      select: centerSelect,
    });

    await writeAudit({
      actorId,
      action: "CENTER_UPDATED",
      entityType: "Center",
      entityId: id,
      metadata: { fields: Object.keys(input).join(",") },
      ipAddress,
    });

    return toDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw codeTaken();
    throw error;
  }
}

export async function deleteCenter(actorId: string, id: string, ipAddress?: string) {
  const existing = await prisma.center.findUnique({
    where: { id },
    select: { id: true, name: true, code: true, _count: { select: { batches: true } } },
  });
  if (!existing) throw AppError.notFound("Center not found");

  if (existing._count.batches > 0) {
    throw AppError.conflict(
      `This center has ${existing._count.batches} batch(es) and cannot be deleted. Deactivate it instead.`,
    );
  }

  await prisma.center.delete({ where: { id } });

  await writeAudit({
    actorId,
    action: "CENTER_DELETED",
    entityType: "Center",
    entityId: id,
    metadata: { name: existing.name, code: existing.code },
    ipAddress,
  });
}
