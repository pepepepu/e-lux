import { Route, Routes } from "react-router";
import { NotFoundPage } from "../NotFoundPage";
import { CategoriesPage } from "./CategoriesPage";
import { LessonEditorPage } from "./LessonEditorPage";
import { ContainerPage } from "./ContainerPage";
import { TeacherHome } from "./TeacherHome";
import { UsersPage } from "./UsersPage";

/** Área exclusiva do professor: /teacher/* */
export function TeacherRoutes() {
  return (
    <Routes>
      <Route index element={<TeacherHome />} />
      <Route path="formations" element={<ContainerPage kind="formations" />} />
      <Route path="formations/:id" element={<ContainerPage kind="formations" />} />
      <Route path="modules" element={<ContainerPage kind="modules" />} />
      <Route path="modules/:id" element={<ContainerPage kind="modules" />} />
      <Route path="courses" element={<ContainerPage kind="courses" />} />
      <Route path="courses/:id" element={<ContainerPage kind="courses" />} />
      <Route path="courses/:courseId/lessons/:lessonId" element={<LessonEditorPage />} />
      <Route path="categories" element={<CategoriesPage />} />
      <Route path="users" element={<UsersPage />} />
      <Route path="*" element={<NotFoundPage back={{ to: "/teacher", label: "Voltar ao painel" }} />} />
    </Routes>
  );
}
