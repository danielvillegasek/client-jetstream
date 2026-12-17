import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";
import { usePublicSettings } from "@/hooks/use-public-settings";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/utils";

const socialTicketsTried = new Set<string>();

function loginMessage(error: Error | null): string {
  if (!error) return "";
  if (error instanceof ApiError) {
    switch (error.code) {
      case "invalid_credentials":
        return "Credenciales inválidas.";
      case "account_blocked":
        return "Tu cuenta está bloqueada.";
      case "account_unverified":
        return "Verifica tu correo antes de entrar. Revisa tu bandeja o reenvía el enlace.";
      case "account_pending_approval":
        return "Tu cuenta está en revisión.";
      case "too_many_requests":
        return "Demasiados intentos. Espera unos minutos.";
      case "invalid_token":
        return "El enlace de inicio de sesión no es válido o expiró.";
      default:
        return error.message || "No se pudo iniciar sesión.";
    }
  }
  return "No se pudo iniciar sesión.";
}

export function LoginPage() {
  const { user, loading, login, loginError, isLoggingIn } = useAuth();
  const publicSettings = usePublicSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerDone, setRegisterDone] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [socialBusy, setSocialBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendDone, setResendDone] = useState(false);

  const socialCode = searchParams.get("social");
  const socialErrorCode = searchParams.get("social_error");
  const googleEnabled = publicSettings.data?.["auth.login_google"] === true;
  const registering = mode === "register";
  const unverified =
    loginError instanceof ApiError && loginError.code === "account_unverified";

  useEffect(() => {
    if (searchParams.get("mode") === "register") setMode("register");
  }, [searchParams]);

  useEffect(() => {
    if (!socialCode || socialTicketsTried.has(socialCode)) return;
    socialTicketsTried.add(socialCode);
    setSocialBusy(true);
    void api.completeSocialLogin(socialCode).then(
      () => {
        window.location.replace("/app");
      },
      (err: unknown) => {
        const failCode = err instanceof ApiError ? err.code : "invalid_token";
        window.location.replace(`/login?social_error=${encodeURIComponent(failCode)}`);
      },
    );
  }, [socialCode]);

  if (!loading && user) {
    return <Navigate to="/app" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setResendDone(false);
    if (registering) {
      setRegisterBusy(true);
      setRegisterError(null);
      setRegisterDone(false);
      try {
        await api.register({ name: name.trim(), email: email.trim(), password });
        setRegisterDone(true);
      } catch (err) {
        setRegisterError(
          err instanceof ApiError
            ? err.message || "No se pudo crear la cuenta."
            : "No se pudo crear la cuenta.",
        );
      } finally {
        setRegisterBusy(false);
      }
      return;
    }
    try {
      await login(email.trim(), password);
      void navigate("/app");
    } catch {
      /* loginError */
    }
  }

  async function onResend() {
    if (!email.trim()) return;
    setResendBusy(true);
    try {
      await api.resendVerification(email.trim());
      setResendDone(true);
    } catch {
      setResendDone(true);
    } finally {
      setResendBusy(false);
    }
  }

  const alertText =
    registerError ||
    (socialErrorCode ? loginMessage(new ApiError(400, socialErrorCode, "")) : null) ||
    (!registering ? loginMessage(loginError) : null);

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[var(--color-champagne)] px-4 py-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/2 h-[45vh] w-[70vw] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,196,184,0.45),transparent_70%)]" />
        <div className="canvas-dots absolute inset-0 opacity-50" />
      </div>

      <div className="relative w-full max-w-md rounded-[1.5rem] border border-[var(--color-line)] bg-[var(--color-ivory)]/95 p-8 shadow-[0_28px_80px_rgba(61,47,92,0.12)] backdrop-blur">
        <Link to="/" className="font-display text-2xl font-semibold tracking-tight">
          Jetstream
        </Link>
        <h1 className="font-display mt-6 text-3xl font-semibold tracking-tight">
          {registering ? "Crear cuenta" : "Entrar al estudio"}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          {socialBusy
            ? "Completando inicio de sesión…"
            : registering
              ? "Te enviaremos un enlace de verificación. Sin verificar no podrás entrar."
              : "Accede con tu correo verificado o con Google si está activo."}
        </p>

        {socialBusy ? (
          <div className="flex justify-center py-10" aria-busy="true">
            <i className="ri-loader-4-line animate-spin text-3xl text-[var(--color-gold-deep)]" />
          </div>
        ) : registerDone ? (
          <div className="mt-8 space-y-4">
            <p className="rounded-xl bg-[var(--color-sage)]/10 px-3 py-3 text-sm text-[var(--color-sage)]">
              Cuenta creada con rol cliente. Revisa tu correo y verifica antes de iniciar sesión.
            </p>
            <button
              type="button"
              className="inline-flex w-full items-center justify-center rounded-full bg-[var(--color-ink)] px-4 py-3 text-sm font-semibold text-[var(--color-champagne)]"
              onClick={() => {
                setMode("login");
                setRegisterDone(false);
              }}
            >
              Ir al login
            </button>
          </div>
        ) : (
          <form className="mt-8 space-y-4" onSubmit={onSubmit}>
            {registering ? (
              <label className="block text-sm font-medium">
                Nombre
                <input
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={fieldClass()}
                />
              </label>
            ) : null}

            <label className="block text-sm font-medium">
              Correo
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={fieldClass()}
              />
            </label>
            <label className="block text-sm font-medium">
              Contraseña
              <input
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={fieldClass()}
              />
            </label>

            {alertText ? (
              <p
                role="alert"
                className="rounded-xl bg-[var(--color-coral)]/10 px-3 py-2 text-sm text-[var(--color-coral)]"
              >
                {alertText}
              </p>
            ) : null}

            {unverified ? (
              <button
                type="button"
                disabled={resendBusy || !email.trim()}
                onClick={() => void onResend()}
                className="w-full rounded-full border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm font-medium disabled:opacity-60"
              >
                {resendBusy
                  ? "Reenviando…"
                  : resendDone
                    ? "Enlace reenviado (revisa tu correo)"
                    : "Reenviar correo de verificación"}
              </button>
            ) : null}

            <button
              type="submit"
              disabled={isLoggingIn || registerBusy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-4 py-3 text-sm font-semibold text-[var(--color-champagne)] transition hover:bg-[var(--color-ink-soft)] disabled:opacity-60"
            >
              {isLoggingIn || registerBusy ? (
                <i className="ri-loader-4-line animate-spin" aria-hidden />
              ) : null}
              {registering ? "Crear cuenta" : "Entrar"}
            </button>

            {!registering && googleEnabled ? (
              <a
                href="/api/auth/social/google/start"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--color-line)] bg-white px-4 py-3 text-sm font-semibold transition hover:bg-[var(--color-champagne)]"
              >
                <i className="ri-google-fill text-lg text-[#ea4335]" aria-hidden />
                Continuar con Google
              </a>
            ) : null}

            <button
              type="button"
              className="w-full text-center text-sm text-[var(--color-muted)] underline-offset-4 hover:text-[var(--color-ink)] hover:underline"
              onClick={() => {
                setMode(registering ? "login" : "register");
                setRegisterDone(false);
                setRegisterError(null);
                setResendDone(false);
              }}
            >
              {registering ? "Ya tengo cuenta" : "Crear cuenta"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function fieldClass() {
  return cn(
    "mt-1.5 w-full rounded-xl border border-[var(--color-line)] bg-white px-3.5 py-2.5 outline-none",
    "focus:border-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-blush)]/50",
  );
}
