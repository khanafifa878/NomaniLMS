import { z } from "zod";

const refreshTokenSchema = z
  .string()
  .trim()
  .min(20, "Invalid refresh token")
  .max(200, "Invalid refresh token");

export const refreshSchema = z.object({
  refreshToken: refreshTokenSchema,
  deviceName: z.string().trim().max(100).optional(),
});

export const logoutSchema = z.object({
  refreshToken: refreshTokenSchema,
});

export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
