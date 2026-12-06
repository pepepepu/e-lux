import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { NotFoundError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { VISIBLE } from "./progress.repository";

export const ENROLL_MESSAGE =
  "Matricule-se neste curso (ou em um módulo/formação que o inclua) para estudar e salvar seu progresso";

export type EnrollmentScope = {
  direct: { formations: Set<string>; modules: Set<string>; courses: Set<string> };
  moduleIds: Set<string>;
  courseIds: Set<string>;
};

export async function loadEnrollmentScope(userId: string): Promise<EnrollmentScope> {
  const [courses, modules, formations] = await Promise.all([
    prisma.courseEnrollment.findMany({ where: { userId }, select: { courseId: true } }),
    prisma.moduleEnrollment.findMany({ where: { userId }, select: { moduleId: true } }),
    prisma.formationEnrollment.findMany({ where: { userId }, select: { formationId: true } }),
  ]);

  const direct = {
    courses: new Set(courses.map((c) => c.courseId)),
    modules: new Set(modules.map((m) => m.moduleId)),
    formations: new Set(formations.map((f) => f.formationId)),
  };

  const fromFormations =
    direct.formations.size === 0
      ? []
      : await prisma.formationModule.findMany({
          where: { formationId: { in: [...direct.formations] }, formation: VISIBLE, module: VISIBLE },
          select: { moduleId: true },
        });
  const moduleIds = new Set([...direct.modules, ...fromFormations.map((m) => m.moduleId)]);

  const fromModules =
    moduleIds.size === 0
      ? []
      : await prisma.moduleCourse.findMany({
          where: { moduleId: { in: [...moduleIds] }, module: VISIBLE, course: VISIBLE },
          select: { courseId: true },
        });
  const courseIds = new Set([...direct.courses, ...fromModules.map((c) => c.courseId)]);

  return { direct, moduleIds, courseIds };
}

const params = z.object({
  type: z.enum(["courses", "modules", "formations"]),
  id: z.uuid("ID inválido"),
});

export async function enrollmentRoutes(app: FastifyInstance) {
  app.post("/enrollments/:type/:id", async (request, reply) => {
    const { type, id } = params.parse(request.params);
    const userId = request.user.sub;

    if (type === "courses") {
      if (!(await prisma.course.count({ where: { id, ...VISIBLE } }))) throw new NotFoundError("Curso");
      await prisma.courseEnrollment.upsert({
        where: { userId_courseId: { userId, courseId: id } },
        create: { userId, courseId: id },
        update: {},
      });
    } else if (type === "modules") {
      if (!(await prisma.module.count({ where: { id, ...VISIBLE } }))) throw new NotFoundError("Módulo");
      await prisma.moduleEnrollment.upsert({
        where: { userId_moduleId: { userId, moduleId: id } },
        create: { userId, moduleId: id },
        update: {},
      });
    } else {
      if (!(await prisma.formation.count({ where: { id, ...VISIBLE } }))) throw new NotFoundError("Formação");
      await prisma.formationEnrollment.upsert({
        where: { userId_formationId: { userId, formationId: id } },
        create: { userId, formationId: id },
        update: {},
      });
    }
    return reply.status(201).send({ type, id, isEnrolled: true });
  });

  app.delete("/enrollments/:type/:id", async (request) => {
    const { type, id } = params.parse(request.params);
    const userId = request.user.sub;
    if (type === "courses") await prisma.courseEnrollment.deleteMany({ where: { userId, courseId: id } });
    else if (type === "modules") await prisma.moduleEnrollment.deleteMany({ where: { userId, moduleId: id } });
    else await prisma.formationEnrollment.deleteMany({ where: { userId, formationId: id } });
    return { type, id, isEnrolled: false };
  });
}
