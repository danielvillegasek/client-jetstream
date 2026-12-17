import { ArrowLeft, GripVertical, Plus, Search } from "lucide-react";
import { useMemo, useState, type DragEvent, type ReactNode } from "react";

import {
  ELEMENT_CATEGORIES,
  INVITE_COMPONENT_CATALOG,
  elementsInCategory,
  resolveElementCategory,
  resolveElementSection,
  type ElementCategoryId,
  type InviteComponentDef,
} from "@/lib/de/invite-block-catalog";
import { DE_COMPONENT_DND } from "@/lib/de/invite-dnd";
import { cn } from "@/lib/utils";

type ComponentsDndPanelProps = {
  onAdd: (def: InviteComponentDef) => void;
  onDragStartComponent?: (def: InviteComponentDef) => void;
  onDragEndComponent?: () => void;
  onClose?: () => void;
  disabled?: boolean;
};

/** Canva-style Elementos: categorías → secciones → bloques arrastrables. */
export function ComponentsDndPanel({
  onAdd,
  onDragStartComponent,
  onDragEndComponent,
  onClose,
  disabled = false,
}: ComponentsDndPanelProps) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<ElementCategoryId | null>(null);

  const searchHits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return INVITE_COMPONENT_CATALOG.filter(
      (def) =>
        def.label.toLowerCase().includes(needle) ||
        def.hint.toLowerCase().includes(needle) ||
        def.type.toLowerCase().includes(needle) ||
        resolveElementCategory(def).includes(needle) ||
        resolveElementSection(def).toLowerCase().includes(needle),
    );
  }, [q]);

  const categoryMeta = category
    ? ELEMENT_CATEGORIES.find((c) => c.id === category) ?? null
    : null;

  const sections = useMemo(() => {
    if (!category) return [];
    const items = elementsInCategory(category);
    const map = new Map<string, InviteComponentDef[]>();
    for (const def of items) {
      const section = resolveElementSection(def);
      const list = map.get(section) ?? [];
      list.push(def);
      map.set(section, list);
    }
    return [...map.entries()].map(([title, items]) => ({ title, items }));
  }, [category]);

  const recommended = useMemo(
    () =>
      INVITE_COMPONENT_CATALOG.filter((d) =>
        ["frame-oval", "image", "countdown", "seal", "heading", "player-pill", "gallery"].includes(
          d.id,
        ),
      ),
    [],
  );

  const searching = q.trim().length > 0;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
        <div className="min-w-0 flex-1">
          {category && !searching ? (
            <button
              type="button"
              onClick={() => setCategory(null)}
              className="mb-0.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)]"
            >
              <ArrowLeft className="size-3.5 shrink-0" />
              Elementos
            </button>
          ) : null}
          <p className="truncate text-sm font-semibold">
            {searching ? "Resultados" : categoryMeta?.label || "Elementos"}
          </p>
          <p className="line-clamp-2 text-[11px] text-[var(--color-muted)]">
            {searching
              ? `${searchHits.length} coincidencia${searchHits.length === 1 ? "" : "s"}`
              : categoryMeta?.hint || "Explora por categoría · clic o arrastra al lienzo."}
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            className="shrink-0 text-xs text-[var(--color-muted)] hover:underline"
            onClick={onClose}
          >
            Cerrar
          </button>
        ) : null}
      </div>

      <div className="shrink-0 border-b border-[var(--color-line)] p-3">
        <label className="relative block min-w-0">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar elementos"
            className="h-9 w-full min-w-0 rounded-full border border-[var(--color-line)] bg-white pr-3 pl-8 text-xs outline-none focus:border-[var(--color-gold)]"
          />
        </label>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div className="space-y-5 p-3 pb-8">
          {disabled ? (
            <p className="rounded-lg bg-[var(--color-coral)]/10 px-2.5 py-2 text-xs text-[var(--color-coral)]">
              HTML avanzado activo — modo visual estructurado pausado.
            </p>
          ) : null}

          {searching ? (
            <ElementList
              items={searchHits}
              disabled={disabled}
              onAdd={onAdd}
              onDragStartComponent={onDragStartComponent}
              onDragEndComponent={onDragEndComponent}
              empty="Sin coincidencias."
            />
          ) : category ? (
            <div className="min-w-0 space-y-5">
              {sections.map(({ title, items }) => (
                <section key={title} className="min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <h3 className="min-w-0 truncate text-xs font-semibold text-[var(--color-ink)]">
                      {title}
                    </h3>
                    <span className="shrink-0 text-[10px] text-[var(--color-muted)]">
                      {items.length}
                    </span>
                  </div>
                  <HScrollRow>
                    {items.map((def) => (
                      <ElementCard
                        key={def.id}
                        def={def}
                        disabled={disabled}
                        onAdd={() => onAdd(def)}
                        onDragStartComponent={onDragStartComponent}
                        onDragEndComponent={onDragEndComponent}
                      />
                    ))}
                  </HScrollRow>
                </section>
              ))}
              {sections.length === 0 ? (
                <p className="text-xs text-[var(--color-muted)]">
                  Esta categoría aún no tiene piezas.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="min-w-0 space-y-5">
              <section className="min-w-0 space-y-2">
                <h3 className="px-0.5 text-xs font-semibold text-[var(--color-ink)]">
                  Recomendado para ti
                </h3>
                <HScrollRow>
                  {recommended.map((def) => (
                    <ElementCard
                      key={def.id}
                      def={def}
                      disabled={disabled}
                      onAdd={() => onAdd(def)}
                      onDragStartComponent={onDragStartComponent}
                      onDragEndComponent={onDragEndComponent}
                    />
                  ))}
                </HScrollRow>
              </section>

              <section className="min-w-0 space-y-2">
                <h3 className="px-0.5 text-xs font-semibold text-[var(--color-ink)]">
                  Explora las categorías
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {ELEMENT_CATEGORIES.map((cat) => {
                    const count = elementsInCategory(cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className="group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-[var(--color-line)] bg-white p-2 text-center transition hover:border-[var(--color-gold)]/50 hover:shadow-sm"
                      >
                        <span
                          className={cn(
                            "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-lg text-white shadow-sm",
                            cat.tint,
                          )}
                        >
                          <i className={cat.icon} aria-hidden />
                        </span>
                        <span className="line-clamp-2 w-full text-[10px] font-semibold leading-tight text-[var(--color-ink)]">
                          {cat.label}
                        </span>
                        <span className="text-[9px] text-[var(--color-muted)]">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <h3 className="min-w-0 truncate text-xs font-semibold text-[var(--color-ink)]">
                    Todos los elementos
                  </h3>
                  <span className="shrink-0 text-[10px] text-[var(--color-muted)]">
                    {INVITE_COMPONENT_CATALOG.length}
                  </span>
                </div>
                <ElementList
                  items={INVITE_COMPONENT_CATALOG}
                  disabled={disabled}
                  onAdd={onAdd}
                  onDragStartComponent={onDragStartComponent}
                  onDragEndComponent={onDragEndComponent}
                />
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Isolated horizontal carousel — won't widen the vertical panel scroll. */
function HScrollRow({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden">
      <div className="flex gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
        <span className="w-1 shrink-0" aria-hidden />
      </div>
    </div>
  );
}

function ElementList({
  items,
  disabled,
  onAdd,
  onDragStartComponent,
  onDragEndComponent,
  empty,
}: {
  items: InviteComponentDef[];
  disabled: boolean;
  onAdd: (def: InviteComponentDef) => void;
  onDragStartComponent?: (def: InviteComponentDef) => void;
  onDragEndComponent?: () => void;
  empty?: string;
}) {
  if (items.length === 0) {
    return <p className="px-1 text-xs text-[var(--color-muted)]">{empty ?? "Sin elementos."}</p>;
  }
  return (
    <div className="grid min-w-0 gap-1">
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
  );
}

function ElementCard({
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
    <button
      type="button"
      disabled={disabled}
      draggable={!disabled}
      onDragStart={onDragStart}
      onDragEnd={() => onDragEndComponent?.()}
      onClick={onAdd}
      title={def.hint}
      className={cn(
        "flex w-[6.25rem] shrink-0 flex-col items-center gap-1.5 rounded-xl border border-[var(--color-line)] bg-white p-2 text-center transition",
        disabled
          ? "opacity-50"
          : "cursor-grab hover:border-[var(--color-gold)] hover:shadow-sm active:cursor-grabbing",
      )}
    >
      <ComponentThumb def={def} large />
      <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-[var(--color-ink)]">
        {def.label}
      </span>
    </button>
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
        "group flex w-full min-w-0 max-w-full items-center gap-2 rounded-xl border border-transparent bg-white/75 px-1.5 py-1.5 text-left transition",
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
        className="min-w-0 flex-1 overflow-hidden text-left"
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
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-champagne)] text-[var(--color-ink)] opacity-70 transition group-hover:opacity-100 hover:bg-[var(--color-gold)] hover:text-white"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}

/** Canva-like sky/hills fill for frame/photo thumbs. */
function LandscapeFill({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "absolute inset-0 bg-[linear-gradient(180deg,#7ec8e8_0%,#a8d8ef_42%,#9fd4a3_42%,#6db37a_100%)]",
        className,
      )}
    >
      <span className="absolute top-[18%] left-[22%] size-2 rounded-full bg-white/90 shadow-[0_0_6px_rgba(255,255,255,.8)]" />
    </span>
  );
}

/** Mini CSS preview so the palette shows what the block looks like. */
export function ComponentThumb({ def, large = false }: { def: InviteComponentDef; large?: boolean }) {
  const variant =
    typeof def.defaults?.props?.variant === "string" ? def.defaults.props.variant : "";
  const size = large ? "size-14 rounded-xl" : "size-11 rounded-lg";

  return (
    <span
      className={cn(
        "relative shrink-0 overflow-hidden border border-[var(--color-line)] bg-white shadow-sm",
        size,
      )}
      aria-hidden
    >
      {def.type === "frame" ? (
        <span className="absolute inset-1">
          <span
            className={cn(
              "absolute inset-0 overflow-hidden border border-[var(--color-gold-deep)]/80",
              variant === "oval" && "rounded-[50%]",
              variant === "circle" && "rounded-full border-2",
              variant === "soft" && "rounded-xl",
              variant === "double" && "rounded-sm shadow-[inset_0_0_0_3px_white]",
              variant === "baroque" && "rounded-sm",
              variant === "crest" && "rounded-[50%_50%_42%_42%/40%_40%_60%_60%]",
              variant === "ribbon" && "rounded-sm bg-[var(--color-champagne)]",
              variant === "ticket" && "rounded border-dashed",
              !variant && "rounded-[40%]",
            )}
          >
            {variant === "ribbon" ? null : <LandscapeFill />}
          </span>
        </span>
      ) : def.type === "image" ? (
        <span className="absolute inset-1">
          <span
            className={cn(
              "absolute inset-0 overflow-hidden",
              variant === "arch" && "rounded-t-[999px] rounded-b-md border-2 border-[var(--color-gold)]/60",
              variant === "card" && "rounded-full border-2 border-[var(--color-gold)]/50",
              variant === "rounded" && "rounded-xl border border-[var(--color-gold)]/40",
              variant === "hex" && "[clip-path:polygon(25%_6%,75%_6%,100%_50%,75%_94%,25%_94%,0_50%)]",
              variant === "polaroid" && "inset-[2px_2px_8px] rounded-sm border border-white bg-white shadow-sm",
              variant === "film" && "inset-[3px_6px] bg-[#1a1a1a]",
              variant === "phone" && "inset-[4px_8px_8px] rounded-[10px] bg-[#111]",
              variant === "blob" && "rounded-[58%_42%_43%_57%/52%_38%_62%_48%]",
              variant === "fullBleed" && "inset-0",
              (!variant || variant === "photo") && "rounded-md border border-[var(--color-line)]",
            )}
          >
            <LandscapeFill
              className={cn(
                (variant === "polaroid" || variant === "film" || variant === "phone") &&
                  "inset-[2px] rounded-[2px]",
              )}
            />
          </span>
        </span>
      ) : def.type === "greca" ? (
        <span className="absolute inset-x-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
          {variant === "dots" ? (
            Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="size-1 rounded-full bg-[var(--color-gold)]/70" />
            ))
          ) : variant === "wave" ? (
            <span className="h-2 w-full rounded-full bg-[radial-gradient(circle_at_20%_50%,transparent_40%,var(--color-gold)_41%,transparent_42%)] opacity-70" />
          ) : variant === "double" ? (
            <span className="flex w-full flex-col gap-0.5">
              <span className="h-px w-full bg-[var(--color-gold)]/70" />
              <span className="h-px w-full bg-[var(--color-gold)]/70" />
            </span>
          ) : (
            <>
              <span className="h-px flex-1 bg-[var(--color-gold)]/60" />
              <span className="size-1.5 rotate-45 bg-[var(--color-gold)]/80" />
              <span className="h-px flex-1 bg-[var(--color-gold)]/60" />
            </>
          )}
        </span>
      ) : def.type === "date" ? (
        <span className="absolute inset-0 flex items-center justify-center gap-0.5 text-[8px] tracking-tight text-[var(--color-ink)]">
          {variant === "pipes" ? (
            <>
              30<span className="opacity-50">|</span>11
            </>
          ) : variant === "stack" || variant === "board" ? (
            <span className="flex flex-col items-center leading-none">
              <span className="text-[7px]">SÁB</span>
              <span className="text-[11px] font-semibold">23</span>
            </span>
          ) : variant === "bubble" ? (
            <span className="rounded bg-[var(--color-coral)] px-1 text-[7px] font-bold text-white">JUN</span>
          ) : variant === "strip" ? (
            <span className="w-[85%] rounded-sm bg-[var(--color-ink)] py-0.5 text-center text-[7px] text-white">
              12 JUN
            </span>
          ) : variant === "pill" ? (
            <span className="rounded-full border border-[var(--color-gold)] px-1.5 text-[7px]">12</span>
          ) : (
            <span className="font-semibold">12</span>
          )}
        </span>
      ) : def.type === "calendar" ? (
        <span className="absolute inset-1.5 flex flex-col gap-0.5 rounded-md bg-[var(--color-champagne)]/80 p-1">
          <span className="h-1 w-1/2 self-center rounded-full bg-[var(--color-gold)]/50" />
          <span className="grid flex-1 grid-cols-3 gap-px">
            {Array.from({ length: 9 }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "rounded-[1px] bg-[var(--color-gold)]/20",
                  i === 4 && "bg-[var(--color-gold)] shadow-sm",
                )}
              />
            ))}
          </span>
        </span>
      ) : def.type === "envelopeArt" ? (
        <span className="absolute inset-1.5 rounded-sm bg-[var(--color-blush)] shadow-sm">
          <span className="absolute inset-x-0 top-0 border-t-[10px] border-r-[14px] border-l-[14px] border-t-[var(--color-gold)]/45 border-r-transparent border-l-transparent" />
          <span className="absolute top-1/2 left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_30%_30%,#c97a8a,#8f4558)] shadow" />
        </span>
      ) : def.type === "xvMark" ? (
        <span className="absolute inset-0 flex flex-col items-center justify-center text-[8px] leading-none">
          <span className="opacity-70">Mis</span>
          <span className="text-[11px] font-semibold tracking-widest">XV</span>
        </span>
      ) : def.type === "ageMark" ? (
        <span className="absolute inset-0 flex items-center justify-center text-[14px] font-semibold text-[var(--color-gold-deep)]">
          15
        </span>
      ) : def.type === "seal" ? (
        <span className="absolute top-1/2 left-1/2 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--color-gold)] shadow-md" />
      ) : def.type === "player" ? (
        <span className="absolute inset-0 flex items-center justify-center p-1.5">
          {variant === "vinyl" ? (
            <span className="relative flex size-8 items-center justify-center rounded-full bg-[var(--color-ink)] shadow-inner">
              <span className="absolute inset-1.5 rounded-full border border-[var(--color-gold)]/40" />
              <span className="size-1.5 rounded-full bg-[var(--color-gold)]" />
            </span>
          ) : (
            <span
              className={cn(
                "flex h-5 w-full max-w-[2.4rem] items-center justify-center bg-[var(--color-ink)] shadow-sm",
                variant === "card" ? "rounded-md" : "rounded-full",
              )}
            >
              <span className="size-2.5 rounded-full border border-[var(--color-gold)]/80" />
            </span>
          )}
        </span>
      ) : def.type === "countdown" ? (
        <span className="absolute inset-0 flex items-center justify-center gap-1 bg-[var(--color-champagne)]/50 text-[7px] font-semibold">
          <span className="rounded-md bg-white px-1 py-0.5 shadow-sm">02</span>
          <span className="rounded-md bg-white px-1 py-0.5 shadow-sm">14</span>
        </span>
      ) : def.type === "gallery" ? (
        <span className="absolute inset-1.5">
          <span className="absolute inset-0 -rotate-6 overflow-hidden rounded-sm border border-white shadow">
            <LandscapeFill />
          </span>
          <span className="absolute inset-0 rotate-3 overflow-hidden rounded-sm border border-white shadow">
            <LandscapeFill />
          </span>
        </span>
      ) : def.type === "button" || def.type === "map" ? (
        <span className="absolute inset-x-1.5 top-1/2 h-3.5 -translate-y-1/2 rounded-full bg-[var(--color-gold)] shadow-sm" />
      ) : def.type === "heading" ? (
        <span className="absolute inset-x-2 top-1/2 h-2 -translate-y-1/2 rounded-sm bg-[var(--color-ink)]/40" />
      ) : def.type === "text" ? (
        <span className="absolute inset-x-2 top-[38%] space-y-1">
          <span className="block h-0.5 rounded-full bg-[var(--color-ink)]/30" />
          <span className="block h-0.5 w-3/4 rounded-full bg-[var(--color-ink)]/20" />
          <span className="block h-0.5 w-1/2 rounded-full bg-[var(--color-ink)]/15" />
        </span>
      ) : def.type === "schedule" || def.type === "padrinos" || def.type === "dress" || def.type === "gift" ? (
        <span className="absolute inset-x-2 top-[28%] space-y-1">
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
        <span
          className={cn(
            "absolute inset-1.5 rounded-md border border-dashed border-[var(--color-ink)]/30",
            variant === "comic-yellow" && "border-0 bg-[#ffd24a]",
            variant === "comic-red" && "border-0 bg-[#c41e3a]",
            variant === "comic-blue" && "border-0 bg-[#1d6bff]",
          )}
        />
      ) : def.type === "mascot" || def.type === "portalOpen" ? (
        <span className="absolute inset-1.5 overflow-hidden rounded-full border-2 border-[var(--color-gold)]/60">
          <LandscapeFill />
        </span>
      ) : (
        <span className="absolute inset-2 rounded-sm bg-[var(--color-ink)]/10" />
      )}
    </span>
  );
}
