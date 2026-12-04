import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { UserRole } from "../generated/prisma/client";
import { env } from "../config/env";

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign({ role: payload.role }, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    subject: payload.sub,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    !Object.values(UserRole).includes(decoded.role as UserRole)
  ) {
    throw new Error("Invalid token payload");
  }

  return { sub: decoded.sub, role: decoded.role as UserRole };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateRefreshToken(): { token: string; tokenHash: string } {
  const token = randomBytes(48).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}
