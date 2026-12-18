import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Plus, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";

import { ComponentThumb } from "@/components/editor/components-dnd-panel";
import { ApiError, api } from "@/lib/api";
import {
  COMPONENT_GROUP_LABEL,
  INVITE_COMPONENT_CATALOG,
  type InviteComponentDef,
} from "@/lib/de/invite-block-catalog";
import type { DeSeatingItem } from "@/lib/de/types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Guests Panel                                                               */
/* -------------------------------------------------------------------------- */

export function GuestsPanel({
  projectPid,
  onClose,
}: {
  projectPid: string;
  onClose?: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [quota, setQuota] = useState("2");
  const [copiedPid, setCopiedPid] = useState<string | null>(null);

  const guestsQuery = useQuery({
    queryKey: ["de-guests", projectPid],
    queryFn: () => api.listGuests(projectPid),
    enabled: Boolean(projectPid),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      api.createGuest(projectPid, {
        name: name.trim(),
        phone: phone.trim() || null,
        quota: Math.max(1, Number(quota) || 1),
      }),
    onSuccess: () => {
      setName("");
      setPhone("");
      setQuota("2");
      void qc.invalidateQueries({ queryKey: ["de-guests", projectPid] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (pid: string) => api.deleteGuest(projectPid, pid),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["de-guests", projectPid] }),
  });

  const rows = guestsQuery.data?.rows ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Invitados" subtitle={`${rows.length} registrados`} onClose={onClose} />

      <form
        className="shrink-0 space-y-2 border-b border-[var(--color-line)] p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || addMutation.isPending) return;
          addMutation.mutate();
        }}
      >
        <input
          className={inputCls}
          placeholder="Nombre del invitado o familia"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="flex gap-1.5">
          <input
            className={`${inputCls} flex-1`}
            placeholder="WhatsApp (opcional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <input
            type="number"
            min={1}
            max={20}
            className={`${inputCls} w-16 text-center`}
            value={quota}
            onChange={(e) => setQuota(e.target.value)}
            title="Pases"
          />
          <button
            type="submit"
            disabled={!name.trim() || addMutation.isPending}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[var(--color-ink)] px-3 text-xs font-semibold text-[var(--color-champagne)] disabled:opacity-40"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
        {addMutation.isError ? (
          <p className="text-[11px] text-[var(--color-coral)]">
            {addMutation.error instanceof ApiError ? addMutation.error.message : "Error al agregar."}
          </p>
        ) : null}
      </form>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2">
        {guestsQuery.isLoading ? (
          <p className="p-2 text-xs text-[var(--color-muted)]">Cargando invitados…</p>
        ) : rows.length === 0 ? (
          <p className="p-2 text-xs text-[var(--color-muted)]">
            Aún no hay invitados. Agrega el primero arriba.
          </p>
        ) : (
          rows.map((g) => {
            const link = g.invite_url || (g.invite_path ? `${window.location.origin}${g.invite_path}` : "");
            return (
              <div
                key={g.pid}
                className="flex items-center gap-2 rounded-xl border border-[var(--color-line)] bg-white/80 p-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[var(--color-ink)]">{g.name}</p>
                  <p className="text-[10px] text-[var(--color-muted)]">
                    {g.quota} pases ·{" "}
                    <span
                      className={cn(
                        "font-semibold",
                        g.status === "confirmed"
                          ? "text-emerald-700"
                          : g.status === "declined"
                            ? "text-[var(--color-coral)]"
                            : "text-[var(--color-gold-deep)]",
                      )}
                    >
                      {g.status === "confirmed"
                        ? `Confirmado (${g.confirmed_count})`
                        : g.status === "declined"
                          ? "Declinó"
                          : g.status === "sent"
                            ? "Enviado"
                            : "Pendiente"}
                    </span>
                  </p>
                </div>
                {link ? (
                  <button
                    type="button"
                    title="Copiar liga personalizada"
                    onClick={() => {
                      void navigator.clipboard?.writeText(link);
                      setCopiedPid(g.pid);
                      window.setTimeout(() => setCopiedPid(null), 1600);
                    }}
                    className="rounded-md p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)] hover:text-[var(--color-ink)]"
                  >
                    {copiedPid === g.pid ? <Check className="size-3.5 text-emerald-700" /> : <Copy className="size-3.5" />}
                  </button>
                ) : null}
                {g.whatsapp_url ? (
                  <a
                    href={g.whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    title="Enviar por WhatsApp"
                    className="rounded-md p-1.5 text-emerald-700 hover:bg-emerald-50"
                  >
                    <i className="ri-whatsapp-line text-sm" />
                  </a>
                ) : null}
                <button
                  type="button"
                  title="Eliminar"
                  onClick={() => deleteMutation.mutate(g.pid)}
                  className="rounded-md p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-coral)]/10 hover:text-[var(--color-coral)]"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Album Panel                                                                */
/* -------------------------------------------------------------------------- */

export function AlbumPanel({
  projectPid,
  onClose,
}: {
  projectPid: string;
  onClose?: () => void;
}) {
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);

  const albumQuery = useQuery({
    queryKey: ["de-album", projectPid],
    queryFn: () => api.getAlbum(projectPid),
    enabled: Boolean(projectPid),
  });
  const photosQuery = useQuery({
    queryKey: ["de-album-photos", projectPid],
    queryFn: () => api.listAlbumPhotos(projectPid),
    enabled: Boolean(projectPid),
  });

  const updateMutation = useMutation({
    mutationFn: (body: { enabled?: boolean; title?: string }) => api.updateAlbum(projectPid, body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["de-album", projectPid] }),
  });

  const delPhotoMutation = useMutation({
    mutationFn: (photoPid: string) => api.deleteAlbumPhoto(projectPid, photoPid),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["de-album-photos", projectPid] });
      void qc.invalidateQueries({ queryKey: ["de-album", projectPid] });
    },
  });

  const album = albumQuery.data;
  const photos = photosQuery.data?.rows ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Álbum QR" subtitle="Fotos subidas por invitados" onClose={onClose} />

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {albumQuery.isLoading ? (
          <p className="text-[var(--color-muted)]">Cargando álbum…</p>
        ) : album ? (
          <>
            <label className="flex items-center justify-between rounded-xl border border-[var(--color-line)] bg-white p-2.5">
              <span className="font-semibold">Álbum activo</span>
              <input
                type="checkbox"
                checked={album.enabled}
                onChange={(e) => updateMutation.mutate({ enabled: e.target.checked })}
                className="accent-[var(--color-gold)]"
              />
            </label>

            <div className="rounded-xl border border-[var(--color-line)] bg-white p-2.5 space-y-2">
              <p className="font-semibold text-[var(--color-ink)]">{album.title}</p>
              <p className="text-[11px] text-[var(--color-muted)]">
                {album.photo_count} fotos · {(album.used_bytes / (1024 * 1024)).toFixed(1)} MB usados
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const url = album.public_url || `${window.location.origin}${album.public_path}`;
                    void navigator.clipboard?.writeText(url);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1600);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[var(--color-ink)] px-3 py-1.5 text-[11px] font-semibold text-[var(--color-champagne)]"
                >
                  {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                  {copied ? "Copiado" : "Copiar liga álbum"}
                </button>
              </div>
            </div>

            {photos.length > 0 ? (
              <div className="grid grid-cols-3 gap-1.5">
                {photos.map((ph) => (
                  <div
                    key={ph.pid}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[var(--color-line)] bg-white"
                  >
                    <img src={ph.url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => delPhotoMutation.mutate(ph.pid)}
                      title="Eliminar foto"
                      className="absolute top-1 right-1 hidden size-6 items-center justify-center rounded-full bg-black/70 text-white group-hover:flex"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-[var(--color-muted)] py-4">Aún no hay fotos subidas.</p>
            )}
          </>
        ) : (
          <p className="text-[var(--color-coral)]">No se pudo cargar el álbum.</p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Seating Panel                                                              */
/* -------------------------------------------------------------------------- */

export function SeatingPanel({
  projectPid,
  onClose,
}: {
  projectPid: string;
  onClose?: () => void;
}) {
  const qc = useQueryClient();
  const [label, setLabel] = useState("");
  const [seats, setSeats] = useState("8");

  const seatingQuery = useQuery({
    queryKey: ["de-seating", projectPid],
    queryFn: () => api.getSeating(projectPid),
    enabled: Boolean(projectPid),
  });

  const saveMutation = useMutation({
    mutationFn: (items: DeSeatingItem[]) => {
      const cur = seatingQuery.data?.layout ?? { width: 1000, height: 700, items: [] };
      return api.updateSeating(projectPid, { ...cur, items });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["de-seating", projectPid] }),
  });

  const items = seatingQuery.data?.layout?.items ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Mesas" subtitle={`${items.length} mesas configuradas`} onClose={onClose} />

      <form
        className="shrink-0 flex gap-1.5 border-b border-[var(--color-line)] p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim() || saveMutation.isPending) return;
          const count = Math.max(1, Math.min(30, Number(seats) || 8));
          const next: DeSeatingItem = {
            id: `tbl_${Math.random().toString(36).slice(2, 8)}`,
            type: "round",
            x: 120 + (items.length % 4) * 180,
            y: 120 + Math.floor(items.length / 4) * 180,
            w: 110,
            h: 110,
            rotation: 0,
            label: label.trim(),
            seats: count,
            assignments: Array.from({ length: count }, () => null),
          };
          saveMutation.mutate([...items, next]);
          setLabel("");
        }}
      >
        <input
          className={`${inputCls} flex-1`}
          placeholder="Mesa (ej. Mesa 1)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <input
          type="number"
          min={1}
          max={30}
          className={`${inputCls} w-14 text-center`}
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          title="Lugares"
        />
        <button
          type="submit"
          disabled={!label.trim() || saveMutation.isPending}
          className="inline-flex h-8 items-center rounded-md bg-[var(--color-ink)] px-2.5 text-xs font-semibold text-[var(--color-champagne)] disabled:opacity-40"
        >
          <Plus className="size-3.5" />
        </button>
      </form>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2 text-xs">
        {seatingQuery.isLoading ? (
          <p className="p-2 text-[var(--color-muted)]">Cargando mesas…</p>
        ) : items.length === 0 ? (
          <p className="p-2 text-[var(--color-muted)]">Aún no hay mesas. Agrega una arriba.</p>
        ) : (
          items.map((tbl) => {
            const occupied = (tbl.assignments ?? []).filter(Boolean).length;
            return (
              <div
                key={tbl.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-line)] bg-white/80 p-2.5"
              >
                <div>
                  <p className="font-semibold text-[var(--color-ink)]">{tbl.label}</p>
                  <p className="text-[10px] text-[var(--color-muted)]">
                    {occupied}/{tbl.seats} lugares ocupados · {tbl.type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => saveMutation.mutate(items.filter((i) => i.id !== tbl.id))}
                  className="rounded p-1 text-[var(--color-muted)] hover:bg-[var(--color-coral)]/10 hover:text-[var(--color-coral)]"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* HTML / Code Panel                                                          */
/* -------------------------------------------------------------------------- */

export function CodePanel({
  html,
  document,
  onCopySuccess,
  onClose,
}: {
  html: string;
  document: unknown;
  onCopySuccess?: () => void;
  onClose?: () => void;
}) {
  const [tab, setTab] = useState<"html" | "json">("html");
  const [copied, setCopied] = useState(false);
  const json = document ? JSON.stringify(document, null, 2) : "";
  const content = tab === "html" ? html : json;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader
        title="Código"
        subtitle={tab === "html" ? "HTML compilado, solo lectura" : "Documento JSON del diseño, solo lectura"}
        onClose={onClose}
      />
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2">
        <div className="editor-switch inline-flex bg-white text-xs border border-[var(--color-line)]" role="group" aria-label="Tipo de código">
          <button
            type="button"
            onClick={() => setTab("html")}
            aria-pressed={tab === "html"}
            className={cn(
              "px-2.5 py-1 font-medium",
              tab === "html" ? "bg-[var(--color-ink)] text-[var(--color-champagne)]" : "text-[var(--color-muted)]",
            )}
          >
            HTML
          </button>
          <button
            type="button"
            onClick={() => setTab("json")}
            aria-pressed={tab === "json"}
            className={cn(
              "px-2.5 py-1 font-medium",
              tab === "json" ? "bg-[var(--color-ink)] text-[var(--color-champagne)]" : "text-[var(--color-muted)]",
            )}
          >
            JSON
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(content);
            setCopied(true);
            onCopySuccess?.();
            window.setTimeout(() => setCopied(false), 1600);
          }}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--color-line)] bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--color-champagne)]"
        >
          {copied ? <Check className="size-3 text-emerald-700" /> : <Copy className="size-3" />}
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <textarea
        readOnly
        value={content || (tab === "json" ? "Este diseño todavía no tiene un documento JSON." : "")}
        className="editor-code code-surface min-h-0 flex-1 resize-none p-3 font-mono text-[11px] leading-relaxed outline-none"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Share Meta Preview ("Diseño Compartir" scene)                              */
/* -------------------------------------------------------------------------- */

export function ShareMetaPreview({
  title,
  description,
  imageUrl,
  iconUrl,
  siteName,
  themeColor = "#1A3328",
  pageUrl,
}: {
  title: string;
  description: string;
  imageUrl?: string;
  iconUrl?: string;
  siteName?: string;
  themeColor?: string;
  pageUrl?: string;
}) {
  const host = (() => {
    try {
      if (!pageUrl?.trim()) return "invitacion.jetstream";
      return new URL(pageUrl).host || "invitacion.jetstream";
    } catch {
      return "invitacion.jetstream";
    }
  })();

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
      <section className="mx-auto w-full max-w-md space-y-2">
        <p className="text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
          Vista en WhatsApp
        </p>
        <p className="text-xs text-[var(--color-muted)]">
          Edita título, descripción y og:image desde <strong>Vars</strong>.
        </p>
        <div className="overflow-hidden rounded-2xl border border-[var(--color-line)] bg-white shadow-md">
          {imageUrl ? (
            <div className="aspect-[1.91/1] w-full overflow-hidden bg-[var(--color-champagne)]">
              <img src={imageUrl} alt="" className="size-full object-cover" />
            </div>
          ) : (
            <div className="flex aspect-[1.91/1] w-full items-center justify-center bg-[var(--color-champagne)] text-xs text-[var(--color-muted)]">
              Sin og:image configurado
            </div>
          )}
          <div className="space-y-1 px-4 py-3">
            <p className="text-[11px] tracking-wide text-[var(--color-muted)] uppercase">{host}</p>
            <p className="line-clamp-2 text-sm font-semibold text-[var(--color-ink)]">
              {title || "Invitación"}
            </p>
            <p className="line-clamp-2 text-xs text-[var(--color-muted)]">
              {description || "Sin descripción"}
            </p>
            {siteName ? <p className="text-[11px] text-[var(--color-muted)]">{siteName}</p> : null}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-md space-y-2">
        <p className="text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
          Pestaña del navegador
        </p>
        <div className="overflow-hidden rounded-2xl border border-[var(--color-line)] bg-white shadow-md">
          <div className="flex items-end gap-1 bg-[#e5e0d8] px-3 pt-2">
            <div
              className="flex max-w-[14rem] items-center gap-2 rounded-t-lg bg-white px-3 py-1.5 text-xs"
              style={{ borderTop: `3px solid ${themeColor}` }}
            >
              {iconUrl || imageUrl ? (
                <img src={iconUrl || imageUrl} alt="" className="size-3.5 rounded-sm object-cover" />
              ) : (
                <span className="size-3.5 rounded-sm" style={{ background: themeColor }} />
              )}
              <span className="truncate font-medium">{title || "Invitación"}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-[var(--color-line)] px-3 py-2 text-[11px] text-[var(--color-muted)]">
            <span className="truncate">{pageUrl || `https://${host}/e/…`}</span>
          </div>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Share Modal                                                                */
/* -------------------------------------------------------------------------- */

export function ShareModal({
  open,
  onClose,
  title,
  publicUrl,
  status,
  onStatusChange,
  onOpenSharePreview,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  publicUrl: string;
  status: string;
  onStatusChange?: (next: string) => void;
  onOpenSharePreview: () => void;
}) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const waHref = `https://wa.me/?text=${encodeURIComponent(`Te invito a ${title}: ${publicUrl}`)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Compartir invitación"
        className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--color-line)] bg-white p-4 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-semibold">Compartir invitación</h3>
            <p className="mt-0.5 text-xs text-[var(--color-muted)]">
              Estado y enlace público de tu evento.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar opciones para compartir"
            className="rounded-full p-1.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-[var(--color-line)] bg-[var(--color-ivory)] p-3">
            <div>
              <p className="font-semibold text-[var(--color-ink)]">Visibilidad</p>
              <p className="text-[11px] text-[var(--color-muted)]">
                {status === "published"
                  ? "Publicado — visible para tus invitados"
                  : onStatusChange ? "Borrador — recuerda publicar y guardar" : "Publica la invitación desde Inicio"}
              </p>
            </div>
            {onStatusChange && <select
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              className="h-8 rounded-lg border border-[var(--color-line)] bg-white px-2 text-xs font-semibold"
            >
              <option value="draft">Borrador</option>
              <option value="published">Publicado</option>
            </select>}
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold text-[var(--color-muted)]">Enlace público</p>
            <div className="flex gap-1.5">
              <input
                readOnly
                value={publicUrl}
                className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--color-line)] bg-[var(--color-ivory)] px-2.5 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(publicUrl);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-[var(--color-ink)] px-3 font-semibold text-[var(--color-champagne)]"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-700"
            >
              <i className="ri-whatsapp-line text-sm" />
              Enviar por WhatsApp
            </a>
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--color-line)] bg-white px-3 py-2 font-semibold text-[var(--color-ink)] hover:bg-[var(--color-champagne)]"
            >
              <ExternalLink className="size-3.5" />
              Abrir enlace
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenSharePreview();
              onClose();
            }}
            className="w-full rounded-full border border-[var(--color-line)] py-2 text-center font-semibold text-[var(--color-gold-deep)] hover:bg-[var(--color-champagne)]/50"
          >
            Ver tarjeta de vista previa (WhatsApp / OG)
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Quick Add Component Popover (for direct visual insertion)                  */
/* -------------------------------------------------------------------------- */

export function QuickAddComponentPopover({
  open,
  x,
  y,
  title = "Agregar bloque",
  onPick,
  onClose,
}: {
  open: boolean;
  x: number;
  y: number;
  title?: string;
  onPick: (def: InviteComponentDef) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return INVITE_COMPONENT_CATALOG.filter((d) => {
      if (!needle) return true;
      return (
        d.label.toLowerCase().includes(needle) ||
        d.hint.toLowerCase().includes(needle) ||
        COMPONENT_GROUP_LABEL[d.group].toLowerCase().includes(needle)
      );
    });
  }, [q]);

  if (!open) return null;

  return (
    <div
      className="editor-picker fixed z-50 flex w-[18.5rem] flex-col border border-[var(--color-line)] bg-white shadow-2xl"
      style={{
        maxWidth: "calc(100vw - 24px)",
        maxHeight: "min(24rem, 100dvh - 24px)",
        left: `clamp(12px, ${x}px, 100vw - 18.5rem - 12px)`,
        top: `clamp(12px, ${y}px, 100dvh - 24rem - 12px)`,
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2">
        <p className="text-xs font-semibold text-[var(--color-ink)]">{title}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar selector de bloques"
          className="rounded p-1 text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="shrink-0 border-b border-[var(--color-line)] p-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar componente…"
            className="editor-picker-search h-8 w-full border border-[var(--color-line)] bg-[var(--color-ivory)] pr-2 pl-8 text-xs outline-none focus:border-[var(--color-gold)]"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-1.5">
        {items.map((def) => (
          <button
            key={def.id}
            type="button"
            onClick={() => {
              onPick(def);
              onClose();
            }}
            className="editor-picker-item flex w-full items-center gap-2 px-2 py-1.5 text-left hover:bg-[var(--color-champagne)]/70"
          >
            <ComponentThumb def={def} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--color-ink)]">{def.label}</p>
              <p className="truncate text-[10px] text-[var(--color-muted)]">{def.hint}</p>
            </div>
          </button>
        ))}
        {items.length === 0 ? (
          <p className="p-3 text-center text-xs text-[var(--color-muted)]">Sin coincidencias.</p>
        ) : null}
      </div>
    </div>
  );
}

function PanelHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle: string;
  onClose?: () => void;
}) {
  return (
    <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-[11px] text-[var(--color-muted)]">{subtitle}</p>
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
  );
}

const inputCls =
  "h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2.5 text-xs outline-none focus:border-[var(--color-gold)]";
