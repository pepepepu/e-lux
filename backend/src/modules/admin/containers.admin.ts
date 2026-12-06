import type { FastifyInstance } from "fastify";
import { AppError, NotFoundError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import {
  containerCreateSchema,
  containerUpdateSchema,
  moduleCreateSchema,
  moduleUpdateSchema,
  idParams,
  orderedIdsSchema,
  type ContainerCreate,
  type ContainerUpdate,
} from "./admin.schemas";
import {
  assertAllExist,
  assertCanPublishCourse,
  assertCategoriesExist,
  categoryInclude,
  categoryLinks,
  flattenCategories,
  uniqueSlug,
} from "./admin.shared";

type Base = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  isPublished: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
  categories: { category: { id: string; slug: string; name: string; icon: string | null; color: string | null } }[];
};

const baseDto = (item: Base) => ({
  id: item.id,
  slug: item.slug,
  title: item.title,
  description: item.description,
  isPublished: item.isPublished,
  isArchived: item.isArchived,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
  categories: flattenCategories(item.categories),
});

const childSelect = { id: true, title: true, isPublished: true, isArchived: true } as const;

function scalarData(input: ContainerCreate | ContainerUpdate, slug: string | undefined) {
  return {
    ...(input.title !== undefined && { title: input.title }),
    ...(slug !== undefined && { slug }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.isPublished !== undefined && { isPublished: input.isPublished }),
    ...("isArchived" in input && input.isArchived !== undefined && { isArchived: input.isArchived }),
  };
}

export async function formationAdminRoutes(app: FastifyInstance) {
  const slugExists = async (slug: string) => (await prisma.formation.count({ where: { slug } })) > 0;

  const load = async (id: string) => {
    const item = await prisma.formation.findUnique({
      where: { id },
      include: {
        ...categoryInclude,
        modules: {
          orderBy: { orderIndex: "asc" },
          include: { module: { select: { ...childSelect, _count: { select: { courses: true } } } } },
        },
      },
    });
    if (!item) throw new NotFoundError("Formação");
    return {
      ...baseDto(item),
      childCount: item.modules.length,
      children: item.modules.map(({ module: { _count, ...m } }) => ({ ...m, childCount: _count.courses })),
    };
  };

  app.get("/", async () => {
    const items = await prisma.formation.findMany({
      orderBy: { createdAt: "desc" },
      include: { ...categoryInclude, _count: { select: { modules: true } } },
    });
    return { items: items.map((i) => ({ ...baseDto(i), childCount: i._count.modules })) };
  });

  app.get("/:id", async (request) => load(idParams.parse(request.params).id));

  app.post("/", async (request, reply) => {
    const input = containerCreateSchema.parse(request.body);
    await assertCategoriesExist(input.categoryIds);
    const slug = await uniqueSlug(input.slug || input.title, slugExists);
    const created = await prisma.formation.create({
      data: {
        ...scalarData(input, slug),
        title: input.title,
        slug,
        categories: { create: categoryLinks(input.categoryIds) },
      },
    });
    return reply.status(201).send(await load(created.id));
  });

  app.patch("/:id", async (request) => {
    const { id } = idParams.parse(request.params);
    const input = containerUpdateSchema.parse(request.body);
    const current = await prisma.formation.findUnique({ where: { id } });
    if (!current) throw new NotFoundError("Formação");
    await assertCategoriesExist(input.categoryIds);
    const slug = input.slug ? await uniqueSlug(input.slug, slugExists, current.slug) : undefined;

    await prisma.$transaction([
      prisma.formation.update({ where: { id }, data: scalarData(input, slug) }),
      ...(input.categoryIds
        ? [
            prisma.formationCategory.deleteMany({ where: { formationId: id } }),
            prisma.formationCategory.createMany({
              data: categoryLinks(input.categoryIds).map((link) => ({ formationId: id, ...link })),
            }),
          ]
        : []),
    ]);
    return load(id);
  });

  app.delete("/:id", async (request, reply) => {
    const { id } = idParams.parse(request.params);
    await prisma.formation.delete({ where: { id } }).catch(() => {
      throw new NotFoundError("Formação");
    });
    return reply.status(204).send();
  });

  app.put("/:id/modules", async (request) => {
    const { id } = idParams.parse(request.params);
    const { ids } = orderedIdsSchema.parse(request.body);
    if (!(await prisma.formation.count({ where: { id } }))) throw new NotFoundError("Formação");
    await assertAllExist(await prisma.module.count({ where: { id: { in: ids } } }), ids.length, "módulo");

    await prisma.$transaction([
      prisma.formationModule.deleteMany({ where: { formationId: id } }),
      prisma.formationModule.createMany({
        data: ids.map((moduleId, orderIndex) => ({ formationId: id, moduleId, orderIndex })),
      }),
    ]);
    return load(id);
  });
}

export async function moduleAdminRoutes(app: FastifyInstance) {
  const slugExists = async (slug: string) => (await prisma.module.count({ where: { slug } })) > 0;

  const load = async (id: string) => {
    const item = await prisma.module.findUnique({
      where: { id },
      include: {
        ...categoryInclude,
        courses: {
          orderBy: { orderIndex: "asc" },
          include: { course: { select: { ...childSelect, _count: { select: { lessons: true } } } } },
        },
      },
    });
    if (!item) throw new NotFoundError("Módulo");
    return {
      ...baseDto(item),
      childCount: item.courses.length,
      children: item.courses.map(({ course: { _count, ...c } }) => ({ ...c, childCount: _count.lessons })),
    };
  };

  app.get("/", async () => {
    const items = await prisma.module.findMany({
      orderBy: { createdAt: "desc" },
      include: { ...categoryInclude, _count: { select: { courses: true } } },
    });
    return { items: items.map((i) => ({ ...baseDto(i), childCount: i._count.courses })) };
  });

  app.get("/:id", async (request) => load(idParams.parse(request.params).id));

  app.post("/", async (request, reply) => {
    const input = moduleCreateSchema.parse(request.body);
    await assertCategoriesExist(input.categoryIds);
    const slug = await uniqueSlug(input.slug || input.title, slugExists);
    const created = await prisma.module.create({
      data: {
        ...scalarData(input, slug),
        title: input.title,
        slug,
        categories: { create: categoryLinks(input.categoryIds) },
      },
    });
    return reply.status(201).send(await load(created.id));
  });

  app.patch("/:id", async (request) => {
    const { id } = idParams.parse(request.params);
    const input = moduleUpdateSchema.parse(request.body);
    const current = await prisma.module.findUnique({ where: { id } });
    if (!current) throw new NotFoundError("Módulo");
    await assertCategoriesExist(input.categoryIds);
    const slug = input.slug ? await uniqueSlug(input.slug, slugExists, current.slug) : undefined;

    await prisma.$transaction([
      prisma.module.update({ where: { id }, data: scalarData(input, slug) }),
      ...(input.categoryIds
        ? [
            prisma.moduleCategory.deleteMany({ where: { moduleId: id } }),
            prisma.moduleCategory.createMany({
              data: categoryLinks(input.categoryIds).map((link) => ({ moduleId: id, ...link })),
            }),
          ]
        : []),
    ]);
    return load(id);
  });

  app.delete("/:id", async (request, reply) => {
    const { id } = idParams.parse(request.params);
    await prisma.module.delete({ where: { id } }).catch(() => {
      throw new NotFoundError("Módulo");
    });
    return reply.status(204).send();
  });

  app.put("/:id/courses", async (request) => {
    const { id } = idParams.parse(request.params);
    const { ids } = orderedIdsSchema.parse(request.body);
    if (!(await prisma.module.count({ where: { id } }))) throw new NotFoundError("Módulo");
    await assertAllExist(await prisma.course.count({ where: { id: { in: ids } } }), ids.length, "curso");

    await prisma.$transaction([
      prisma.moduleCourse.deleteMany({ where: { moduleId: id } }),
      prisma.moduleCourse.createMany({
        data: ids.map((courseId, orderIndex) => ({ moduleId: id, courseId, orderIndex })),
      }),
    ]);
    return load(id);
  });
}

export async function courseAdminRoutes(app: FastifyInstance) {
  const slugExists = async (slug: string) => (await prisma.course.count({ where: { slug } })) > 0;
  const activeLessons = (courseId: string) => prisma.lesson.count({ where: { courseId, isArchived: false } });

  const load = async (id: string) => {
    const item = await prisma.course.findUnique({
      where: { id },
      include: {
        ...categoryInclude,
        lessons: {
          orderBy: { orderIndex: "asc" },
          select: { id: true, title: true, isArchived: true, updatedAt: true },
        },
        modules: { include: { module: { select: { id: true, title: true } } } },
      },
    });
    if (!item) throw new NotFoundError("Curso");
    return {
      ...baseDto(item),
      childCount: item.lessons.length,
      children: item.lessons.map((c) => ({ ...c, isPublished: !c.isArchived })),
      usedIn: item.modules.map((m) => m.module),
    };
  };

  app.get("/", async () => {
    const items = await prisma.course.findMany({
      orderBy: { createdAt: "desc" },
      include: { ...categoryInclude, _count: { select: { lessons: true } } },
    });
    return { items: items.map((i) => ({ ...baseDto(i), childCount: i._count.lessons })) };
  });

  app.get("/:id", async (request) => load(idParams.parse(request.params).id));

  app.post("/", async (request, reply) => {
    const input = containerCreateSchema.parse(request.body);
    if (input.isPublished) assertCanPublishCourse(0);
    await assertCategoriesExist(input.categoryIds);
    const slug = await uniqueSlug(input.slug || input.title, slugExists);
    const created = await prisma.course.create({
      data: {
        ...scalarData(input, slug),
        title: input.title,
        slug,
        categories: { create: categoryLinks(input.categoryIds) },
      },
    });
    return reply.status(201).send(await load(created.id));
  });

  app.patch("/:id", async (request) => {
    const { id } = idParams.parse(request.params);
    const input = containerUpdateSchema.parse(request.body);
    const current = await prisma.course.findUnique({ where: { id } });
    if (!current) throw new NotFoundError("Curso");
    if (input.isPublished === true && !current.isPublished) assertCanPublishCourse(await activeLessons(id));
    await assertCategoriesExist(input.categoryIds);
    const slug = input.slug ? await uniqueSlug(input.slug, slugExists, current.slug) : undefined;

    await prisma.$transaction([
      prisma.course.update({ where: { id }, data: scalarData(input, slug) }),
      ...(input.categoryIds
        ? [
            prisma.courseCategory.deleteMany({ where: { courseId: id } }),
            prisma.courseCategory.createMany({
              data: categoryLinks(input.categoryIds).map((link) => ({ courseId: id, ...link })),
            }),
          ]
        : []),
    ]);
    return load(id);
  });

  app.delete("/:id", async (request, reply) => {
    const { id } = idParams.parse(request.params);
    await prisma.course.delete({ where: { id } }).catch(() => {
      throw new NotFoundError("Curso");
    });
    return reply.status(204).send();
  });

  app.put("/:id/lessons/order", async (request) => {
    const { id } = idParams.parse(request.params);
    const { ids } = orderedIdsSchema.parse(request.body);
    const lessons = await prisma.lesson.findMany({ where: { courseId: id }, select: { id: true } });
    const sameSet = lessons.length === ids.length && lessons.every((c) => ids.includes(c.id));
    if (!sameSet) throw new AppError("Alguma aula da lista não pertence a este curso", 400, "INVALID_REFERENCE");

    await prisma.$transaction([
      ...ids.map((lessonId, i) =>
        prisma.lesson.update({ where: { id: lessonId }, data: { orderIndex: -(i + 1) } }),
      ),
      ...ids.map((lessonId, i) => prisma.lesson.update({ where: { id: lessonId }, data: { orderIndex: i } })),
    ]);
    return load(id);
  });
}
