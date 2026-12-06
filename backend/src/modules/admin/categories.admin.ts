import type { FastifyInstance } from "fastify";
import { ConflictError, NotFoundError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { categoryCreateSchema, categoryUpdateSchema, idParams } from "./admin.schemas";
import { slugify } from "./admin.shared";

// GET    /admin/categories        com contagem de uso
// POST   /admin/categories        { name, icon?, color? }
// PATCH  /admin/categories/:id    { name?, icon?, color? }   (o slug não muda: as cores padrão dependem dele)
// DELETE /admin/categories/:id    remove a categoria dos itens que a usam
type CategoryRow = { id: string; slug: string; name: string; icon: string | null; color: string | null };
const dto = (c: CategoryRow) => ({ id: c.id, slug: c.slug, name: c.name, icon: c.icon, color: c.color });

export async function categoryAdminRoutes(app: FastifyInstance) {
  app.get("/", async () => {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { formations: true, modules: true, courses: true } } },
    });
    return {
      items: categories.map(({ _count, ...c }) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        icon: c.icon,
        color: c.color,
        usage: _count.formations + _count.modules + _count.courses,
      })),
    };
  });

  app.post("/", async (request, reply) => {
    const { name, icon, color } = categoryCreateSchema.parse(request.body);
    const slug = slugify(name);
    const exists = await prisma.category.findFirst({ where: { OR: [{ slug }, { name }] } });
    if (exists) throw new ConflictError("Já existe uma categoria com esse nome");
    const category = await prisma.category.create({ data: { name, slug, icon: icon ?? null, color: color ?? null } });
    return reply.status(201).send({ ...dto(category), usage: 0 });
  });

  app.patch("/:id", async (request) => {
    const { id } = idParams.parse(request.params);
    const { name, icon, color } = categoryUpdateSchema.parse(request.body);
    if (name) {
      const clash = await prisma.category.findFirst({ where: { name, NOT: { id } } });
      if (clash) throw new ConflictError("Já existe uma categoria com esse nome");
    }
    const category = await prisma.category
      .update({
        where: { id },
        data: {
          ...(name !== undefined && { name }),
          ...(icon !== undefined && { icon }),
          ...(color !== undefined && { color }),
        },
      })
      .catch(() => {
        throw new NotFoundError("Categoria");
      });
    return dto(category);
  });

  app.delete("/:id", async (request, reply) => {
    const { id } = idParams.parse(request.params);
    await prisma.category.delete({ where: { id } }).catch(() => {
      throw new NotFoundError("Categoria");
    });
    return reply.status(204).send();
  });
}
