import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { absoluteMediaUrl, ApiError, api, type MediaItem } from "@/lib/api";
import { cn } from "@/lib/utils";

type MediaPickerProps = {
  value?: string;
  onChange: (url: string, item?: MediaItem) => void;
  label?: string;
  mimePrefix?: "image/" | "audio/" | "video/";
  placeholder?: string;
  compact?: boolean;
};

/** Upload + pick library assets (images or audio) with Jetstream client styling. */
export function MediaPicker({
  value,
  onChange,
  label = "Imagen",
  mimePrefix = "image/",
  placeholder = "/media/… o https://…",
  compact = false,
}: MediaPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [browse, setBrowse] = useState(false);

  const isAudio = mimePrefix === "audio/";
  const accept = isAudio ? "audio/*" : mimePrefix === "video/" ? "video/*" : "image/*";

  const listQuery = useQuery({
    queryKey: ["client-media", mimePrefix],
    queryFn: async () => {
      const page = await api.listMedia({ page: 1, per_page: 60, mime: mimePrefix });
      return {
        ...page,
        rows: page.rows.filter((r) => (r.mime_type || "").startsWith(mimePrefix)),
      };
    },
    enabled: browse,
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.uploadMedia(file),
    onSuccess: (item) => {
      setError(null);
      const url = absoluteMediaUrl(item.pid, "original");
      onChange(url, item);
      void queryClient.invalidateQueries({ queryKey: ["client-media"] });
      setBrowse(false);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "No se pudo subir el archivo.");
    },
  });

  return (
    <div className="space-y-2">
      {label ? <p className="text-xs font-medium text-[var(--color-muted)]">{label}</p> : null}

      {!compact && !isAudio ? (
        value ? (
          <img
            src={value}
            alt=""
            className="mx-auto max-h-40 w-full rounded-lg border border-[var(--color-line)] object-cover"
          />
        ) : (
          <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-[var(--color-line)] bg-[var(--color-ivory)] text-xs text-[var(--color-muted)]">
            Sin imagen
          </div>
        )
      ) : null}

      <input
        className="h-8 w-full rounded-md border border-[var(--color-line)] bg-[var(--color-ivory)] px-2 font-mono text-xs outline-none focus:border-[var(--color-gold)]"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={uploadMutation.isPending}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3 py-1.5 text-xs font-semibold text-[var(--color-champagne)] transition hover:opacity-90 disabled:opacity-60"
        >
          <i className={uploadMutation.isPending ? "ri-loader-4-line animate-spin" : "ri-upload-2-line"} />
          {uploadMutation.isPending ? "Subiendo…" : "Subir"}
        </button>
        <button
          type="button"
          onClick={() => setBrowse((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--color-line)] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[var(--color-champagne)]/50"
        >
          <i className="ri-folder-open-line" />
          {browse ? "Cerrar" : "Biblioteca"}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) uploadMutation.mutate(file);
        }}
      />

      {error ? <p className="text-xs text-[var(--color-coral)]">{error}</p> : null}

      {browse ? (
        <div className="editor-nest-card max-h-48 space-y-2 overflow-y-auto border border-[var(--color-line)] bg-[var(--color-ivory)]">
          {listQuery.isLoading ? (
            <p className="p-2 text-xs text-[var(--color-muted)]">Cargando…</p>
          ) : listQuery.isError ? (
            <p className="p-2 text-xs text-[var(--color-coral)]">
              {listQuery.error instanceof ApiError
                ? listQuery.error.message
                : "No se pudo listar media."}
            </p>
          ) : (listQuery.data?.rows.length ?? 0) === 0 ? (
            <p className="p-2 text-xs text-[var(--color-muted)]">
              {isAudio ? "Aún no hay audios. Sube un MP3." : "Aún no hay imágenes. Sube una."}
            </p>
          ) : isAudio ? (
            <ul className="space-y-1">
              {listQuery.data!.rows.map((item) => {
                const selected = Boolean(value?.includes(item.pid));
                return (
                  <li key={item.pid}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(absoluteMediaUrl(item.pid, "original"), item);
                        setBrowse(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 border px-2 py-1.5 text-left text-xs transition",
                        selected
                          ? "border-[var(--color-gold)] bg-[var(--shell-field)] font-semibold"
                          : "border-transparent bg-[var(--shell-field)] hover:border-[var(--color-line)]",
                      )}
                    >
                      <i className="ri-music-2-line text-[var(--color-gold-deep)]" />
                      <span className="min-w-0 flex-1 truncate">{item.filename}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {listQuery.data!.rows.map((item) => {
                const url = absoluteMediaUrl(item.pid, "thumb");
                const selected = Boolean(value?.includes(item.pid));
                return (
                  <button
                    key={item.pid}
                    type="button"
                    title={item.filename}
                    onClick={() => {
                      onChange(absoluteMediaUrl(item.pid, "original"), item);
                      setBrowse(false);
                    }}
                    className={cn(
                      "aspect-square overflow-hidden border bg-white",
                      selected
                        ? "border-[var(--color-gold)] ring-2 ring-[var(--color-gold)]/40"
                        : "border-[var(--color-line)]",
                    )}
                  >
                    <img src={url} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
