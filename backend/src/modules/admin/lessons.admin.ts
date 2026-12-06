import type { FastifyInstance } from "fastify";
import { ConflictError, NotFoundError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { lessonCreateSchema, lessonUpdateSchema, idParams } from "./admin.schemas";
import { slugify, uniqueSlug } from "./admin.shared";

// ---------------------------------------------------------------------
// Aulas (conteúdo em Markdown)
//   GET    /admin/lessons/:id     com contentMd
//   POST   /admin/lessons         { courseId, title, contentMd } → vai para o fim do curso
//   PATCH  /admin/lessons/:id     { title?, contentMd?, isArchived? }
//   DELETE /admin/lessons/:id
// ---------------------------------------------------------------------

const lessonDto = (c: {
  id: string;
  courseId: string;
  title: string;
  slug: string;
  contentMd: string;
  orderIndex: number;
  isArchived: boolean;
  updatedAt: Date;
  course: { id: string; title: string };
}) => ({
  id: c.id,
  courseId: c.courseId,
  course: c.course,
  title: c.title,
  slug: c.slug,
  contentMd: c.contentMd,
  orderIndex: c.orderIndex,
  isArchived: c.isArchived,
  updatedAt: c.updatedAt,
});

const include = { course: { select: { id: true, title: true } } } as const;

export async function lessonAdminRoutes(app: FastifyInstance) {
  const slugExistsIn = (courseId: string) => async (slug: string) =>
    (await prisma.lesson.count({ where: { courseId, slug } })) > 0;

  app.get("/:id", async (request) => {
    const { id } = idParams.parse(request.params);
    const lesson = await prisma.lesson.findUnique({ where: { id }, include });
    if (!lesson) throw new NotFoundError("Aula");
    return lessonDto(lesson);
  });

  app.post("/", async (request, reply) => {
    const input = lessonCreateSchema.parse(request.body);
    const course = await prisma.course.findUnique({ where: { id: input.courseId } });
    if (!course) throw new NotFoundError("Curso");

    const last = await prisma.lesson.aggregate({ where: { courseId: course.id }, _max: { orderIndex: true } });
    const slug = await uniqueSlug(input.title, slugExistsIn(course.id));

    const lesson = await prisma.lesson.create({
      data: {
        courseId: course.id,
        title: input.title,
        slug,
        contentMd: input.contentMd,
        orderIndex: (last._max.orderIndex ?? -1) + 1,
      },
      include,
    });
    return reply.status(201).send(lessonDto(lesson));
  });

  app.patch("/:id", async (request) => {
    const { id } = idParams.parse(request.params);
    const input = lessonUpdateSchema.parse(request.body);
    const current = await prisma.lesson.findUnique({ where: { id }, include: { course: true } });
    if (!current) throw new NotFoundError("Aula");

    // Arquivar a última aula ativa de um curso publicado deixaria o curso vazio
    if (input.isArchived === true && !current.isArchived && current.course.isPublished) {
      const active = await prisma.lesson.count({ where: { courseId: current.courseId, isArchived: false } });
      if (active <= 1) {
        throw new ConflictError("Esta é a última aula ativa de um curso publicado. Despublique o curso antes.");
      }
    }

    const slug =
      input.title && slugify(input.title) !== current.slug
        ? await uniqueSlug(input.title, slugExistsIn(current.courseId), current.slug)
        : undefined;

    const lesson = await prisma.lesson.update({
      where: { id },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(slug !== undefined && { slug }),
        ...(input.contentMd !== undefined && { contentMd: input.contentMd }),
        ...(input.isArchived !== undefined && { isArchived: input.isArchived }),
      },
      include,
    });
    return lessonDto(lesson);
  });

  app.delete("/:id", async (request, reply) => {
    const { id } = idParams.parse(request.params);
    const current = await prisma.lesson.findUnique({ where: { id }, include: { course: true } });
    if (!current) throw new NotFoundError("Aula");
    if (current.course.isPublished && !current.isArchived) {
      const active = await prisma.lesson.count({ where: { courseId: current.courseId, isArchived: false } });
      if (active <= 1) {
        throw new ConflictError("Esta é a última aula ativa de um curso publicado. Despublique o curso antes.");
      }
    }
    await prisma.lesson.delete({ where: { id } });
    return reply.status(204).send();
  });
}
