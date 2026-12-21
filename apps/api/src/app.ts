import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { loginLimiter, registerLimiter } from "./middleware/rate-limit";
import { authRouter } from "./modules/auth/auth.routes";
import { passwordRouter } from "./modules/auth/password.routes";
import { profileRouter } from "./modules/auth/profile.routes";
import { sessionRouter } from "./modules/auth/session.routes";
import { categoriesRouter } from "./modules/categories/categories.routes";
import { batchesRouter } from "./modules/batches/batches.routes";
import { coursesRouter } from "./modules/courses/courses.routes";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes";
import { enrollmentsRouter } from "./modules/enrollments/enrollments.routes";
import { centersRouter } from "./modules/centers/centers.routes";
import { studentRouter } from "./modules/student/student.routes";
import { duaCategoriesAdminRouter, duasAdminRouter } from "./modules/duas/duas.routes";
import { studentDuasRouter } from "./modules/duas/student-duas.routes";
import { UPLOADS_DIR, uploadsRouter } from "./modules/uploads/uploads.routes";
import { usersRouter } from "./modules/users/users.routes";
import { healthRouter } from "./modules/health/health.routes";

export function createApp() {
  const app = express();

  app.use(pinoHttp({ logger, serializers: { req: (req) => ({ id: req.id, method: req.method, url: req.url }), res: (res) => ({ statusCode: res.statusCode }) } }));
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGINS.split(",").map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/auth/login", loginLimiter);
  app.use("/api/v1/auth/register", registerLimiter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/auth", sessionRouter);
  app.use("/api/v1/auth", passwordRouter);
  app.use("/api/v1/auth", profileRouter);
  app.use("/api/v1/admin/users", usersRouter);
  app.use("/api/v1/admin/categories", categoriesRouter);
  app.use("/api/v1/admin/courses", coursesRouter);
  app.use("/api/v1/admin/batches", batchesRouter);
  app.use("/api/v1/admin/enrollments", enrollmentsRouter);
  app.use("/api/v1/admin/dashboard", dashboardRouter);
  app.use("/api/v1/admin/centers", centersRouter);
  app.use("/api/v1/admin/uploads", uploadsRouter);
  // Images must be viewable from the admin site and from the phone apps, so this one route allows cross-origin use.
  app.use("/api/v1/uploads", (_req, res, next) => { res.setHeader("Cross-Origin-Resource-Policy", "cross-origin"); next(); }, express.static(UPLOADS_DIR, { maxAge: "7d", index: false, dotfiles: "deny" }));
app.use("/api/v1/student/duas", studentDuasRouter);
  app.use("/api/v1/student", studentRouter);
  app.use("/api/v1/admin/dua-categories", duaCategoriesAdminRouter);
  app.use("/api/v1/admin/duas", duasAdminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
