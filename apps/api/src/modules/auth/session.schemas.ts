import { z } from "zod";

const refreshTokenSchema = z
  .string()
  .trim()
  .min(20, "Invalid refresh token")
  .max(200, "Invalid refresh token");

// The token is optional in the body because web clients send it in a cookie instead.
export const refreshSchema = z.object({
  refreshToken: refreshTokenSchema.optional(),
  deviceName: z.string().trim().max(100).optional(),
});

export const logoutSchema = z.object({
  refreshToken: refreshTokenSchema.optional(),
});

export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
