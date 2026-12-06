import type { FastifyInstance } from "fastify";
import { categoryAdminRoutes } from "./categories.admin";
import { lessonAdminRoutes } from "./lessons.admin";
import { courseAdminRoutes, formationAdminRoutes, moduleAdminRoutes } from "./containers.admin";

export async function adminRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.requireRole("TEACHER"));

  await app.register(formationAdminRoutes, { prefix: "/formations" });
  await app.register(moduleAdminRoutes, { prefix: "/modules" });
  await app.register(courseAdminRoutes, { prefix: "/courses" });
  await app.register(lessonAdminRoutes, { prefix: "/lessons" });
  await app.register(categoryAdminRoutes, { prefix: "/categories" });
}
