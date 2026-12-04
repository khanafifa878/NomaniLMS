import { rateLimit } from "express-rate-limit";
import { AppError } from "../lib/app-error";

function createLimiter(
  windowMinutes: number,
  limit: number,
  message: string,
  skipSuccessfulRequests = false,
) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (_req, _res, next) => next(new AppError(429, message, "RATE_LIMITED")),
  });
}

// Only failed logins count, so normal use is never blocked.
export const loginLimiter = createLimiter(
  15,
  10,
  "Too many login attempts. Please try again in a few minutes.",
  true,
);
export const registerLimiter = createLimiter(60, 10, "Too many sign-up attempts. Please try again later.");
export const refreshLimiter = createLimiter(15, 60, "Too many requests. Please try again shortly.");
export const passwordLimiter = createLimiter(15, 10, "Too many attempts. Please try again in a few minutes.", true);
