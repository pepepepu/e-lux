import { api } from "./client";

export type CategoryRef = { slug: string; name: string; icon?: string | null; color?: string | null };
export type ParentRef = { id: string; title: string };

type Base = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  categories: CategoryRef[];
};

export type CatalogFormation = Base & { moduleCount: number; isEnrolled: boolean };
export type CatalogModule = Base & { courseCount: number; formations: ParentRef[]; isEnrolled: boolean };
export type CatalogCourse = Base & { lessonCount: number; modules: ParentRef[]; isEnrolled: boolean };

export type Catalog = {
  categories: CategoryRef[];
  formations: CatalogFormation[];
  modules: CatalogModule[];
  courses: CatalogCourse[];
};

export const catalogApi = {
  get: () => api<Catalog>("/catalog"),
};
