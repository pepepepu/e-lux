import { prisma } from "../../lib/prisma";
import { courseAccess, evaluateTrack, type TrackCourseInput } from "./progress.engine";

// Só o que o aluno pode ver
export const VISIBLE = { isPublished: true, isArchived: false } as const;
export const ACTIVE_LESSON = { isArchived: false } as const;

// Na ordem em que o professor escolheu (a 1ª define o ícone principal)
export const categoriesSelect = {
  categories: {
    select: { category: { select: { slug: true, name: true, icon: true, color: true } } },
    orderBy: { orderIndex: "asc" as const },
  },
};

export const flat = (item: { categories: { category: { slug: string; name: string; icon: string | null } }[] }) =>
  item.categories.map((c) => c.category);

/** Aulas que o usuário concluiu, dentre os IDs informados (1 query). */
export async function completedSet(userId: string, lessonIds: string[]): Promise<Set<string>> {
  if (lessonIds.length === 0) return new Set();
  const rows = await prisma.lessonProgress.findMany({
    where: { userId, lessonId: { in: lessonIds } },
    select: { lessonId: true },
  });
  return new Set(rows.map((r) => r.lessonId));
}

/** Cursos visíveis de um módulo, na ordem, com os IDs das aulas ativas. */
export async function loadModuleTrack(moduleId: string) {
  const mod = await prisma.module.findFirst({
    where: { id: moduleId, ...VISIBLE },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      ...categoriesSelect,
      courses: {
        where: { course: VISIBLE },
        orderBy: { orderIndex: "asc" },
        select: {
          course: {
            select: {
              id: true,
              slug: true,
              title: true,
              description: true,
              ...categoriesSelect,
              lessons: { where: ACTIVE_LESSON, orderBy: { orderIndex: "asc" }, select: { id: true } },
            },
          },
        },
      },
    },
  });
  if (!mod) return null;
  const courses = mod.courses.map((mc) => mc.course);
  const track: TrackCourseInput[] = courses.map((c) => ({ courseId: c.id, lessonIds: c.lessons.map((x) => x.id) }));
  return { module: mod, courses, track };
}

/** Avalia a trilha de um módulo para um usuário. */
export async function evaluateModuleForUser(moduleId: string, userId: string) {
  const loaded = await loadModuleTrack(moduleId);
  if (!loaded) return null;
  const done = await completedSet(userId, loaded.track.flatMap((t) => t.lessonIds));
  return { ...loaded, results: evaluateTrack(loaded.track, done), done };
}

/**
 * Acesso a um curso: concluído OU desbloqueado em algum módulo visível
 * onde ele aparece (curso avulso é livre). Também diz o que falta em cada
 * módulo para desbloquear.
 */
export async function getCourseAccess(courseId: string, userId: string, activeLessonIds: string[]) {
  const done = await completedSet(userId, activeLessonIds);
  const isCompleted = activeLessonIds.length > 0 && activeLessonIds.every((id) => done.has(id));

  const memberships = await prisma.moduleCourse.findMany({
    where: { courseId, module: VISIBLE },
    select: { moduleId: true },
  });

  const perModule = [];
  for (const { moduleId } of memberships) {
    const evaluated = await evaluateModuleForUser(moduleId, userId);
    if (!evaluated) continue;
    const index = evaluated.results.findIndex((r) => r.courseId === courseId);
    const me = evaluated.results[index];
    if (!me) continue;
    perModule.push({
      module: { id: evaluated.module.id, title: evaluated.module.title },
      isUnlocked: me.isUnlocked,
      position: me.position,
      // Cursos anteriores ainda não concluídos (o que falta para desbloquear)
      missing: evaluated.results
        .slice(0, index)
        .filter((r) => !r.isCompleted)
        .map((r) => ({
          id: r.courseId,
          title: evaluated.courses.find((c) => c.id === r.courseId)?.title ?? "",
        })),
    });
  }

  return {
    ...courseAccess(isCompleted, perModule.map((m) => m.isUnlocked)),
    done,
    modules: perModule,
  };
}
