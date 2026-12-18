import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { MediaPicker } from "@/components/editor/media-picker";
import { INVITE_ANIM_ENTER, INVITE_ANIM_EXIT, type InviteBlockAnimation } from "@/lib/de/invite-block-animations";
import { DEFAULT_PLAYER_THEME } from "@/lib/de/invite-audio-player";
import { fillRsvpTemplate } from "@/lib/de/apply-rsvp-settings";
import type { InviteBlock, InviteBlockAction } from "@/lib/de/invite-document";
import {
  EDIT_KIND_LABEL,
  getByPath,
  setByPath,
  type DeEditKind,
  type DeElementStyle,
  type NairiAudioTheme,
  type NairiAudioTrack,
  type NairiConfig,
  type NairiScheduleItem,
} from "@/lib/de/nairi-config";
import type { DeFormField } from "@/lib/de/types";
import { cn } from "@/lib/utils";

const BLOCK_TYPE_TITLE: Record<string, string> = {
  heading: "Título",
  text: "Texto",
  image: "Imagen",
  button: "Confirmación / RSVP",
  countdown: "Contador",
  gallery: "Galería",
  schedule: "Agenda",
  padrinos: "Padrinos",
  map: "Ubicación",
  dress: "Vestimenta",
  gift: "Regalos",
  player: "Reproductor",
  spacer: "Espacio",
  html: "HTML",
  seal: "Sello abrir",
  dateBadge: "Badge fecha",
  calendar: "Calendario",
  frame: "Marco",
  greca: "Greca",
  date: "Fecha",
  envelopeArt: "Sobre acuarela",
  xvMark: "Mis · XV",
  ageMark: "Edad / años",
  eventMark: "Marca evento",
  mascot: "Mascota",
  portalOpen: "Portal circular",
  container: "Contenedor",
  boardingPass: "Boleto de destino",
  posterWord: "Cartel tipográfico",
  heroMotif: "Motivo de portada",
  stoneArch: "Arco de cantera",
  waxEnvelope: "Sobre con lacre",
  saveTheDate: "Save the date",
  rsvpCard: "Confirmación",
  lodging: "Hospedaje y traslados",
  giftTable: "Mesa universal",
  cashFund: "Fondo",
  guestPass: "Pase de invitado",
  dressSplit: "Vestimenta partida",
  privateGate: "Entrada privada",
};

const WA_VARS = ["{{name}}", "{{event}}", "{{link}}"] as const;

type BlockInspectorPanelProps = {
  block: InviteBlock | null;
  palette?: string[];
  kind: DeEditKind | null;
  path: string | null;
  screens: { id: string; label: string }[];
  nairi: NairiConfig | null;
  onNairi: (next: NairiConfig) => void;
  onPatchBlock: (patch: Partial<InviteBlock>) => void;
  canUp?: boolean;
  canDown?: boolean;
  onMoveDir?: (dir: -1 | 1) => void;
  onDuplicate?: () => void;
  onRemove?: () => void;
  rsvpMode: string;
  confirmLabel: string;
  whatsappPhone: string;
  whatsappMessage: string;
  formFields: DeFormField[];
  eventName: string;
  slug: string;
  onRsvpMode: (v: string) => void;
  onConfirmLabel: (v: string) => void;
  onWhatsappPhone: (v: string) => void;
  onWhatsappMessage: (v: string) => void;
  onFormFields: (v: DeFormField[]) => void;
  /** Opens Canva-style left “Reemplazar” panel for image/hero/mascot blocks. */
  onOpenReplace?: () => void;
  onClose: () => void;
};

/** Right rail — full InviteBlock + NairiConfig inspector with box model, actions, and animations. */
export function BlockInspectorPanel({
  block,
  palette = [],
  kind,
  path,
  screens,
  nairi,
  onNairi,
  onPatchBlock,
  canUp = false,
  canDown = false,
  onMoveDir,
  onDuplicate,
  onRemove,
  rsvpMode,
  confirmLabel,
  whatsappPhone,
  whatsappMessage,
  formFields,
  eventName,
  slug,
  onRsvpMode,
  onConfirmLabel,
  onWhatsappPhone,
  onWhatsappMessage,
  onFormFields,
  onOpenReplace,
  onClose,
}: BlockInspectorPanelProps) {
  const title = block
    ? (BLOCK_TYPE_TITLE[block.type] ?? block.type)
    : kind
      ? (EDIT_KIND_LABEL[kind] ?? "Editar")
      : "Bloque";

  const style: DeElementStyle = block?.style ?? {};
  const opacity = Math.round(Number(style.opacity ?? 1) * 100);

  function patchStyle(partial: Partial<DeElementStyle>) {
    if (!block) return;
    const next: DeElementStyle = { ...(block.style ?? {}), ...partial };
    for (const k of Object.keys(partial) as (keyof DeElementStyle)[]) {
      const v = partial[k];
      if (v == null || String(v).trim() === "") delete next[k];
    }
    onPatchBlock({ style: Object.keys(next).length ? next : undefined });
  }

  function patchProps(partial: Record<string, unknown>) {
    if (!block) return;
    onPatchBlock({ props: { ...(block.props ?? {}), ...partial } });
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-2.5">
      <div className="flex shrink-0 items-center justify-between gap-1 px-1">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wider text-[var(--color-muted)] uppercase">Capa seleccionada</p>
          <h2 className="mt-0.5 truncate text-[15px] font-semibold">{title}</h2>
        </div>
        {block ? (
          <span title={block.bind || block.id} className="ml-auto max-w-[30%] truncate rounded-full border border-[var(--color-line)] bg-[var(--shell-field)] px-2 py-0.5 font-mono text-xs text-[var(--shell-link)]">
            {block.bind?.split(".").pop() || block.type}
          </span>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          aria-label="Deseleccionar capa"
          className="editor-icon grid size-8 shrink-0 place-items-center rounded-full text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
        >
          <X size={16} />
        </button>
      </div>

      {block ? (
        <div className="editor-block-actions flex shrink-0 items-center justify-between gap-1 border border-[var(--color-line)] bg-[var(--shell-field)]">
            {onMoveDir ? (
              <>
                <button
                  type="button"
                  disabled={!canUp}
                  onClick={() => onMoveDir(-1)}
                  title="Subir"
                  aria-label="Subir capa"
                  className="p-1.5 text-[var(--color-ink)] hover:bg-white disabled:opacity-30"
                >
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canDown}
                  onClick={() => onMoveDir(1)}
                  title="Bajar"
                  aria-label="Bajar capa"
                  className="p-1.5 text-[var(--color-ink)] hover:bg-white disabled:opacity-30"
                >
                  <ArrowDown className="size-3.5" />
                </button>
              </>
            ) : null}
            {onDuplicate ? (
              <button
                type="button"
                onClick={onDuplicate}
                title="Duplicar (Ctrl+D)"
                aria-label="Duplicar capa"
              >
                <Copy size={16} />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onPatchBlock({ visible: block.visible === false ? true : false })}
              title={block.visible === false ? "Mostrar" : "Ocultar"}
              aria-label={block.visible === false ? "Mostrar capa" : "Ocultar capa"}
            >
              {block.visible === false ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              title="Eliminar (Supr)"
              aria-label="Eliminar capa"
              className="p-1.5 text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10"
            >
              <Trash2 className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div key={block?.id} className="editor-properties min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain text-xs">
        {block ? (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold">Acabado y color</h3>
              <span className="truncate font-mono text-[var(--color-muted)]">{style.background || "Original"}</span>
            </div>
            <div className="flex flex-wrap gap-1" role="group" aria-label="Color de fondo">
              {Array.from(new Set(palette)).map((color) => (
                <button key={color} type="button" title={color} aria-label={`Fondo ${color}`}
                  className="editor-swatch grid place-items-center rounded-full" aria-pressed={style.background === color}
                  onClick={() => patchStyle({ background: color })}>
                  <span className="size-7 rounded-full border border-black/15" style={{ backgroundColor: color }} />
                </button>
              ))}
              <button type="button" className="editor-swatch grid place-items-center rounded-full text-[var(--color-muted)]"
                title="Quitar fondo" aria-label="Quitar fondo" onClick={() => patchStyle({ background: "" })}>
                <RotateCcw size={15} />
              </button>
            </div>
            <label className="block">
              <span className="flex items-center justify-between font-medium">Opacidad <span className="font-mono">{opacity}%</span></span>
              <input type="range" min="0" max="100" value={opacity} aria-label="Opacidad" aria-valuetext={`${opacity}%`}
                className="block w-full accent-[var(--shell-accent)]"
                onChange={(e) => patchStyle({ opacity: String(Number(e.target.value) / 100) })} />
            </label>
          </section>
        ) : null}
        {/* --- Type-specific content fields --- */}
        {block?.type === "container" ? (
          <ContainerFields block={block} patchProps={patchProps} />
        ) : block?.type === "spacer" ? (
          <SpacerFields block={block} patchProps={patchProps} />
        ) : block?.type === "html" ? (
          <HtmlBlockFields block={block} patchProps={patchProps} />
        ) : block?.type === "greca" ? (
          <Field label="Estilo de greca">
            <select
              className={inputCls}
              value={String(block.props?.variant ?? "flourish")}
              onChange={(e) => patchProps({ variant: e.target.value })}
            >
              <option value="flourish">Floritura</option>
              <option value="line">Línea con diamante</option>
              <option value="lace">Encaje</option>
            </select>
          </Field>
        ) : block?.type === "seal" ? (
          <Field label="Texto del sello">
            <input
              className={inputCls}
              value={String(block.props?.label ?? "Abrir")}
              onChange={(e) => patchProps({ label: e.target.value })}
            />
          </Field>
        ) : block?.type === "portalOpen" ? (
          <div className="space-y-3">
            <Field label="Texto del portal">
              <input
                className={inputCls}
                value={String(block.props?.hint ?? "Presiona para ingresar")}
                onChange={(e) => patchProps({ hint: e.target.value })}
              />
            </Field>
            {nairi ? (
              <MediaPicker
                label="Imagen del portal"
                value={String(getByPath(nairi, block.bind || "images.hero") ?? "")}
                onChange={(url) => onNairi(setByPath(nairi, block.bind || "images.hero", url))}
              />
            ) : null}
          </div>
        ) : block?.type === "envelopeArt" ? (
          <div className="space-y-3">
            <Field label="Tono del sobre">
              <select
                className={inputCls}
                value={String(block.props?.tint ?? "blush")}
                onChange={(e) => patchProps({ tint: e.target.value })}
              >
                <option value="blush">Rosa / Blush</option>
                <option value="champagne">Champagne / Dorado</option>
                <option value="sage">Salvia / Verde</option>
                <option value="navy">Azul noche</option>
              </select>
            </Field>
            <Field label="Texto en sello (opcional)">
              <input
                className={inputCls}
                value={String(block.props?.sealLabel ?? "")}
                onChange={(e) => patchProps({ sealLabel: e.target.value })}
              />
            </Field>
          </div>
        ) : block?.type === "eventMark" ? (
          <div className="space-y-3">
            <Field label="Línea superior">
              <input
                className={inputCls}
                value={String(block.props?.line1 ?? "")}
                onChange={(e) => patchProps({ line1: e.target.value })}
                placeholder="MI"
              />
            </Field>
            <Field label="Línea principal">
              <input
                className={inputCls}
                value={String(block.props?.line2 ?? "")}
                onChange={(e) => patchProps({ line2: e.target.value })}
                placeholder="CUMPLEAÑOS"
              />
            </Field>
          </div>
        ) : block?.type === "ageMark" ? (
          <div className="space-y-3">
            <Field label="Variante">
              <select
                className={inputCls}
                value={String(block.props?.variant ?? "elegant")}
                onChange={(e) => patchProps({ variant: e.target.value })}
              >
                <option value="elegant">Elegante</option>
                <option value="comic">Cómic</option>
                <option value="stamp">Sello</option>
              </select>
            </Field>
            <Field label="Número / edad">
              <input
                className={inputCls}
                value={String(block.props?.age ?? "")}
                onChange={(e) => patchProps({ age: e.target.value })}
                placeholder="15"
              />
            </Field>
            <Field label="Unidad">
              <input
                className={inputCls}
                value={String(block.props?.unit ?? "años")}
                onChange={(e) => patchProps({ unit: e.target.value })}
              />
            </Field>
            <Field label="Texto superior">
              <input
                className={inputCls}
                value={String(block.props?.kicker ?? "")}
                onChange={(e) => patchProps({ kicker: e.target.value })}
              />
            </Field>
          </div>
        ) : block?.type === "xvMark" ? (
          <div className="space-y-3">
            <Field label="Prefijo">
              <input
                className={inputCls}
                value={String(block.props?.mis ?? block.props?.kicker ?? "Mis")}
                onChange={(e) => patchProps({ mis: e.target.value, kicker: e.target.value })}
              />
            </Field>
            <Field label="Texto central">
              <input
                className={inputCls}
                value={String(block.props?.mark ?? block.props?.main ?? "XV")}
                onChange={(e) => patchProps({ mark: e.target.value, main: e.target.value })}
              />
            </Field>
          </div>
        ) : kind === "confirm" || block?.type === "button" ? (
          <ConfirmFields
            rsvpMode={rsvpMode}
            confirmLabel={confirmLabel}
            whatsappPhone={whatsappPhone}
            whatsappMessage={whatsappMessage}
            formFields={formFields}
            eventName={eventName}
            slug={slug}
            onRsvpMode={onRsvpMode}
            onConfirmLabel={(v) => {
              onConfirmLabel(v);
              if (block) patchProps({ label: v });
            }}
            onWhatsappPhone={onWhatsappPhone}
            onWhatsappMessage={onWhatsappMessage}
            onFormFields={onFormFields}
          />
        ) : !nairi ? (
          <p className="text-[var(--color-muted)]">
            Edita el diseño o props desde las secciones de abajo.
          </p>
        ) : block?.type === "frame" || kind === "text" || block?.type === "heading" ? (
          <div className="space-y-3">
            {block?.type === "frame" ? (
              <Field label="Estilo de marco">
                <select
                  className={inputCls}
                  value={String(block.props?.variant ?? "oval")}
                  onChange={(e) => patchProps({ variant: e.target.value })}
                >
                  <option value="oval">Óvalo</option>
                  <option value="baroque">Barroco</option>
                  <option value="ticket">Ticket</option>
                </select>
              </Field>
            ) : null}
            {block?.type === "heading" ? (
              <Field label="Nivel">
                <select
                  className={inputCls}
                  value={String(block.props?.level ?? 2)}
                  onChange={(e) => patchProps({ level: Number(e.target.value) })}
                >
                  <option value="1">H1 (Principal)</option>
                  <option value="2">H2 (Sección)</option>
                  <option value="3">H3 (Subtítulo)</option>
                </select>
              </Field>
            ) : null}
            {block?.bind && nairi ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--color-muted)]">Texto (variable: {block.bind})</span>
                  <button
                    type="button"
                    onClick={() => {
                      const currentText = String(getByPath(nairi, block.bind!) ?? "");
                      onPatchBlock({
                        bind: undefined,
                        props: { ...(block.props ?? {}), text: currentText },
                      });
                    }}
                    className="text-[10px] font-medium text-[var(--color-gold-deep)] hover:underline"
                    title="Convierte este bloque a texto independiente para no alterar otros bloques ligados"
                  >
                    Hacer texto propio
                  </button>
                </div>
                <textarea
                  className={textareaCls}
                  value={String(getByPath(nairi, block.bind) ?? "")}
                  onChange={(e) => onNairi(setByPath(nairi, block.bind!, e.target.value))}
                />
              </div>
            ) : block ? (
              <Field label="Texto del bloque">
                <textarea
                  className={textareaCls}
                  value={String(block.props?.text ?? "")}
                  placeholder="Escribe el texto…"
                  onChange={(e) => patchProps({ text: e.target.value })}
                />
              </Field>
            ) : nairi ? (
              <Field label={`Texto (${path || "welcome"})`}>
                <textarea
                  className={textareaCls}
                  value={String(getByPath(nairi, path || "welcome") ?? "")}
                  onChange={(e) => onNairi(setByPath(nairi, path || "welcome", e.target.value))}
                />
              </Field>
            ) : null}
          </div>
        ) : kind === "countdown" || block?.type === "countdown" ? (
          <div className="space-y-3">
            <Field label="Fecha ISO (contador)">
              <input
                className={`${inputCls} font-mono`}
                value={nairi.eventDateISO}
                onChange={(e) => onNairi({ ...nairi, eventDateISO: e.target.value })}
                placeholder="2027-06-12T18:00:00-06:00"
              />
            </Field>
            <Field label="Etiqueta contador">
              <input
                className={inputCls}
                value={nairi.ui.countdownLabel ?? ""}
                onChange={(e) =>
                  onNairi({ ...nairi, ui: { ...nairi.ui, countdownLabel: e.target.value } })
                }
              />
            </Field>
          </div>
        ) : kind === "date" || block?.type === "date" || block?.type === "calendar" ? (
          <div className="space-y-3">
            {block?.type === "date" ? (
              <Field label="Diseño de fecha">
                <select
                  className={inputCls}
                  value={String(block.props?.variant ?? "elegant")}
                  onChange={(e) => patchProps({ variant: e.target.value })}
                >
                  <option value="elegant">Elegante</option>
                  <option value="pill">Píldora</option>
                  <option value="split">Split (semana | día | mes)</option>
                  <option value="stack">Apilada vertical</option>
                  <option value="pipes">Con pipes (30 | 11)</option>
                </select>
              </Field>
            ) : null}
            <div className="grid grid-cols-3 gap-1.5">
              {(["weekday", "day", "month"] as const).map((k) => (
                <Field key={k} label={k === "weekday" ? "Sem." : k === "day" ? "Día" : "Mes"}>
                  <input
                    className={inputCls}
                    value={nairi.dateLabel[k]}
                    onChange={(e) =>
                      onNairi({
                        ...nairi,
                        dateLabel: { ...nairi.dateLabel, [k]: e.target.value },
                      })
                    }
                  />
                </Field>
              ))}
            </div>
            <Field label="Fecha ISO">
              <input
                className={`${inputCls} font-mono`}
                value={nairi.eventDateISO}
                onChange={(e) => onNairi({ ...nairi, eventDateISO: e.target.value })}
              />
            </Field>
          </div>
        ) : kind === "hero" || block?.type === "image" || block?.type === "mascot" ? (
          <div className="space-y-3">
            {onOpenReplace ? (
              <button
                type="button"
                onClick={onOpenReplace}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--shell-fill)] text-[13px] font-semibold"
              >
                <ImagePlus size={16} />
                Reemplazar imagen
              </button>
            ) : null}
            {block?.type === "image" ? (
              <Field label="Estilo de marco">
                <select
                  className={inputCls}
                  value={String(block.props?.variant ?? "photo")}
                  onChange={(e) => patchProps({ variant: e.target.value })}
                >
                  <option value="photo">Foto normal</option>
                  <option value="fullBleed">Full-bleed portada</option>
                  <option value="arch">Arco floral</option>
                  <option value="card">Circular</option>
                </select>
              </Field>
            ) : null}
            {(() => {
              const imgPath =
                (block?.bind || path)?.startsWith("images.") &&
                (block?.bind || path) !== "images.gallery"
                  ? (block?.bind || path)!
                  : block?.type === "mascot"
                    ? "images.mascot"
                    : "images.hero";
              return (
                <details className="space-y-2">
                  <summary>URL y biblioteca</summary>
                  <MediaPicker
                    label={imgPath === "images.mascot" ? "Foto mascota / personaje" : "Imagen"}
                    value={String(getByPath(nairi, imgPath) ?? "")}
                    onChange={(url) => onNairi(setByPath(nairi, imgPath, url))}
                  />
                </details>
              );
            })()}
          </div>
        ) : kind === "gallery" || block?.type === "gallery" ? (
          <GalleryFields nairi={nairi} onNairi={onNairi} />
        ) : kind === "schedule" || block?.type === "schedule" ? (
          <ScheduleFields nairi={nairi} onNairi={onNairi} />
        ) : kind === "padrinos" || block?.type === "padrinos" ? (
          <div className="space-y-3">
            <Field label="Título sección">
              <input
                className={inputCls}
                value={nairi.ui.padrinosTitle ?? ""}
                onChange={(e) =>
                  onNairi({ ...nairi, ui: { ...nairi.ui, padrinosTitle: e.target.value } })
                }
              />
            </Field>
            <Field label="Padrinos (uno por línea)">
              <textarea
                className={`${textareaCls} min-h-[8rem] font-mono`}
                value={(nairi.padrinos ?? []).join("\n")}
                onChange={(e) =>
                  onNairi({
                    ...nairi,
                    padrinos: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </Field>
          </div>
        ) : kind === "location" || block?.type === "map" ? (
          <div className="space-y-3">
            <Field label="Título">
              <input
                className={inputCls}
                value={nairi.ui.locationTitle ?? ""}
                onChange={(e) =>
                  onNairi({ ...nairi, ui: { ...nairi.ui, locationTitle: e.target.value } })
                }
                placeholder="UBICACIÓN"
              />
            </Field>
            <Field label="Nombre del lugar">
              <input
                className={inputCls}
                value={nairi.ui.locationName ?? ""}
                onChange={(e) =>
                  onNairi({ ...nairi, ui: { ...nairi.ui, locationName: e.target.value } })
                }
                placeholder="Salón / Jardín"
              />
            </Field>
            <Field label="Texto del botón">
              <input
                className={inputCls}
                value={nairi.ui.location ?? ""}
                onChange={(e) =>
                  onNairi({ ...nairi, ui: { ...nairi.ui, location: e.target.value } })
                }
                placeholder="VER UBICACIÓN"
              />
            </Field>
            <Field label="URL Google / Apple Maps">
              <input
                className={`${inputCls} font-mono`}
                value={nairi.mapsUrl}
                onChange={(e) => onNairi({ ...nairi, mapsUrl: e.target.value.trim() })}
                placeholder="https://maps.app.goo.gl/…"
              />
            </Field>
          </div>
        ) : kind === "dress" || block?.type === "dress" ? (
          <div className="space-y-3">
            <Field label="Título">
              <input
                className={inputCls}
                value={nairi.ui.dressTitle ?? ""}
                onChange={(e) =>
                  onNairi({ ...nairi, ui: { ...nairi.ui, dressTitle: e.target.value } })
                }
              />
            </Field>
            <Field label="Código de vestimenta">
              <input
                className={inputCls}
                value={nairi.dressCode}
                onChange={(e) => onNairi({ ...nairi, dressCode: e.target.value })}
              />
            </Field>
            <Field label="Nota">
              <textarea
                className={textareaCls}
                value={nairi.dressNote}
                onChange={(e) => onNairi({ ...nairi, dressNote: e.target.value })}
              />
            </Field>
          </div>
        ) : kind === "gift" || block?.type === "gift" ? (
          <Field label="Nota de regalo">
            <textarea
              className={textareaCls}
              value={nairi.giftNote}
              onChange={(e) => onNairi({ ...nairi, giftNote: e.target.value })}
            />
          </Field>
        ) : kind === "player" || block?.type === "player" ? (
          <PlayerFields
            block={block}
            patchProps={patchProps}
            nairi={nairi}
            onNairi={onNairi}
          />
        ) : null}

        {/* --- Block click action --- */}
        {block ? (
          <details className="space-y-2">
            <summary>Acción al tocar</summary>
            <ActionFields
              value={block.action}
              screens={screens}
              onChange={(action) => onPatchBlock({ action })}
            />
          </details>
        ) : null}

        {/* --- Block styling & Box model --- */}
        {block ? (
          <div className="space-y-3 border-t border-[var(--color-line)] pt-3">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold">
                Tamaño y diseño
              </p>
              <button
                type="button"
                onClick={() => onPatchBlock({ style: undefined })}
                title="Resetear estilos"
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
              >
                <RotateCcw className="size-3" /> Reiniciar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Field label="Ancho">
                <input className={inputCls} value={style.width ?? ""} placeholder="Auto" onChange={(e) => patchStyle({ width: e.target.value })} />
              </Field>
              <Field label="Alto">
                <input className={inputCls} value={style.height ?? ""} placeholder="Auto" onChange={(e) => patchStyle({ height: e.target.value })} />
              </Field>
            </div>
            <div className="grid gap-2">
              <ColorInput
                label="Color texto"
                value={style.color ?? ""}
                onChange={(v) => patchStyle({ color: v })}
              />
              <ColorInput
                label="Color fondo"
                value={style.background ?? ""}
                onChange={(v) => patchStyle({ background: v })}
              />
            </div>

            <div>
              <p className="mb-1 text-[var(--color-muted)]">Alineación</p>
              <div className="flex gap-1">
                {(
                  [
                    ["left", AlignLeft, "Izquierda"],
                    ["center", AlignCenter, "Centro"],
                    ["right", AlignRight, "Derecha"],
                  ] as const
                ).map(([val, Icon, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    aria-label={lbl}
                    onClick={() => patchStyle({ textAlign: val })}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-md border",
                      style.textAlign === val
                        ? "border-[var(--color-gold)] bg-[var(--color-champagne)]"
                        : "border-[var(--color-line)] hover:bg-[var(--color-ivory)]",
                    )}
                  >
                    <Icon className="size-3.5" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => patchStyle({ textAlign: "" })}
                  className={cn(
                    "rounded-md border px-2 text-[11px]",
                    !style.textAlign
                      ? "border-[var(--color-gold)] bg-[var(--color-champagne)]"
                      : "border-[var(--color-line)]",
                  )}
                >
                  Auto
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Field label="Tamaño fuente">
                <select
                  className={inputCls}
                  value={style.fontSize ?? ""}
                  onChange={(e) => patchStyle({ fontSize: e.target.value })}
                >
                  <option value="">Default</option>
                  <option value="0.75rem">XS (12px)</option>
                  <option value="0.875rem">S (14px)</option>
                  <option value="1rem">M (16px)</option>
                  <option value="1.25rem">L (20px)</option>
                  <option value="1.5rem">XL (24px)</option>
                  <option value="2rem">2XL (32px)</option>
                  <option value="2.75rem">3XL (44px)</option>
                  <option value="clamp(2rem,7vw,3.25rem)">Display</option>
                </select>
              </Field>
              <Field label="Peso">
                <select
                  className={inputCls}
                  value={style.fontWeight ?? ""}
                  onChange={(e) => patchStyle({ fontWeight: e.target.value })}
                >
                  <option value="">Default</option>
                  <option value="300">Light</option>
                  <option value="400">Regular</option>
                  <option value="500">Medium</option>
                  <option value="600">Semibold</option>
                  <option value="700">Bold</option>
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Field label="Ancho máx.">
                <input
                  className={inputCls}
                  value={style.maxWidth ?? ""}
                  placeholder="auto / 80% / 24rem"
                  onChange={(e) => patchStyle({ maxWidth: e.target.value })}
                />
              </Field>
              <Field label="Radio borde">
                <input
                  className={inputCls}
                  value={style.borderRadius ?? ""}
                  placeholder="0 / 12px / 999px"
                  onChange={(e) => patchStyle({ borderRadius: e.target.value })}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Field label="Margen">
                <input
                  className={`${inputCls} font-mono`}
                  value={style.margin ?? ""}
                  placeholder="1rem auto"
                  onChange={(e) => patchStyle({ margin: e.target.value })}
                />
              </Field>
              <Field label="Relleno">
                <input
                  className={`${inputCls} font-mono`}
                  value={style.padding ?? ""}
                  placeholder="0.75rem 1rem"
                  onChange={(e) => patchStyle({ padding: e.target.value })}
                />
              </Field>
            </div>

            <Field label="Rotación / transform">
              <div className="flex items-center gap-1.5">
                <input
                  className={`${inputCls} flex-1 font-mono`}
                  value={style.transform ?? ""}
                  placeholder="rotate(0deg)"
                  onChange={(e) => patchStyle({ transform: e.target.value })}
                />
                {style.transform ? (
                  <button
                    type="button"
                    onClick={() => patchStyle({ transform: "" })}
                    className="rounded px-2 py-1 text-[11px] text-[var(--color-muted)] hover:bg-[var(--color-champagne)]"
                  >
                    0°
                  </button>
                ) : null}
              </div>
            </Field>
          </div>
        ) : null}

        {/* --- Block animations --- */}
        {block ? (
          <AnimationFields
            value={block.animation}
            onChange={(animation) => onPatchBlock({ animation })}
          />
        ) : null}
      </div>
    </div>
  );
}

function ContainerFields({
  block,
  patchProps,
}: {
  block: InviteBlock;
  patchProps: (partial: Record<string, unknown>) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-[11px] text-[var(--color-muted)]">
        Agrupa bloques hijos. En Capas o en el lienzo arrastra bloques dentro.
      </p>
      <Field label="Variante">
        <select
          className={inputCls}
          value={String(block.props?.variant ?? "plain")}
          onChange={(e) => patchProps({ variant: e.target.value })}
        >
          <option value="plain">Plain</option>
          <option value="comic-yellow">Cómic amarilla</option>
          <option value="comic-red">Cómic roja</option>
          <option value="comic-blue">Cómic azul</option>
        </select>
      </Field>
      <MediaPicker
        label="Imagen de fondo"
        compact
        value={String(block.props?.backgroundImage ?? "")}
        onChange={(url) => patchProps({ backgroundImage: url })}
      />
      <p className="text-[11px] text-[var(--color-muted)]">
        Hijos: {block.children?.length ?? 0}
      </p>
    </div>
  );
}

function SpacerFields({
  block,
  patchProps,
}: {
  block: InviteBlock;
  patchProps: (partial: Record<string, unknown>) => void;
}) {
  const h = String(block.props?.height ?? "2rem");
  const rem = Number.parseFloat(h) || 2;
  return (
    <div className="space-y-2">
      <Field label={`Altura (${rem}rem)`}>
        <input
          type="range"
          min={0.25}
          max={12}
          step={0.25}
          value={rem}
          onChange={(e) => patchProps({ height: `${e.target.value}rem` })}
          className="w-full accent-[var(--color-gold)]"
        />
      </Field>
      <div className="flex flex-wrap gap-1">
        {["0.75rem", "1.5rem", "2rem", "3rem", "5rem"].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => patchProps({ height: v })}
            className={cn(
              "rounded border px-2 py-0.5 text-[11px]",
              h === v
                ? "border-[var(--color-gold)] bg-[var(--color-champagne)]"
                : "border-[var(--color-line)]",
            )}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function HtmlBlockFields({
  block,
  patchProps,
}: {
  block: InviteBlock;
  patchProps: (partial: Record<string, unknown>) => void;
}) {
  const val = String(block.props?.html ?? "");
  const [draft, setDraft] = useState(val);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraft(val);
  }, [block.id, val]);

  return (
    <Field label="HTML personalizado">
      <textarea
        className={`${textareaCls} min-h-[8rem] font-mono`}
        value={draft}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          if (timerRef.current) window.clearTimeout(timerRef.current);
          timerRef.current = window.setTimeout(() => patchProps({ html: next }), 400);
        }}
        onBlur={() => {
          if (draft !== val) patchProps({ html: draft });
        }}
      />
    </Field>
  );
}

function ConfirmFields({
  rsvpMode,
  confirmLabel,
  whatsappPhone,
  whatsappMessage,
  formFields,
  eventName,
  slug,
  onRsvpMode,
  onConfirmLabel,
  onWhatsappPhone,
  onWhatsappMessage,
  onFormFields,
}: {
  rsvpMode: string;
  confirmLabel: string;
  whatsappPhone: string;
  whatsappMessage: string;
  formFields: DeFormField[];
  eventName: string;
  slug: string;
  onRsvpMode: (v: string) => void;
  onConfirmLabel: (v: string) => void;
  onWhatsappPhone: (v: string) => void;
  onWhatsappMessage: (v: string) => void;
  onFormFields: (v: DeFormField[]) => void;
}) {
  const waPreview = fillRsvpTemplate(whatsappMessage, {
    name: " Ana",
    event: eventName || "el evento",
    link: typeof window !== "undefined" ? `${window.location.origin}/e/${slug || "slug"}` : "/e/slug",
  });

  return (
    <div className="space-y-3">
      <Field label="Tipo de botón">
        <select
          className={inputCls}
          value={rsvpMode}
          onChange={(e) => onRsvpMode(e.target.value)}
        >
          <option value="whatsapp">WhatsApp</option>
          <option value="form">Lista de invitados</option>
        </select>
      </Field>
      <Field label="Texto del botón">
        <input
          className={inputCls}
          value={confirmLabel}
          onChange={(e) => onConfirmLabel(e.target.value)}
        />
      </Field>
      {rsvpMode === "whatsapp" ? (
        <>
          <Field label="Teléfono WhatsApp">
            <input
              className={inputCls}
              value={whatsappPhone}
              onChange={(e) => onWhatsappPhone(e.target.value)}
              placeholder="529994494909"
            />
          </Field>
          <Field label="Mensaje">
            <textarea
              className={textareaCls}
              value={whatsappMessage}
              onChange={(e) => onWhatsappMessage(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-1">
            {WA_VARS.map((tok) => (
              <button
                key={tok}
                type="button"
                onClick={() => onWhatsappMessage(`${whatsappMessage}${tok}`)}
                className="rounded border border-[var(--color-line)] bg-[var(--color-ivory)] px-1.5 py-0.5 font-mono text-[10px] hover:bg-[var(--color-champagne)]"
              >
                {tok}
              </button>
            ))}
          </div>
          <div className="rounded-lg bg-[var(--color-ivory)] p-2 text-[11px] whitespace-pre-wrap text-[var(--color-muted)]">
            {waPreview}
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] text-[var(--color-muted)]">Campos del formulario RSVP:</p>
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
                className="p-1 text-[var(--color-coral)] disabled:opacity-30"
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
            className="inline-flex items-center gap-1 rounded-full border border-[var(--color-line)] px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--color-champagne)]"
          >
            <Plus className="size-3" /> Campo
          </button>
        </div>
      )}
    </div>
  );
}

function GalleryFields({
  nairi,
  onNairi,
}: {
  nairi: NairiConfig;
  onNairi: (n: NairiConfig) => void;
}) {
  const gallery = nairi.images.gallery ?? [];
  return (
    <div className="space-y-3">
      <Field label="Título de galería">
        <input
          className={inputCls}
          value={nairi.ui.galleryTitle ?? ""}
          onChange={(e) =>
            onNairi({ ...nairi, ui: { ...nairi.ui, galleryTitle: e.target.value } })
          }
        />
      </Field>
      <Field label="Pista / subtítulo">
        <input
          className={inputCls}
          value={nairi.ui.galleryHint ?? ""}
          onChange={(e) =>
            onNairi({ ...nairi, ui: { ...nairi.ui, galleryHint: e.target.value } })
          }
        />
      </Field>
      <MediaPicker
        label="Agregar foto a galería"
        compact
        value=""
        onChange={(url) => {
          if (!url) return;
          onNairi({ ...nairi, images: { ...nairi.images, gallery: [...gallery, url] } });
        }}
      />
      {gallery.length > 0 ? (
        <ul className="space-y-1.5">
          {gallery.map((url, i) => (
            <li
              key={`${url}-${i}`}
              className="flex items-center gap-2 rounded-lg border border-[var(--color-line)] bg-[var(--color-ivory)] p-1.5"
            >
              <img src={url} alt="" className="size-10 rounded object-cover" />
              <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-[var(--color-muted)]">
                {url}
              </span>
              <button
                type="button"
                onClick={() =>
                  onNairi({
                    ...nairi,
                    images: { ...nairi.images, gallery: gallery.filter((_, idx) => idx !== i) },
                  })
                }
                className="p-1 text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10"
                title="Quitar"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ScheduleFields({
  nairi,
  onNairi,
}: {
  nairi: NairiConfig;
  onNairi: (n: NairiConfig) => void;
}) {
  const items = nairi.schedule ?? [];
  function patch(index: number, partial: Partial<NairiScheduleItem>) {
    onNairi({
      ...nairi,
      schedule: items.map((r, i) => (i === index ? { ...r, ...partial } : r)),
    });
  }
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div
          key={i}
          className="space-y-1 rounded-lg border border-[var(--color-line)] bg-[var(--color-ivory)] p-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-[var(--color-muted)]">#{i + 1}</span>
            <button
              type="button"
              onClick={() => onNairi({ ...nairi, schedule: items.filter((_, idx) => idx !== i) })}
              className="text-[var(--color-coral)]"
            >
              <Trash2 className="size-3" />
            </button>
          </div>
          <input
            className={inputCls}
            value={item.label}
            placeholder="Evento (ej. Ceremonia)"
            onChange={(e) => patch(i, { label: e.target.value })}
          />
          <input
            className={inputCls}
            value={item.time}
            placeholder="Hora (ej. 17:00)"
            onChange={(e) => patch(i, { time: e.target.value })}
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onNairi({ ...nairi, schedule: [...items, { label: "Nuevo momento", time: "19:00" }] })
        }
        className="inline-flex items-center gap-1 rounded-full border border-[var(--color-line)] px-3 py-1 text-[11px] font-semibold hover:bg-[var(--color-champagne)]"
      >
        <Plus className="size-3" /> Agregar hora
      </button>
    </div>
  );
}

function PlayerFields({
  block,
  patchProps,
  nairi,
  onNairi,
}: {
  block: InviteBlock | null;
  patchProps: (partial: Record<string, unknown>) => void;
  nairi: NairiConfig;
  onNairi: (n: NairiConfig) => void;
}) {
  const audio = nairi.audio ?? {
    tracks: [] as NairiAudioTrack[],
    autoplay: true,
    loop: true,
    theme: { ...DEFAULT_PLAYER_THEME },
  };
  const tracks = audio.tracks.length ? audio.tracks : [{ title: "", url: "" }];
  const theme: NairiAudioTheme = { ...DEFAULT_PLAYER_THEME, ...audio.theme };

  function patchAudio(partial: Partial<NonNullable<NairiConfig["audio"]>>) {
    const nextTracks = partial.tracks ?? tracks;
    const cleaned = nextTracks
      .map((t) => ({ title: t.title.trim(), url: t.url.trim(), mediaPid: t.mediaPid }))
      .filter((t) => t.url || t.title);
    onNairi({
      ...nairi,
      hasEmbeddedAudio: cleaned.some((t) => Boolean(t.url)),
      audio: {
        tracks: cleaned.length ? cleaned : nextTracks,
        autoplay: partial.autoplay ?? audio.autoplay ?? true,
        loop: partial.loop ?? audio.loop ?? true,
        theme: partial.theme ?? theme,
      },
    });
  }

  return (
    <div className="space-y-3">
      {block ? (
        <Field label="Estilo de reproductor">
          <select
            className={inputCls}
            value={String(block.props?.variant ?? "pill")}
            onChange={(e) => patchProps({ variant: e.target.value })}
          >
            <option value="pill">Píldora</option>
            <option value="card">Tarjeta</option>
            <option value="vinyl">Vinilo</option>
          </select>
        </Field>
      ) : null}
      <Field label="Texto del reproductor">
        <input
          className={inputCls}
          value={nairi.ui.playCta ?? "¡DALE PLAY!"}
          onChange={(e) =>
            onNairi({ ...nairi, ui: { ...nairi.ui, playCta: e.target.value } })
          }
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <ColorInput
          label="Fondo player"
          value={theme.background ?? DEFAULT_PLAYER_THEME.background}
          onChange={(v) => patchAudio({ theme: { ...theme, background: v } })}
        />
        <ColorInput
          label="Acento player"
          value={theme.accent ?? DEFAULT_PLAYER_THEME.accent}
          onChange={(v) => patchAudio({ theme: { ...theme, accent: v, foreground: v } })}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={audio.autoplay !== false}
            onChange={(e) => patchAudio({ autoplay: e.target.checked })}
            className="accent-[var(--color-gold)]"
          />
          Autoplay al abrir
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={audio.loop !== false}
            onChange={(e) => patchAudio({ loop: e.target.checked })}
            className="accent-[var(--color-gold)]"
          />
          Repetir
        </label>
      </div>
      <div className="space-y-2">
        <p className="font-semibold text-[var(--color-muted)]">Canciones</p>
        {tracks.map((tr, i) => (
          <div
            key={i}
            className="space-y-1.5 rounded-lg border border-[var(--color-line)] bg-[var(--color-ivory)] p-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-[var(--color-muted)]">
                Pista #{i + 1}
              </span>
              <button
                type="button"
                disabled={tracks.length <= 1}
                onClick={() => patchAudio({ tracks: tracks.filter((_, idx) => idx !== i) })}
                className="text-[var(--color-coral)] disabled:opacity-30"
              >
                <Trash2 className="size-3" />
              </button>
            </div>
            <input
              className={inputCls}
              value={tr.title}
              placeholder="Título"
              onChange={(e) =>
                patchAudio({
                  tracks: tracks.map((row, idx) =>
                    idx === i ? { ...row, title: e.target.value } : row,
                  ),
                })
              }
            />
            <MediaPicker
              label=""
              compact
              mimePrefix="audio/"
              value={tr.url}
              onChange={(url, item) =>
                patchAudio({
                  tracks: tracks.map((row, idx) =>
                    idx === i
                      ? {
                          ...row,
                          url,
                          mediaPid: item?.pid,
                          title:
                            row.title ||
                            item?.filename.replace(/\.[^.]+$/, "").replace(/_/g, " ") ||
                            "",
                        }
                      : row,
                  ),
                })
              }
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            patchAudio({ tracks: [...tracks, { title: `Canción ${tracks.length + 1}`, url: "" }] })
          }
          className="inline-flex items-center gap-1 rounded-full border border-[var(--color-line)] px-3 py-1 text-[11px] font-semibold hover:bg-[var(--color-champagne)]"
        >
          <Plus className="size-3" /> Agregar canción
        </button>
      </div>
    </div>
  );
}

function ActionFields({
  value,
  screens,
  onChange,
}: {
  value: InviteBlockAction | undefined;
  screens: { id: string; label: string }[];
  onChange: (next: InviteBlockAction | undefined) => void;
}) {
  const effective: InviteBlockAction = value ?? { kind: "none" };
  return (
    <div className="space-y-2">
      <select
        className={inputCls}
        value={effective.kind}
        onChange={(e) => {
          const k = e.target.value as InviteBlockAction["kind"];
          if (k === "none") onChange(undefined);
          else if (k === "url") onChange({ kind: "url", url: effective.url ?? "" });
          else onChange({ kind: "scene", scene: effective.scene ?? "invite" });
        }}
      >
        <option value="none">Ninguna</option>
        <option value="scene">Ir a pantalla</option>
        <option value="url">Abrir URL</option>
      </select>
      {effective.kind === "scene" ? (
        <select
          className={inputCls}
          value={effective.scene ?? "invite"}
          onChange={(e) => onChange({ kind: "scene", scene: e.target.value })}
        >
          {screens.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      ) : null}
      {effective.kind === "url" ? (
        <input
          className={inputCls}
          value={effective.url ?? ""}
          placeholder="https://…"
          onChange={(e) => onChange({ kind: "url", url: e.target.value })}
        />
      ) : null}
    </div>
  );
}

function AnimationFields({
  value,
  onChange,
}: {
  value: InviteBlockAnimation | undefined;
  onChange: (next: InviteBlockAnimation | undefined) => void;
}) {
  const enter = value?.enter ?? "";
  const exit = value?.exit ?? "";
  const durationMs = value?.durationMs ?? 800;
  const delayMs = value?.delayMs ?? 0;

  function patch(partial: Partial<InviteBlockAnimation>) {
    const next: InviteBlockAnimation = {
      enter: partial.enter !== undefined ? partial.enter : enter,
      exit: partial.exit !== undefined ? partial.exit : exit,
      durationMs: partial.durationMs !== undefined ? partial.durationMs : durationMs,
      delayMs: partial.delayMs !== undefined ? partial.delayMs : delayMs,
    };
    if (!next.enter?.trim() && !next.exit?.trim()) {
      onChange(undefined);
      return;
    }
    const cleaned: InviteBlockAnimation = {};
    if (next.enter?.trim()) cleaned.enter = next.enter.trim();
    if (next.exit?.trim()) cleaned.exit = next.exit.trim();
    if (next.durationMs && next.durationMs !== 800) cleaned.durationMs = next.durationMs;
    if (next.delayMs && next.delayMs > 0) cleaned.delayMs = next.delayMs;
    onChange(Object.keys(cleaned).length ? cleaned : undefined);
  }

  return (
    <div className="space-y-2 border-t border-[var(--color-line)] pt-3">
      <p className="font-semibold tracking-wider text-[var(--color-muted)] uppercase">
        Animación (Animate.css)
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Entrada">
          <select
            className={inputCls}
            value={enter}
            onChange={(e) => patch({ enter: e.target.value })}
          >
            {INVITE_ANIM_ENTER.map((o) => (
              <option key={o.value || "none"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Salida">
          <select
            className={inputCls}
            value={exit}
            onChange={(e) => patch({ exit: e.target.value })}
          >
            {INVITE_ANIM_EXIT.map((o) => (
              <option key={o.value || "none"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {enter || exit ? (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Duración (ms)">
            <input
              type="number"
              min={200}
              max={4000}
              step={100}
              className={inputCls}
              value={durationMs}
              onChange={(e) => patch({ durationMs: Number(e.target.value) || 800 })}
            />
          </Field>
          <Field label="Delay (ms)">
            <input
              type="number"
              min={0}
              max={3000}
              step={50}
              className={inputCls}
              value={delayMs}
              onChange={(e) => patch({ delayMs: Math.max(0, Number(e.target.value) || 0) })}
            />
          </Field>
        </div>
      ) : null}
    </div>
  );
}

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const hex = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#3d2f5c";
  return (
    <label className="block space-y-1">
      <span className="text-[var(--color-muted)]">{label}</span>
      <div className="flex items-center gap-1">
        <input
          type="color"
          className="editor-color-swatch h-8 w-8 shrink-0 cursor-pointer border border-[var(--color-line)] bg-transparent"
          value={hex}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          className={`${inputCls} min-w-0 flex-1 font-mono`}
          value={value}
          placeholder="#3d2f5c"
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </label>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-[var(--color-muted)]">{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  "h-8 w-full rounded-md border border-[var(--color-line)] bg-[var(--color-ivory)] px-2.5 text-xs outline-none focus:border-[var(--color-gold)]";
const textareaCls =
  "min-h-[4.5rem] w-full rounded-md border border-[var(--color-line)] bg-[var(--color-ivory)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--color-gold)]";
