import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

function loginMessage(error: Error | null): string {
  if (!error) return "";
  if (error instanceof ApiError) {
    switch (error.code) {
      case "invalid_credentials":
        return "Credenciales inválidas.";
      case "account_blocked":
        return "Tu cuenta está bloqueada.";
      case "account_unverified":
        return "Verifica tu correo antes de entrar.";
      case "account_pending_approval":
        return "Tu cuenta está en revisión.";
      case "too_many_requests":
        return "Demasiados intentos. Espera unos minutos.";
      default:
        return error.message || "No se pudo iniciar sesión.";
    }
  }
  return "No se pudo iniciar sesión.";
}

export function LoginPage() {
  const { user, loading, login, loginError, isLoggingIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (!loading && user) {
    return <Navigate to="/app" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await login(email.trim(), password);
      void navigate("/app");
    } catch {
      /* surfaced via loginError */
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[var(--color-paper)] px-4">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[50vh] w-[70vw] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(200,245,66,0.22),transparent_70%)]" />
        <div className="canvas-dots absolute inset-0 opacity-70" />
      </div>

      <div className="relative w-full max-w-md rounded-[1.5rem] border border-[var(--color-line)] bg-white/80 p-8 shadow-[0_24px_80px_rgba(11,18,32,0.08)] backdrop-blur">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-[var(--color-ink)]">
          Jetstream
        </Link>
        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight">Acceso cliente</h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          Entra con tu cuenta para abrir el estudio.
        </p>

        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm font-medium">
            Correo
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={cn(
                "mt-1.5 w-full rounded-xl border border-[var(--color-line)] bg-white px-3.5 py-2.5 outline-none",
                "focus:border-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-lime)]/40",
              )}
            />
          </label>
          <label className="block text-sm font-medium">
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={cn(
                "mt-1.5 w-full rounded-xl border border-[var(--color-line)] bg-white px-3.5 py-2.5 outline-none",
                "focus:border-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-lime)]/40",
              )}
            />
          </label>

          {loginError ? (
            <p className="rounded-xl bg-[var(--color-coral)]/10 px-3 py-2 text-sm text-[var(--color-coral)]">
              {loginMessage(loginError)}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isLoggingIn}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--color-ink-soft)] disabled:opacity-60"
          >
            {isLoggingIn ? <Loader2 className="size-4 animate-spin" /> : null}
            Entrar
          </button>
        </form>
      </div>
    </div>
  );
}
