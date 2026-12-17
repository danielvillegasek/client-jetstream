import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import {
  INVITE_COMPONENT_CATALOG,
  type InviteComponentDef,
} from "@/lib/de/invite-block-catalog";
import { absoluteMediaUrl, ApiError, api, type MediaItem } from "@/lib/api";
import { cn } from "@/lib/utils";

type MediaLibraryPanelProps = {
  /** When set, picking an image replaces the selected block (Canva "Reemplazar"). */
  replaceMode?: boolean;
  replaceLabel?: string;
  currentUrl?: string;
  onPick: (url: string, item?: MediaItem) => void;
  onAddElement?: (def: InviteComponentDef) => void;
  onClose?: () => void;
};

const ELEMENT_DEFS = INVITE_COMPONENT_CATALOG.filter(
  (d) => d.group === "media" || d.group === "ornamento",
);

/** Canva-style uploads / replace panel: search, upload CTA, media grid + quick elements. */
export function MediaLibraryPanel({
  replaceMode = false,
  replaceLabel,
  currentUrl,
  onPick,
  onAddElement,
  onClose,
}: MediaLibraryPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"images" | "elements">("images");
  const [error, setError] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ["client-media", "image/"],
    queryFn: async () => {
      const page = await api.listMedia({ page: 1, per_page: 80, mime: "image/" });
      return {
        ...page,
        rows: page.rows.filter((r) => (r.mime_type || "").startsWith("image/")),
      };
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.uploadMedia(file),
    onSuccess: (item) => {
      setError(null);
      const url = absoluteMediaUrl(item.pid, "original");
      onPick(url, item);
      void queryClient.invalidateQueries({ queryKey: ["client-media"] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "No se pudo subir el archivo.");
    },
  });

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = listQuery.data?.rows ?? [];
    if (!needle) return all;
    return all.filter((r) => r.filename.toLowerCase().includes(needle));
  }, [listQuery.data?.rows, q]);

  const elements = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return ELEMENT_DEFS;
    return ELEMENT_DEFS.filter(
      (d) =>
        d.label.toLowerCase().includes(needle) ||
        d.hint.toLowerCase().includes(needle) ||
        d.type.toLowerCase().includes(needle),
    );
  }, [q]);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
        <div>
          <p className="text-sm font-semibold">
            {replaceMode ? "Reemplazar" : "Subidos"}
          </p>
          <p className="text-[11px] text-[var(--color-muted)]">
            {replaceMode
              ? replaceLabel || "Elige o sube una imagen para el bloque seleccionado."
              : "Biblioteca de imágenes · también elementos rápidos."}
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            className="text-xs text-[var(--color-muted)] hover:underline"
            onClick={onClose}
          >
            Cerrar
          </button>
        ) : null}
      </div>

      <div className="shrink-0 space-y-2 border-b border-[var(--color-line)] p-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Busca palabras clave…"
            className="h-9 w-full rounded-lg border border-[var(--color-line)] bg-white pr-2 pl-8 text-xs outline-none focus:border-[var(--color-gold)]"
          />
        </label>

        <button
          type="button"
          disabled={uploadMutation.isPending}
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--color-gold)] text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:opacity-60"
        >
          <Upload className="size-4" />
          {uploadMutation.isPending ? "Subiendo…" : "Subir archivos"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) uploadMutation.mutate(file);
          }}
        />

        {error ? <p className="text-xs text-[var(--color-coral)]">{error}</p> : null}

        <div className="flex gap-4 border-b border-transparent pt-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("images")}
            className={cn(
              "border-b-2 pb-1.5 transition",
              tab === "images"
                ? "border-[var(--color-gold)] text-[var(--color-ink)]"
                : "border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]",
            )}
          >
            Imágenes
          </button>
          <button
            type="button"
            onClick={() => setTab("elements")}
            className={cn(
              "border-b-2 pb-1.5 transition",
              tab === "elements"
                ? "border-[var(--color-gold)] text-[var(--color-ink)]"
                : "border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]",
            )}
          >
            Elementos
          </button>
        </div>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3">
        {tab === "images" ? (
          listQuery.isLoading ? (
            <p className="text-xs text-[var(--color-muted)]">Cargando biblioteca…</p>
          ) : listQuery.isError ? (
            <p className="text-xs text-[var(--color-coral)]">
              {listQuery.error instanceof ApiError
                ? listQuery.error.message
                : "No se pudo listar media."}
            </p>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-line)] bg-white p-6 text-center">
              <i className="ri-image-add-line text-2xl text-[var(--color-gold)]" />
              <p className="mt-2 text-xs text-[var(--color-muted)]">
                Aún no hay imágenes. Sube una para empezar.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {rows.map((item) => {
                const thumb = absoluteMediaUrl(item.pid, "thumb");
                const original = absoluteMediaUrl(item.pid, "original");
                const selected = Boolean(currentUrl?.includes(item.pid));
                return (
                  <button
                    key={item.pid}
                    type="button"
                    title={item.filename}
                    onClick={() => onPick(original, item)}
                    className={cn(
                      "group relative aspect-square overflow-hidden rounded-xl border bg-white transition",
                      selected
                        ? "border-[var(--color-gold)] ring-2 ring-[var(--color-gold)]/35"
                        : "border-[var(--color-line)] hover:border-[var(--color-gold)]/50",
                    )}
                  >
                    <img src={thumb} alt="" className="size-full object-cover" />
                    {replaceMode ? (
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-[var(--color-ink)]/75 py-1 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                        Usar esta
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )
        ) : onAddElement ? (
          elements.length === 0 ? (
            <p className="text-xs text-[var(--color-muted)]">Sin elementos para esa búsqueda.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {elements.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => onAddElement(def)}
                  className="flex flex-col items-start gap-1 rounded-xl border border-[var(--color-line)] bg-white p-2.5 text-left transition hover:border-[var(--color-gold)] hover:shadow-sm"
                >
                  <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--color-champagne)] text-[var(--color-gold-deep)]">
                    <i className="ri-shape-line" />
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--color-ink)]">{def.label}</span>
                  <span className="line-clamp-2 text-[10px] text-[var(--color-muted)]">{def.hint}</span>
                </button>
              ))}
            </div>
          )
        ) : (
          <p className="text-xs text-[var(--color-muted)]">
            Abre Elementos desde el rail para insertar bloques.
          </p>
        )}
      </div>
    </div>
  );
}
