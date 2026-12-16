import { GripVertical, Plus, Search } from "lucide-react";
import { useMemo, useState, type DragEvent } from "react";

import {
  COMPONENT_GROUP_LABEL,
  INVITE_COMPONENT_CATALOG,
  type InviteComponentDef,
} from "@/lib/de/invite-block-catalog";
import { DE_COMPONENT_DND } from "@/lib/de/invite-dnd";
import { cn } from "@/lib/utils";

const GROUP_ORDER: InviteComponentDef["group"][] = [
  "ornamento",
  "fecha",
  "contenido",
  "media",
  "accion",
];

type ComponentsDndPanelProps = {
  onAdd: (def: InviteComponentDef) => void;
  onDragStartComponent?: (def: InviteComponentDef) => void;
  onDragEndComponent?: () => void;
  onClose?: () => void;
  disabled?: boolean;
};

/** Full InviteDocument palette — click to add or drag straight onto visual canvas / Capas. */
export function ComponentsDndPanel({
  onAdd,
  onDragStartComponent,
  onDragEndComponent,
  onClose,
  disabled = false,
}: ComponentsDndPanelProps) {
  const [q, setQ] = useState("");
  const [activeGroup, setActiveGroup] = useState<InviteComponentDef["group"] | "all">("all");

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = INVITE_COMPONENT_CATALOG.filter((def) => {
      if (activeGroup !== "all" && def.group !== activeGroup) return false;
      if (!needle) return true;
      return (
        def.label.toLowerCase().includes(needle) ||
        def.hint.toLowerCase().includes(needle) ||
        def.type.toLowerCase().includes(needle) ||
        def.group.toLowerCase().includes(needle)
      );
    });
    return GROUP_ORDER.map((group) => ({
      group,
      items: filtered.filter((d) => d.group === group),
    })).filter((g) => g.items.length > 0);
  }, [q, activeGroup]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
        <div>
          <p className="text-sm font-semibold">Bloques</p>
          <p className="text-[11px] text-[var(--color-muted)]">
            Clic o arrastra directo al lienzo / Capas.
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

      <div className="shrink-0 space-y-2 border-b border-[var(--color-line)] p-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar bloque…"
            className="h-8 w-full rounded-md border border-[var(--color-line)] bg-white pr-2 pl-8 text-xs outline-none focus:border-[var(--color-gold)]"
          />
        </label>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveGroup("all")}
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-medium transition",
              activeGroup === "all"
                ? "bg-[var(--color-ink)] text-[var(--color-champagne)]"
                : "bg-white text-[var(--color-muted)] hover:bg-[var(--color-champagne)]",
            )}
          >
            Todos
          </button>
          {GROUP_ORDER.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setActiveGroup(g)}
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-medium transition",
                activeGroup === g
                  ? "bg-[var(--color-ink)] text-[var(--color-champagne)]"
                  : "bg-white text-[var(--color-muted)] hover:bg-[var(--color-champagne)]",
              )}
            >
              {COMPONENT_GROUP_LABEL[g]}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-2">
        {disabled ? (
          <p className="rounded-lg bg-[var(--color-coral)]/10 px-2.5 py-2 text-xs text-[var(--color-coral)]">
            HTML avanzado activo — modo visual estructurado pausado.
          </p>
        ) : null}

        {groups.map(({ group, items }) => (
          <div key={group} className="space-y-1.5">
            <p className="px-2 text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
              {COMPONENT_GROUP_LABEL[group]}
            </p>
            <div className="grid gap-1">
              {items.map((def) => (
                <ComponentRow
                  key={def.id}
                  def={def}
                  disabled={disabled}
                  onAdd={() => onAdd(def)}
                  onDragStartComponent={onDragStartComponent}
                  onDragEndComponent={onDragEndComponent}
                />
              ))}
            </div>
          </div>
        ))}
        {groups.length === 0 ? (
          <p className="px-2 text-xs text-[var(--color-muted)]">Sin coincidencias.</p>
        ) : null}
      </div>
    </div>
  );
}

function ComponentRow({
  def,
  disabled,
  onAdd,
  onDragStartComponent,
  onDragEndComponent,
}: {
  def: InviteComponentDef;
  disabled: boolean;
  onAdd: () => void;
  onDragStartComponent?: (def: InviteComponentDef) => void;
  onDragEndComponent?: () => void;
}) {
  function onDragStart(e: DragEvent) {
    if (disabled) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.effectAllowed = "copyMove";
    e.dataTransfer.setData(DE_COMPONENT_DND, def.id);
    e.dataTransfer.setData("text/plain", def.id);
    onDragStartComponent?.(def);
  }

  return (
    <div
      draggable={!disabled}
      onDragStart={onDragStart}
      onDragEnd={() => onDragEndComponent?.()}
      className={cn(
        "group flex w-full items-center gap-2 rounded-xl border border-transparent bg-white/75 px-1.5 py-1.5 text-left transition",
        disabled
          ? "pointer-events-none opacity-50"
          : "cursor-grab hover:border-[var(--color-gold)]/50 hover:bg-white hover:shadow-sm active:cursor-grabbing",
      )}
    >
      <GripVertical className="size-3.5 shrink-0 text-[var(--color-muted)]" aria-hidden />
      <ComponentThumb def={def} />
      <button
        type="button"
        disabled={disabled}
        onClick={onAdd}
        className="min-w-0 flex-1 text-left"
        title="Clic para agregar al diseño"
      >
        <span className="block truncate text-xs font-semibold text-[var(--color-ink)]">
          {def.label}
        </span>
        <span className="block truncate text-[10px] leading-snug text-[var(--color-muted)]">
          {def.hint}
        </span>
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onAdd}
        title="Agregar"
        aria-label={`Agregar ${def.label}`}
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-champagne)] text-[var(--color-ink)] opacity-70 transition group-hover:opacity-100 hover:bg-[var(--color-gold)]"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

/** Mini CSS preview so the palette shows what the block looks like. */
export function ComponentThumb({ def }: { def: InviteComponentDef }) {
  const variant =
    typeof def.defaults?.props?.variant === "string" ? def.defaults.props.variant : "";
  const kind = `${def.type}:${variant}`;

  return (
    <span
      className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-[var(--color-line)] bg-[var(--color-ivory)]"
      aria-hidden
    >
      {kind.startsWith("frame:") ? (
        <span
          className={cn(
            "absolute inset-1.5 border border-amber-700/70",
            variant === "oval" && "rounded-[50%]",
            variant === "baroque" && "rounded-sm",
            variant === "ticket" && "rounded border-dashed",
          )}
        >
          <span className="absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 bg-amber-800/50" />
        </span>
      ) : kind.startsWith("greca:") ? (
        <span className="absolute inset-x-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
          <span className="h-px flex-1 bg-amber-700/60" />
          <span className="size-1.5 rotate-45 bg-amber-700/70" />
          <span className="h-px flex-1 bg-amber-700/60" />
        </span>
      ) : kind.startsWith("date:") ? (
        <span className="absolute inset-0 flex items-center justify-center gap-0.5 text-[8px] tracking-tight text-[var(--color-ink)]">
          {variant === "pipes" ? (
            <>
              30<span className="opacity-50">|</span>11
            </>
          ) : variant === "stack" ? (
            <span className="flex flex-col items-center leading-none">
              <span className="text-[7px]">SÁB</span>
              <span className="text-[11px] font-semibold">23</span>
            </span>
          ) : (
            <span className="font-semibold">12</span>
          )}
        </span>
      ) : def.type === "calendar" ? (
        <span className="absolute inset-1 grid grid-cols-3 gap-px p-0.5">
          {Array.from({ length: 9 }).map((_, i) => (
            <span
              key={i}
              className={cn("rounded-[1px] bg-amber-700/25", i === 4 && "bg-amber-700/80")}
            />
          ))}
        </span>
      ) : def.type === "envelopeArt" ? (
        <span className="absolute inset-1.5 rounded-sm bg-rose-200/80">
          <span className="absolute inset-x-0 top-0 border-t-[9px] border-r-[12px] border-l-[12px] border-t-rose-300/90 border-r-transparent border-l-transparent" />
          <span className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-700/80" />
        </span>
      ) : def.type === "xvMark" ? (
        <span className="absolute inset-0 flex flex-col items-center justify-center text-[8px] leading-none">
          <span className="opacity-70">Mis</span>
          <span className="text-[11px] font-semibold tracking-widest">XV</span>
        </span>
      ) : def.type === "seal" ? (
        <span className="absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-200/80 bg-amber-700/80" />
      ) : def.type === "image" ? (
        <span
          className={cn(
            "absolute inset-1 bg-gradient-to-br from-stone-300/80 to-stone-500/50",
            variant === "arch" && "rounded-t-[999px] rounded-b-sm",
            variant === "card" && "rounded-full",
            variant === "fullBleed" && "inset-0 rounded-none",
          )}
        />
      ) : def.type === "player" ? (
        <span className="absolute inset-0 flex items-center justify-center p-1">
          {variant === "vinyl" ? (
            <span className="relative flex size-7 items-center justify-center rounded-full bg-[#1A3328] shadow-inner">
              <span className="absolute inset-1 rounded-full border border-[#E8C872]/40" />
              <span className="size-1.5 rounded-full bg-[#E8C872]" />
            </span>
          ) : (
            <span
              className={cn(
                "flex h-4 w-full max-w-[2rem] items-center justify-center gap-0.5 bg-[#1A3328] text-[7px] text-[#E8C872]",
                variant === "card" ? "rounded-md" : "rounded-full",
              )}
            >
              <span className="size-2 rounded-full border border-[#E8C872]/80" />
            </span>
          )}
        </span>
      ) : def.type === "countdown" ? (
        <span className="absolute inset-0 flex items-center justify-center gap-0.5 text-[7px] font-semibold">
          <span className="rounded bg-white/80 px-0.5">02</span>
          <span className="rounded bg-white/80 px-0.5">14</span>
        </span>
      ) : def.type === "gallery" ? (
        <span className="absolute inset-1.5">
          <span className="absolute inset-0 -rotate-6 rounded-sm border border-[var(--color-line)] bg-stone-300/60" />
          <span className="absolute inset-0 rotate-3 rounded-sm border border-[var(--color-line)] bg-stone-200/80" />
        </span>
      ) : def.type === "button" || def.type === "map" ? (
        <span className="absolute inset-x-1.5 top-1/2 h-3 -translate-y-1/2 rounded-full bg-amber-800/80" />
      ) : def.type === "heading" ? (
        <span className="absolute inset-x-1.5 top-1/2 h-1.5 -translate-y-1/2 rounded-sm bg-[var(--color-ink)]/45" />
      ) : def.type === "text" ? (
        <span className="absolute inset-x-1.5 top-[40%] space-y-0.5">
          <span className="block h-0.5 rounded-full bg-[var(--color-ink)]/30" />
          <span className="block h-0.5 w-3/4 rounded-full bg-[var(--color-ink)]/20" />
        </span>
      ) : def.type === "schedule" || def.type === "padrinos" ? (
        <span className="absolute inset-x-1.5 top-[30%] space-y-1">
          <span className="block h-0.5 rounded-full bg-[var(--color-ink)]/25" />
          <span className="block h-0.5 rounded-full bg-[var(--color-ink)]/25" />
          <span className="block h-0.5 w-2/3 rounded-full bg-[var(--color-ink)]/25" />
        </span>
      ) : def.type === "spacer" ? (
        <span className="absolute inset-x-2 top-1/2 border-t border-dashed border-[var(--color-ink)]/35" />
      ) : def.type === "html" ? (
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[9px] text-[var(--color-muted)]">
          {"</>"}
        </span>
      ) : def.type === "container" ? (
        <span className="absolute inset-2 rounded-sm border border-dashed border-[var(--color-ink)]/35" />
      ) : (
        <span className="absolute inset-2 rounded-sm bg-[var(--color-ink)]/15" />
      )}
    </span>
  );
}
