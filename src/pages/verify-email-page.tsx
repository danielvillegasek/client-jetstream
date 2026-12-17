import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { ApiError, api } from "@/lib/api";

export function VerifyEmailPage() {
  const { token } = useParams<{ token: string }>();
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verificando tu correo…");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Enlace inválido.");
      return;
    }
    void api.verifyEmail(token).then(
      (data) => {
        setStatus("ok");
        setMessage(
          data.already
            ? "Tu correo ya estaba verificado. Ya puedes entrar."
            : "Correo verificado. Ya puedes iniciar sesión.",
        );
      },
      (err: unknown) => {
        setStatus("error");
        setMessage(
          err instanceof ApiError
            ? err.message || "No se pudo verificar el correo."
            : "No se pudo verificar el correo.",
        );
      },
    );
  }, [token]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--color-champagne)] px-4">
      <div className="w-full max-w-md rounded-[1.5rem] border border-[var(--color-line)] bg-[var(--color-ivory)] p-8 text-center shadow-[0_24px_80px_rgba(61,47,92,0.08)]">
        <Link to="/" className="font-display text-2xl font-semibold">
          Jetstream
        </Link>
        <h1 className="font-display mt-6 text-3xl font-semibold">Verificación</h1>
        <p
          className={`mt-4 text-sm ${status === "error" ? "text-[var(--color-coral)]" : "text-[var(--color-muted)]"}`}
        >
          {message}
        </p>
        {status !== "loading" ? (
          <Link
            to="/login"
            className="mt-8 inline-flex rounded-full bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-[var(--color-champagne)]"
          >
            Ir al login
          </Link>
        ) : (
          <i className="ri-loader-4-line mt-8 inline-block animate-spin text-2xl text-[var(--color-gold-deep)]" />
        )}
      </div>
    </div>
  );
}
