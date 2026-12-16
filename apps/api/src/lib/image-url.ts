import { z } from "zod";

// Images are either uploaded through this API or hosted elsewhere over https.
export const imageUrlSchema = z
  .string()
  .trim()
  .max(500, "Use 500 characters or fewer")
  .refine(
    (value) => /^https:\/\/\S+$/.test(value) || /^\/api\/v1\/uploads\/images\/[A-Za-z0-9._-]+$/.test(value),
    "Use an uploaded image or an https link",
  )
  .nullable();
