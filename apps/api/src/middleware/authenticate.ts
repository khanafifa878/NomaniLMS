import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { UserStatus } from "../generated/prisma/client";
import { AppError } from "../lib/app-error";
import { prisma } from "../lib/prisma";
import { verifyAccessToken } from "../lib/tokens";
import type { AccessTokenPayload } from "../lib/tokens";

export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.get("authorization");
  if (!header?.startsWith("Bearer ")) {
    next(AppError.unauthorized());
    return;
  }

  let payload: AccessTokenPayload;
  try {
    payload = verifyAccessToken(header.slice(7));
  } catch (error) {
    next(
      error instanceof jwt.TokenExpiredError
        ? new AppError(401, "Access token expired", "TOKEN_EXPIRED")
        : AppError.unauthorized("Invalid access token"),
    );
    return;
  }

  // Check the database every time so suspended users and role changes apply immediately.
  const user = await prisma.user.findFirst({
    where: { id: payload.sub, deletedAt: null },
    select: { id: true, role: true, status: true },
  });

  if (!user || user.status !== UserStatus.ACTIVE) {
    next(AppError.unauthorized("Account is not active"));
    return;
  }

  req.auth = { userId: user.id, role: user.role };
  next();
};
