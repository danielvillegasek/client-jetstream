import { LogOut } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";

/** Post-login shell on `main` — placeholder until module branches add studio surfaces. */
export function AppHomePage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-dvh bg-[var(--color-paper)]">
      <header className="flex items-center justify-between border-b border-[var(--color-line)] px-6 py-4">
        <Link to="/" className="font-display text-xl font-extrabold">
          Jetstream
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-[var(--color-muted)]">{user?.email}</span>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] px-3 py-1.5 hover:bg-white"
          >
            <LogOut className="size-3.5" />
            Salir
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-display text-4xl font-bold tracking-tight">Hola, {user?.name || "cliente"}</h1>
        <p className="mt-3 text-[var(--color-muted)]">
          Estás en la app cliente. El estudio de eventos y plantillas vive en la rama{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm">master-module-digital-events</code>.
        </p>
      </main>
    </div>
  );
}
