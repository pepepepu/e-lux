import type { FastifyInstance } from "fastify";
import { prisma } from "../../lib/prisma";
import { loadEnrollmentScope } from "../progress/enrollment";

const visible = { isPublished: true, isArchived: false } as const;

const categorySelect = {
  categories: {
    select: { category: { select: { slug: true, name: true, icon: true, color: true } } },
    orderBy: { orderIndex: "asc" },
  },
} as const;

type WithCategories = { categories: { category: { slug: string; name: string; icon: string | null } }[] };
const flattenCategories = (item: WithCategories) => item.categories.map((c) => c.category);

export async function catalogRoutes(app: FastifyInstance) {
  app.get("/", { preHandler: app.authenticate }, async (request) => {
    const [scope, categories, formations, modules, courses] = await Promise.all([
      loadEnrollmentScope(request.user.sub),
      prisma.category.findMany({ select: { slug: true, name: true, icon: true, color: true }, orderBy: { name: "asc" } }),

      prisma.formation.findMany({
        where: visible,
        orderBy: { title: "asc" },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          ...categorySelect,
          _count: { select: { modules: { where: { module: visible } } } },
        },
      }),

      prisma.module.findMany({
        where: visible,
        orderBy: { title: "asc" },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          ...categorySelect,
          formations: {
            where: { formation: visible },
            select: { formation: { select: { id: true, title: true } } },
          },
          _count: { select: { courses: { where: { course: visible } } } },
        },
      }),

      prisma.course.findMany({
        where: visible,
        orderBy: { title: "asc" },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          ...categorySelect,
          modules: {
            where: { module: visible },
            select: { module: { select: { id: true, title: true } } },
          },
          _count: { select: { lessons: { where: { isArchived: false } } } },
        },
      }),
    ]);

    return {
      categories,
      formations: formations.map(({ _count, ...f }) => ({
        ...f,
        categories: flattenCategories(f),
        moduleCount: _count.modules,
        isEnrolled: scope.direct.formations.has(f.id),
      })),
      modules: modules.map(({ _count, formations: parents, ...m }) => ({
        ...m,
        categories: flattenCategories(m),
        formations: parents.map((p) => p.formation),
        courseCount: _count.courses,
        isEnrolled: scope.moduleIds.has(m.id),
      })),
      courses: courses.map(({ _count, modules: parents, ...c }) => ({
        ...c,
        categories: flattenCategories(c),
        modules: parents.map((p) => p.module),
        lessonCount: _count.lessons,
        isEnrolled: scope.courseIds.has(c.id),
      })),
    };
  });
}
