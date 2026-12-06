// =====================================================================
// Motor de progresso — FUNÇÕES PURAS (sem banco, fáceis de testar).
//
// Regras:
//  1. Progresso é salvo só por (usuário, aula).
//  2. Curso concluído = todas as aulas ATIVAS concluídas (e total > 0).
//     → Conclusão é GLOBAL: vale em qualquer módulo onde o curso aparece.
//     → Se o professor adicionar uma aula, o curso volta a ficar incompleto.
//  3. Desbloqueio é POR MÓDULO: o curso na posição N só desbloqueia quando
//     TODOS os cursos 1..N-1 daquele módulo estão concluídos.
//  4. Acesso para estudar/revisar = isCompleted || isUnlocked.
//     Revisar um curso concluído NÃO libera o próximo do módulo.
// =====================================================================

export type CourseStatus = "COMPLETED" | "AVAILABLE" | "LOCKED";

/** Curso dentro de um módulo, já na ordem do módulo, só com aulas ativas. */
export type TrackCourseInput = { courseId: string; lessonIds: string[] };

export type TrackCourseResult = {
  courseId: string;
  position: number;
  totalLessons: number;
  completedLessons: number;
  isCompleted: boolean;
  isUnlocked: boolean;
  isAccessible: boolean;
  status: CourseStatus;
};

export function courseCompletion(lessonIds: string[], done: ReadonlySet<string>) {
  const totalLessons = lessonIds.length;
  const completedLessons = lessonIds.filter((id) => done.has(id)).length;
  return {
    totalLessons,
    completedLessons,
    // Curso sem aulas nunca conta como concluído (senão travaria a trilha
    // de forma esquisita); a API também impede publicar curso vazio.
    isCompleted: totalLessons > 0 && completedLessons === totalLessons,
  };
}

/** Avalia a trilha de um módulo (cursos já ordenados). */
export function evaluateTrack(courses: TrackCourseInput[], done: ReadonlySet<string>): TrackCourseResult[] {
  let allPreviousCompleted = true;

  return courses.map((course, index) => {
    const completion = courseCompletion(course.lessonIds, done);
    const isUnlocked = allPreviousCompleted; // posição 1 sempre desbloqueada
    allPreviousCompleted &&= completion.isCompleted; // um "buraco" trava tudo daí em diante

    const status: CourseStatus = completion.isCompleted ? "COMPLETED" : isUnlocked ? "AVAILABLE" : "LOCKED";

    return {
      courseId: course.courseId,
      position: index + 1,
      ...completion,
      isUnlocked,
      isAccessible: completion.isCompleted || isUnlocked,
      status,
    };
  });
}

export type ProgressSummary = {
  totalCourses: number;
  completedCourses: number;
  totalLessons: number;
  completedLessons: number;
  /** 0..1, por aulas */
  ratio: number;
};

/**
 * Resumo de progresso. Cursos repetidos (o mesmo curso em dois módulos de
 * uma formação) contam uma vez só.
 */
export function summarize(
  courses: { courseId: string; totalLessons: number; completedLessons: number; isCompleted: boolean }[],
): ProgressSummary {
  const unique = new Map(courses.map((c) => [c.courseId, c]));
  let totalLessons = 0;
  let completedLessons = 0;
  let completedCourses = 0;
  for (const c of unique.values()) {
    totalLessons += c.totalLessons;
    completedLessons += c.completedLessons;
    if (c.isCompleted) completedCourses += 1;
  }
  return {
    totalCourses: unique.size,
    completedCourses,
    totalLessons,
    completedLessons,
    ratio: totalLessons === 0 ? 0 : completedLessons / totalLessons,
  };
}

/**
 * Acesso a um curso considerando TODOS os módulos onde ele aparece.
 * - Curso concluído: sempre acessível (revisão).
 * - Desbloqueado em pelo menos um módulo: acessível.
 * - Curso avulso (fora de qualquer módulo visível): livre.
 */
export function courseAccess(isCompleted: boolean, unlockedInModules: boolean[]) {
  const isUnlocked = unlockedInModules.length === 0 || unlockedInModules.some(Boolean);
  return { isCompleted, isUnlocked, isAccessible: isCompleted || isUnlocked };
}

/** Próxima aula a estudar: a primeira não concluída, na ordem do curso. */
export function nextPendingLesson(lessonIds: string[], done: ReadonlySet<string>): string | null {
  return lessonIds.find((id) => !done.has(id)) ?? null;
}
