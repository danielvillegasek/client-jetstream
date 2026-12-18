import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { MediaPicker } from "@/components/editor/media-picker";
import { INVITE_META_SLOTS } from "@/lib/de/invite-meta";
import {
  detectInviteVarKind,
  FONT_PRESETS,
  INVITE_VAR_KIND_LABEL,
  mediaMimeForVarKey,
  normalizeBoolean,
  toColorInputValue,
} from "@/lib/de/invite-var-types";
import type { InviteVariable } from "@/lib/de/invite-variables";
import { cn } from "@/lib/utils";

type GroupId =
  | "identidad"
  | "evento"
  | "fecha"
  | "textos"
  | "agenda"
  | "padrinos"
  | "css"
  | "otros";

const GROUP_TITLE: Record<GroupId, string> = {
  identidad: "Identidad / WhatsApp",
  evento: "Evento",
  fecha: "Fecha",
  textos: "Textos UI",
  agenda: "Agenda",
  padrinos: "Padrinos",
  css: "CSS",
  otros: "Otros",
};

const META_LABEL: Record<string, string> = Object.fromEntries(
  INVITE_META_SLOTS.map((s) => [s.key, s.label]),
);

const LABEL_BY_KEY: Record<string, string> = {
  honoreeName: "Nombre de la festejada",
  title: "Título / eyebrow",
  welcome: "Texto de bienvenida",
  eventDateISO: "Fecha ISO (contador)",
  "dateLabel.weekday": "Día de la semana",
  "dateLabel.day": "Día (número)",
  "dateLabel.month": "Mes",
  dressCode: "Código de vestimenta",
  dressNote: "Nota de vestimenta",
  giftNote: "Nota de regalo",
  mapsUrl: "URL de ubicación (Maps)",
  "whatsapp.phone": "WhatsApp · teléfono",
  "whatsapp.message": "WhatsApp · mensaje",
  "ui.openHint": "Pista al abrir el sobre",
  "ui.playCta": "CTA del reproductor",
  "ui.confirm": "Texto botón Confirmar",
  "ui.location": "Texto botón ubicación",
  "ui.padrinosTitle": "Título padrinos",
  "ui.dressTitle": "Título vestimenta",
  "ui.galleryTitle": "Título galería",
  "ui.galleryHint": "Pista de galería",
  "ui.countdownLabel": "Etiqueta del contador",
  "ui.days": "Label · días",
  "ui.hours": "Label · horas",
  "ui.minutes": "Label · minutos",
  "ui.seconds": "Label · segundos",
  "ui.audioMissing": "Aviso audio faltante",
  hasEmbeddedAudio: "Audio embebido (flag)",
};

function groupFor(row: InviteVariable): GroupId {
  if (row.source === "meta") return "identidad";
  if (row.source === "css") return "css";
  const k = row.key;
  if (k.startsWith("padrinos.")) return "padrinos";
  if (k.startsWith("schedule.")) return "agenda";
  if (
    k.startsWith("dateLabel.") ||
    k === "eventDateISO" ||
    k.startsWith("ui.countdown") ||
    k === "ui.days" ||
    k === "ui.hours" ||
    k === "ui.minutes" ||
    k === "ui.seconds"
  ) {
    return "fecha";
  }
  if (k.startsWith("ui.")) return "textos";
  if (
    k === "honoreeName" ||
    k === "title" ||
    k === "welcome" ||
    k === "mapsUrl" ||
    k.startsWith("whatsapp.") ||
    k === "dressCode" ||
    k === "dressNote" ||
    k === "giftNote"
  ) {
    return "evento";
  }
  return "otros";
}

function humanLabel(row: InviteVariable): string {
  if (row.source === "meta" && META_LABEL[row.key]) return META_LABEL[row.key]!;
  if (LABEL_BY_KEY[row.key]) return LABEL_BY_KEY[row.key]!;
  const schedule = /^schedule\.(\d+)\.(label|time)$/.exec(row.key);
  if (schedule) {
    const n = Number(schedule[1]) + 1;
    return schedule[2] === "label" ? `Agenda #${n} · nombre` : `Agenda #${n} · hora`;
  }
  const pad = /^padrinos\.(\d+)$/.exec(row.key);
  if (pad) return `Padrino #${Number(pad[1]) + 1}`;
  return row.key;
}

type VariablesPanelProps = {
  variables: InviteVariable[];
  syncKey?: string;
  onLiveChange: (edits: InviteVariable[]) => void;
  onClose?: () => void;
};

/** Full InviteDocument variables editor (CONFIG + CSS + OG meta). */
export function VariablesPanel({
  variables,
  syncKey = "",
  onLiveChange,
  onClose,
}: VariablesPanelProps) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<GroupId | "all">("all");
  const [rows, setRows] = useState<InviteVariable[]>(() => variables.map((v) => ({ ...v })));
  const userEditedRef = useRef(false);
  const onLiveRef = useRef(onLiveChange);
  onLiveRef.current = onLiveChange;

  useEffect(() => {
    userEditedRef.current = false;
    setRows(variables.map((v) => ({ ...v })));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-seed only when project changes
  }, [syncKey]);

  // Keep new variables discovered from document edits if user hasn't touched them yet.
  useEffect(() => {
    setRows((prev) => {
      const byId = new Map(prev.map((r) => [r.id, r]));
      let changed = false;
      const merged = variables.map((v) => {
        const existing = byId.get(v.id);
        if (!existing) {
          changed = true;
          return { ...v };
        }
        return existing;
      });
      return changed || merged.length !== prev.length ? merged : prev;
    });
  }, [variables]);

  useEffect(() => {
    if (!userEditedRef.current) return;
    onLiveRef.current(rows);
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (group !== "all" && groupFor(r) !== group) return false;
      if (!needle) return true;
      const label = humanLabel(r).toLowerCase();
      return (
        label.includes(needle) ||
        r.key.toLowerCase().includes(needle) ||
        r.value.toLowerCase().includes(needle) ||
        GROUP_TITLE[groupFor(r)].toLowerCase().includes(needle)
      );
    });
  }, [rows, q, group]);

  function patch(id: string, value: string) {
    userEditedRef.current = true;
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, value } : r)));
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
        <div>
          <p className="text-sm font-semibold">Variables</p>
          <p className="text-[11px] text-[var(--color-muted)]">
            CONFIG, CSS e identidad (WhatsApp / OG) en vivo.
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

      <div className="flex shrink-0 gap-2 border-b border-[var(--color-line)] px-3 py-2">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar…"
            className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white pr-2 pl-8 text-xs outline-none focus:border-[var(--color-gold)]"
          />
        </label>
        <select
          value={group}
          onChange={(e) => setGroup(e.target.value as GroupId | "all")}
          className="h-8 rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
          aria-label="Grupo"
        >
          <option value="all">Todos</option>
          {(Object.keys(GROUP_TITLE) as GroupId[]).map((id) => (
            <option key={id} value={id}>
              {GROUP_TITLE[id]}
            </option>
          ))}
        </select>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <p className="text-xs text-[var(--color-muted)]">Sin coincidencias.</p>
        ) : (
          filtered.map((row) => {
            const kind = detectInviteVarKind(row.key, row.value);
            const mediaMime = mediaMimeForVarKey(row.key);
            return (
              <div
                key={row.id}
                className="editor-var-card space-y-1.5 border border-[var(--color-line)] bg-white/80"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--color-ink)]">
                      {humanLabel(row)}
                    </p>
                    <p className="truncate font-mono text-[10px] text-[var(--color-muted)]">
                      {row.key}
                    </p>
                  </div>
                  <span className="editor-var-badge shrink-0 bg-[var(--color-champagne)] px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-[var(--color-muted)] uppercase">
                    {INVITE_VAR_KIND_LABEL[kind]}
                  </span>
                </div>

                <VarInput
                  row={row}
                  kind={kind}
                  mediaMime={mediaMime}
                  onChange={(v) => patch(row.id, v)}
                />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function VarInput({
  row,
  kind,
  mediaMime,
  onChange,
}: {
  row: InviteVariable;
  kind: ReturnType<typeof detectInviteVarKind>;
  mediaMime: ReturnType<typeof mediaMimeForVarKey>;
  onChange: (v: string) => void;
}) {
  if (kind === "color") {
    return (
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          className="editor-color-swatch h-8 w-9 shrink-0 cursor-pointer border border-[var(--color-line)] bg-transparent"
          value={toColorInputValue(row.value)}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          value={row.value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 min-w-0 flex-1 rounded-md border border-[var(--color-line)] bg-white px-2 font-mono text-xs outline-none focus:border-[var(--color-gold)]"
        />
      </div>
    );
  }

  if (kind === "boolean") {
    const checked = normalizeBoolean(row.value) === "true";
    return (
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked ? "true" : "false")}
          className="accent-[var(--color-gold)]"
        />
        <span>{checked ? "Activado" : "Desactivado"}</span>
      </label>
    );
  }

  if (kind === "font") {
    return (
      <div className="space-y-1">
        <select
          className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
          value={FONT_PRESETS.some((f) => f.value === row.value) ? row.value : ""}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
        >
          <option value="">Fuente personalizada…</option>
          {FONT_PRESETS.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <input
          value={row.value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 font-mono text-xs outline-none focus:border-[var(--color-gold)]"
        />
      </div>
    );
  }

  if (mediaMime) {
    return (
      <MediaPicker
        label=""
        compact
        mimePrefix={mediaMime}
        value={row.value}
        onChange={(url) => onChange(url)}
      />
    );
  }

  if (kind === "longtext" || row.key === "welcome" || row.key === "description" || row.key === "og:description" || row.key === "whatsapp.message") {
    return (
      <textarea
        value={row.value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "min-h-[3.75rem] w-full rounded-md border border-[var(--color-line)] bg-white px-2 py-1.5 text-xs outline-none focus:border-[var(--color-gold)]",
        )}
      />
    );
  }

  return (
    <input
      value={row.value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white px-2 text-xs outline-none focus:border-[var(--color-gold)]"
    />
  );
}
