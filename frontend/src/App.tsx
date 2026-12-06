import { MapTrifold } from "@phosphor-icons/react";
import { Navigate, Route, Routes } from "react-router";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { FallbackScreen } from "./components/FallbackScreen";
import { useAuth } from "./auth/useAuth";
import { AuthScreen } from "./pages/auth/AuthScreen";
import { CatalogPage } from "./pages/catalog/CatalogPage";
import { CoursePage } from "./pages/learn/CoursePage";
import { FormationPage } from "./pages/learn/FormationPage";
import { ModulePage } from "./pages/learn/ModulePage";
import { SearchPage } from "./pages/search/SearchPage";
import { HomePage } from "./pages/student/HomePage";
import { TeacherRoutes } from "./pages/teacher/TeacherRoutes";

function NotFound() {
  return (
    <FallbackScreen
      code="404"
      icon={MapTrifold}
      title="Essa página saiu da trilha"
      description="O endereço pode ter mudado ou o conteúdo foi removido. Volte e siga de onde parou."
    />
  );
}

/** Professor cai direto no painel; aluno, no início dele. */
function HomeRoute() {
  const { user } = useAuth();
  return user?.role === "TEACHER" ? <Navigate to="/teacher" replace /> : <HomePage />;
}

// Cada página monta o próprio <AppShell> (com ou sem coluna de trilha).
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthScreen mode="login" />} />
      <Route path="/register" element={<AuthScreen mode="register" />} />

      {/* Aluno e professor */}
      <Route path="/" element={<ProtectedRoute><HomeRoute /></ProtectedRoute>} />
      <Route path="/formations" element={<ProtectedRoute><CatalogPage key="formation" level="formation" /></ProtectedRoute>} />
      <Route path="/modules" element={<ProtectedRoute><CatalogPage key="module" level="module" /></ProtectedRoute>} />
      <Route path="/courses" element={<ProtectedRoute><CatalogPage key="course" level="course" /></ProtectedRoute>} />
      <Route path="/search" element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
      <Route path="/learn/formations/:id" element={<ProtectedRoute><FormationPage /></ProtectedRoute>} />
      <Route path="/learn/modules/:id" element={<ProtectedRoute><ModulePage /></ProtectedRoute>} />
      <Route path="/learn/courses/:courseId" element={<ProtectedRoute><CoursePage /></ProtectedRoute>} />
      <Route path="/learn/courses/:courseId/:lessonId" element={<ProtectedRoute><CoursePage /></ProtectedRoute>} />

      {/* Só professor */}
      <Route path="/teacher/*" element={<ProtectedRoute roles={["TEACHER"]}><TeacherRoutes /></ProtectedRoute>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
