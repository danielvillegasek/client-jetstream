import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { ProjectShell } from "@/components/project/project-shell";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/hooks/use-auth";
import { AppHomePage } from "@/pages/app-home-page";
import { DesignEditorPage } from "@/pages/design-editor-page";
import { ProjectStudioPage } from "@/pages/project-home-page";
import { LandingPage } from "@/pages/landing-page";
import { LoginPage } from "@/pages/login-page";
import { PublicAlbumPage } from "@/pages/public-album-page";
import {
  ProjectAlbumPage,
  ProjectBudgetPage,
  ProjectDetailsPage,
  ProjectGiftsPage,
  ProjectGuestsPage,
  ProjectInviteGate,
  ProjectSeatingPage,
  ProjectTasksPage,
} from "@/pages/project-pages";
import { VerifyEmailPage } from "@/pages/verify-email-page";

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="hig-app flex min-h-dvh items-center justify-center bg-[var(--color-ivory)] text-[17px] leading-[22px] text-[var(--color-muted)]">
        Cargando…
      </div>
    );
  }
  if (user) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <PublicOnly>
            <LandingPage />
          </PublicOnly>
        }
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify/:token" element={<VerifyEmailPage />} />
      <Route path="/a/:token" element={<PublicAlbumPage />} />
      <Route element={<RequireAuth />}>
        <Route path="/app" element={<AppHomePage />} />
        <Route path="/app/design/:pid" element={<ProjectShell />}>
          <Route index element={<ProjectStudioPage />} />
          <Route
            path="invitacion"
            element={
              <ProjectInviteGate>
                <DesignEditorPage />
              </ProjectInviteGate>
            }
          />
          <Route element={<ProjectStudioPage />}>
            <Route path="detalles" element={<ProjectDetailsPage />} />
            <Route path="invitados" element={<ProjectGuestsPage />} />
            <Route path="mesas" element={<ProjectSeatingPage />} />
            <Route path="momentos" element={<ProjectAlbumPage />} />
            <Route path="pendientes" element={<ProjectTasksPage />} />
            <Route path="presupuesto" element={<ProjectBudgetPage />} />
            <Route path="regalos" element={<ProjectGiftsPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
