import { useEffect, useRef, useState } from "react";

import { MediaPicker } from "@/components/editor/media-picker";
import type {
  InviteContentMood,
  InviteScreen,
  InviteScreenBackgroundSize,
  InviteScreenOverlayFade,
  InviteScreenSettings,
  InviteScreenTransition,
} from "@/lib/de/invite-document";
import type { DeFormField } from "@/lib/de/types";
import { cn } from "@/lib/utils";

const TX_OPTIONS: { value: InviteScreenTransition["type"]; label: string; hint: string }[] = [
  { value: "envelope", label: "Sobre", hint: "Sube y achica" },
  { value: "fade", label: "Fade", hint: "Solo opacidad" },
  { value: "slide-up", label: "Slide ↑", hint: "Desliza arriba" },
  { value: "none", label: "Ninguna", hint: "Corte seco" },
];

const CONTENT_MOODS: { value: InviteContentMood; label: string }[] = [
  { value: "classic", label: "Clásico elegante" },
  { value: "framed", label: "Con marco" },
  { value: "pastel", label: "Pastel suave" },
  { value: "glam", label: "Glam dorado" },
  { value: "comic", label: "Cómic / colorido" },
  { value: "kids", label: "Infantil" },
  { value: "festive", label: "Festivo" },
  { value: "corporate", label: "Corporativo" },
  { value: "bwStory", label: "Blanco y negro" },
];

function readSettings(screen: InviteScreen | null): InviteScreenSettings {
  return {
    label: screen?.settings?.label ?? "",
    transition: {
      type: screen?.settings?.transition?.type ?? "envelope",
      durationMs: screen?.settings?.transition?.durationMs ?? 850,
      confettiOnOpen: screen?.settings?.transition?.confettiOnOpen ?? true,
    },
    audio: {
      enabled: screen?.settings?.audio?.enabled ?? true,
      volume: screen?.settings?.audio?.volume ?? 80,
    },
    onLeave: {
      fadeOutMs: screen?.settings?.onLeave?.fadeOutMs ?? 400,
      nextVolume: screen?.settings?.onLeave?.nextVolume ?? 70,
    },
    background: {
      color: screen?.settings?.background?.color ?? "",
      image: screen?.settings?.background?.image ?? "",
      mediaPid: screen?.settings?.background?.mediaPid,
      size: screen?.settings?.background?.size ?? "cover",
      position: screen?.settings?.background?.position ?? "center",
      repeat: screen?.settings?.background?.repeat ?? "no-repeat",
    },
    overlay: {
      color: screen?.settings?.overlay?.color ?? "#000000",
      strength: screen?.settings?.overlay?.strength ?? 70,
      fade: screen?.settings?.overlay?.fade ?? "medium",
    },
    contentMood: screen?.settings?.contentMood ?? "classic",
  };
}

type ScreenSettingsPanelProps = {
  screen: InviteScreen | null;
  role: "cover" | "content";
  syncKey: string;
  onRoleChange?: (role: "cover" | "content") => void;
  onLiveChange: (settings: InviteScreenSettings) => void;
  rsvpMode: string;
  confirmLabel: string;
  whatsappPhone: string;
  whatsappMessage: string;
  formFields: DeFormField[];
  onRsvpMode: (v: string) => void;
  onConfirmLabel: (v: string) => void;
  onWhatsappPhone: (v: string) => void;
  onWhatsappMessage: (v: string) => void;
  onFormFields: (v: DeFormField[]) => void;
  slug: string;
  status: string;
  onSlug: (v: string) => void;
  onStatus: (v: string) => void;
  onClose?: () => void;
};

/** Screen settings (transition, backdrop, audio, mood) + RSVP + event status. */
export function ScreenSettingsPanel({
  screen,
  role,
  syncKey,
  onRoleChange,
  onLiveChange,
  rsvpMode,
  confirmLabel,
  whatsappPhone,
  whatsappMessage,
  formFields,
  onRsvpMode,
  onConfirmLabel,
  onWhatsappPhone,
  onWhatsappMessage,
  onFormFields,
  slug,
  status,
  onSlug,
  onStatus,
  onClose,
}: ScreenSettingsPanelProps) {
  const [settings, setSettings] = useState<InviteScreenSettings>(() => readSettings(screen));
  const userEditedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onLiveRef = useRef(onLiveChange);
  onLiveRef.current = onLiveChange;
  const screenRef = useRef(screen);
  screenRef.current = screen;

  useEffect(() => {
    userEditedRef.current = false;
    setSettings(readSettings(screenRef.current));
  }, [syncKey]);

  useEffect(() => {
    if (!userEditedRef.current) return;
    if (timerRef.current != null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onLiveRef.current(settings);
    }, 240);
    return () => {
      if (timerRef.current != null) window.clearTimeout(timerRef.current);
    };
  }, [settings]);

  function patch(partial: Partial<InviteScreenSettings>) {
    userEditedRef.current = true;
    setSettings((prev) => ({ ...prev, ...partial }));
  }

  const bg = settings.background ?? {};
  const tx = settings.transition ?? { type: "envelope", durationMs: 850, confettiOnOpen: true };
  const aud = settings.audio ?? { enabled: true, volume: 80 };
  const leave = settings.onLeave ?? { fadeOutMs: 400, nextVolume: 70 };
  const overlay = settings.overlay ?? { color: "#000000", strength: 70, fade: "medium" };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
        <div>
          <p className="text-sm font-semibold">
            Pantalla · {role === "cover" ? "Portada" : "Contenido"}
          </p>
          <p className="text-[11px] text-[var(--color-muted)]">
            Transición, fondo, música y RSVP.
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

      {onRoleChange ? (
        <div className="shrink-0 border-b border-[var(--color-line)] px-3 py-2">
          <div className="inline-flex w-full rounded-full bg-white p-0.5 border border-[var(--color-line)]">
            {(
              [
                ["cover", "Portada"],
                ["content", "Contenido"],
              ] as const
            ).map(([r, lbl]) => (
              <button
                key={r}
                type="button"
                onClick={() => onRoleChange(r)}
                className={cn(
                  "flex-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition",
                  role === r
                    ? "bg-[var(--color-ink)] text-[var(--color-champagne)]"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
                )}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="editor-screen-fields min-h-0 flex-1 space-y-5 overflow-y-auto p-3 text-xs">
        {screen ? (
          <>
            <label className="block space-y-1">
              <span className="font-medium text-[var(--color-muted)]">Nombre en Capas</span>
              <input
                className={inputCls}
                value={settings.label ?? ""}
                placeholder={role === "cover" ? "Portada" : "Contenido"}
                onChange={(e) => patch({ label: e.target.value })}
              />
            </label>

            {role === "content" ? (
              <label className="block space-y-1">
                <span className="font-medium text-[var(--color-muted)]">Estilo interior</span>
                <select
                  className={inputCls}
                  value={settings.contentMood ?? "classic"}
                  onChange={(e) => patch({ contentMood: e.target.value as InviteContentMood })}
                >
                  {CONTENT_MOODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <div className="space-y-2 border-t border-[var(--color-line)] pt-3">
              <p className="font-semibold tracking-wider text-[var(--color-muted)] uppercase">
                Transición al abrir
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {TX_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => patch({ transition: { ...tx, type: opt.value } })}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 text-left transition",
                      tx.type === opt.value
                        ? "border-[var(--color-gold)] bg-white shadow-sm"
                        : "border-[var(--color-line)] bg-[var(--shell-field)] hover:bg-[var(--shell-fill)]",
                    )}
                  >
                    <span className="block font-semibold text-[var(--color-ink)]">{opt.label}</span>
                    <span className="block text-[10px] text-[var(--color-muted)]">{opt.hint}</span>
                  </button>
                ))}
              </div>
              <label className="block space-y-1">
                <span className="text-[var(--color-muted)]">Duración (ms)</span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  className={inputCls}
                  value={tx.durationMs}
                  onChange={(e) =>
                    patch({ transition: { ...tx, durationMs: Math.max(0, Number(e.target.value) || 0) } })
                  }
                />
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(tx.confettiOnOpen)}
                  onChange={(e) => patch({ transition: { ...tx, confettiOnOpen: e.target.checked } })}
                  className="accent-[var(--color-gold)]"
                />
                Confeti al abrir
              </label>
            </div>

            {screen.layout === "heroOverlay" ? (
              <div className="space-y-2 border-t border-[var(--color-line)] pt-3">
                <p className="font-semibold tracking-wider text-[var(--color-muted)] uppercase">
                  Velo sobre foto (Hero)
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    className="editor-color-swatch h-8 w-10 cursor-pointer border border-[var(--color-line)] bg-transparent"
                    value={/^#[0-9A-Fa-f]{6}$/.test(overlay.color || "") ? overlay.color : "#000000"}
                    onChange={(e) => patch({ overlay: { ...overlay, color: e.target.value } })}
                  />
                  <input
                    className={`${inputCls} font-mono`}
                    value={overlay.color ?? "#000000"}
                    onChange={(e) => patch({ overlay: { ...overlay, color: e.target.value } })}
                  />
                </div>
                <label className="block space-y-1">
                  <span className="text-[var(--color-muted)]">Fuerza ({overlay.strength ?? 70}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={overlay.strength ?? 70}
                    onChange={(e) =>
                      patch({ overlay: { ...overlay, strength: Number(e.target.value) } })
                    }
                    className="w-full accent-[var(--color-gold)]"
                  />
                </label>
                <select
                  className={inputCls}
                  value={overlay.fade ?? "medium"}
                  onChange={(e) =>
                    patch({ overlay: { ...overlay, fade: e.target.value as InviteScreenOverlayFade } })
                  }
                >
                  <option value="short">Corto — velo bajo</option>
                  <option value="medium">Medio</option>
                  <option value="tall">Alto — cubre más foto</option>
                </select>
              </div>
            ) : null}

            <div className="space-y-2 border-t border-[var(--color-line)] pt-3">
              <p className="font-semibold tracking-wider text-[var(--color-muted)] uppercase">
                Fondo de pantalla
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  className="editor-color-swatch h-8 w-10 shrink-0 cursor-pointer border border-[var(--color-line)] bg-transparent"
                  value={/^#[0-9A-Fa-f]{6}$/.test(bg.color || "") ? bg.color : "#1A3328"}
                  onChange={(e) => patch({ background: { ...bg, color: e.target.value } })}
                />
                <input
                  className={`${inputCls} min-w-0 flex-1 font-mono`}
                  value={bg.color ?? ""}
                  placeholder="#1A3328 o vacío"
                  onChange={(e) => patch({ background: { ...bg, color: e.target.value } })}
                />
                {bg.color ? (
                  <button
                    type="button"
                    onClick={() => patch({ background: { ...bg, color: "" } })}
                    className="rounded px-2 py-1 text-[11px] text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10"
                  >
                    Limpiar
                  </button>
                ) : null}
              </div>

              <MediaPicker
                label="Imagen de fondo"
                compact
                value={bg.image ?? ""}
                onChange={(url, item) =>
                  patch({
                    background: {
                      ...bg,
                      image: url,
                      mediaPid: item?.pid,
                    },
                  })
                }
              />

              {bg.image ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    className={inputCls}
                    value={bg.size ?? "cover"}
                    onChange={(e) =>
                      patch({ background: { ...bg, size: e.target.value as InviteScreenBackgroundSize } })
                    }
                  >
                    <option value="cover">cover</option>
                    <option value="contain">contain</option>
                    <option value="auto">auto</option>
                  </select>
                  <select
                    className={inputCls}
                    value={bg.position ?? "center"}
                    onChange={(e) => patch({ background: { ...bg, position: e.target.value } })}
                  >
                    <option value="center">center</option>
                    <option value="top">top</option>
                    <option value="bottom">bottom</option>
                  </select>
                  <select
                    className={inputCls}
                    value={bg.repeat ?? "no-repeat"}
                    onChange={(e) =>
                      patch({
                        background: {
                          ...bg,
                          repeat: e.target.value as NonNullable<InviteScreenSettings["background"]>["repeat"],
                        },
                      })
                    }
                  >
                    <option value="no-repeat">no-repeat</option>
                    <option value="repeat">repeat</option>
                  </select>
                </div>
              ) : null}
            </div>

            <div className="space-y-2 border-t border-[var(--color-line)] pt-3">
              <p className="font-semibold tracking-wider text-[var(--color-muted)] uppercase">
                Música en pantalla
              </p>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={aud.enabled}
                  onChange={(e) => patch({ audio: { ...aud, enabled: e.target.checked } })}
                  className="accent-[var(--color-gold)]"
                />
                Reproducir playlist
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[var(--color-muted)]">Volumen (0-100)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!aud.enabled}
                    className={inputCls}
                    value={aud.volume ?? 80}
                    onChange={(e) =>
                      patch({ audio: { ...aud, volume: Math.min(100, Math.max(0, Number(e.target.value) || 0)) } })
                    }
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[var(--color-muted)]">Fade al salir (ms)</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    className={inputCls}
                    value={leave.fadeOutMs ?? 400}
                    onChange={(e) =>
                      patch({ onLeave: { ...leave, fadeOutMs: Math.max(0, Number(e.target.value) || 0) } })
                    }
                  />
                </label>
              </div>
            </div>
          </>
        ) : null}

        <div className="space-y-2 border-t border-[var(--color-line)] pt-3">
          <p className="font-semibold tracking-wider text-[var(--color-muted)] uppercase">
            RSVP y publicación
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[var(--color-muted)]">Estado</span>
              <select
                className={inputCls}
                value={status}
                onChange={(e) => onStatus(e.target.value)}
              >
                <option value="draft">Borrador</option>
                <option value="published">Publicado</option>
                <option value="archived">Archivado</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[var(--color-muted)]">Slug (/e/…)</span>
              <input
                className={`${inputCls} font-mono`}
                value={slug}
                onChange={(e) => onSlug(e.target.value)}
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[var(--color-muted)]">Tipo de confirmación</span>
            <select
              className={inputCls}
              value={rsvpMode}
              onChange={(e) => onRsvpMode(e.target.value)}
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="form">Lista de invitados</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[var(--color-muted)]">Texto botón confirmar</span>
            <input
              className={inputCls}
              value={confirmLabel}
              onChange={(e) => onConfirmLabel(e.target.value)}
            />
          </label>
          {rsvpMode === "whatsapp" ? (
            <>
              <label className="block space-y-1">
                <span className="text-[var(--color-muted)]">Teléfono WhatsApp</span>
                <input
                  className={inputCls}
                  value={whatsappPhone}
                  onChange={(e) => onWhatsappPhone(e.target.value)}
                  placeholder="52999…"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--color-muted)]">Mensaje WhatsApp</span>
                <textarea
                  className="min-h-[4rem] w-full rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[var(--color-gold)]"
                  value={whatsappMessage}
                  onChange={(e) => onWhatsappMessage(e.target.value)}
                />
              </label>
            </>
          ) : (
            <div className="editor-nest-card space-y-2 border border-[var(--color-line)] bg-white">
              <p className="font-medium text-[var(--color-muted)]">
                Campos del formulario ({formFields.length})
              </p>
              {formFields.map((f, idx) => (
                <div key={`${f.key}-${idx}`} className="flex items-center gap-1">
                  <input
                    className={`${inputCls} flex-1`}
                    value={f.label}
                    onChange={(e) =>
                      onFormFields(
                        formFields.map((row, i) =>
                          i === idx ? { ...row, label: e.target.value } : row,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    disabled={formFields.length <= 1}
                    onClick={() => onFormFields(formFields.filter((_, i) => i !== idx))}
                    className="rounded px-2 py-1 text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10 disabled:opacity-40"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  onFormFields([
                    ...formFields,
                    {
                      key: `campo_${formFields.length + 1}`,
                      label: `Campo ${formFields.length + 1}`,
                      type: "text",
                      required: false,
                    },
                  ])
                }
                className="rounded-full border border-[var(--color-line)] px-3 py-1 text-[11px] font-semibold hover:bg-[var(--color-champagne)]"
              >
                + Agregar campo
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2.5 text-xs outline-none focus:border-[var(--color-gold)]";
