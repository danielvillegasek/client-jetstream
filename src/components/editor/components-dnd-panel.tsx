import { useInfiniteQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";

import { SharedResourceCard, SharedResourceGrid } from "@/components/editor/shared-resource-grid";
import { VirtualGrid } from "@/components/editor/virtual-grid";
import { api, type SharedResourceItem } from "@/lib/api";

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
  onAddShared?: (item: SharedResourceItem) => void;
  onDragStartComponent?: (def: InviteComponentDef) => void;
  onDragStartShared?: (item: SharedResourceItem) => void;
  onDragEndComponent?: () => void;
  onClose?: () => void;
  disabled?: boolean;
};

/** Canva-style Elementos: categorías → secciones → bloques arrastrables. */
export function ComponentsDndPanel({
  onAdd,
  onAddShared,
  onDragStartComponent,
  onDragStartShared,
  onDragEndComponent,
  onClose,
  disabled = false,
}: ComponentsDndPanelProps) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [tab, setTab] = useState<"todo" | "imagenes" | ElementCategoryId>("todo");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(q.trim()), 180);
    return () => window.clearTimeout(timer);
  }, [q]);

  const sharedQuery = useInfiniteQuery({
    queryKey: ["shared-resources", debouncedQ],
    queryFn: ({ pageParam }) => api.searchSharedResources(debouncedQ, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.page * last.per_page < last.total ? last.page + 1 : undefined,
    enabled: Boolean(onAddShared),
  });
  const sharedItems = (sharedQuery.data?.pages.flatMap((page) => page.rows) ?? []).filter(
    (item) => item.kind === "image",
  );
  const sharedTotal = sharedQuery.data?.pages[0]?.total ?? 0;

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

  const searching = q.trim().length > 0;
  const showImages = Boolean(onAddShared) && sharedTotal > 0 && (tab === "todo" || tab === "imagenes");
  const imageGrid = tab === "imagenes" || searching;

  const visibleCategories = useMemo(() => {
    const source = searching ? searchHits : INVITE_COMPONENT_CATALOG;
    return ELEMENT_CATEGORIES.filter((cat) => {
      if (tab !== "todo" && tab !== cat.id) return false;
      return source.some((def) => resolveElementCategory(def) === cat.id);
    });
  }, [searchHits, searching, tab]);

  const categorySections = useMemo(() => {
    if (tab === "todo" || tab === "imagenes") return [];
    const source = searching
      ? searchHits.filter((def) => resolveElementCategory(def) === tab)
      : elementsInCategory(tab);
    const map = new Map<string, InviteComponentDef[]>();
    for (const def of source) {
      const section = resolveElementSection(def);
      const list = map.get(section) ?? [];
      list.push(def);
      map.set(section, list);
    }
    return [...map.entries()].map(([title, items]) => ({ title, items }));
  }, [searchHits, searching, tab]);

  const previewItems = (categoryId: ElementCategoryId) => {
    const source = searching
      ? searchHits.filter((def) => resolveElementCategory(def) === categoryId)
      : elementsInCategory(categoryId);
    return searching ? source : source.slice(0, 8);
  };

  const nothingToShow =
    !showImages && visibleCategories.length === 0 && categorySections.length === 0;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-2 px-3 pt-3">
        <label className="relative block min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar elementos"
            className="h-9 w-full min-w-0 rounded-full border border-[var(--color-line)] bg-[var(--shell-field)] pr-3 pl-8 text-xs text-[var(--shell-ink)] outline-none placeholder:text-[var(--shell-muted)] focus:border-[var(--color-gold)]"
          />
        </label>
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

      <div className="shrink-0 overflow-x-auto px-3 pt-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-3">
          {(
            [
              ["todo", "Todo"],
              ...(onAddShared ? ([["imagenes", "Imágenes"]] as const) : []),
              ...ELEMENT_CATEGORIES.map((cat) => [cat.id, cat.label] as const),
            ] as const
          ).map(([id, label]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "shrink-0 border-b-2 pb-1.5 text-xs font-medium transition",
                  active
                    ? "border-[var(--color-ink)] text-[var(--color-ink)]"
                    : "border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div className="space-y-5 p-3 pb-8">
          {disabled ? (
            <p className="rounded-lg bg-[var(--color-coral)]/10 px-2.5 py-2 text-xs text-[var(--color-coral)]">
              HTML avanzado activo — modo visual estructurado pausado.
            </p>
          ) : null}

          {showImages && onAddShared ? (
            <section className="min-w-0 space-y-2">
              <SectionHead
                title={sharedTotal > 0 ? `Imágenes · ${sharedTotal}` : "Imágenes"}
                action={tab === "todo" && !searching && sharedTotal > 3 ? "Ver todo" : undefined}
                onAction={() => setTab("imagenes")}
              />
              {imageGrid ? (
                <VirtualGrid
                  items={sharedItems}
                  columns={3}
                  rowHeight={112}
                  scrollRef={scrollRef}
                  hasMore={Boolean(sharedQuery.hasNextPage) && !sharedQuery.isFetchingNextPage}
                  onLoadMore={() => {
                    void sharedQuery.fetchNextPage();
                  }}
                  getKey={(item) => item.pid}
                  renderItem={(item) => (
                    <SharedResourceCard
                      item={item}
                      disabled={disabled}
                      onPick={onAddShared}
                      onDragStartResource={onDragStartShared}
                      onDragEndResource={onDragEndComponent}
                    />
                  )}
                />
              ) : (
                <SharedResourceGrid
                  items={sharedItems.slice(0, 8)}
                  layout="row"
                  disabled={disabled}
                  onPick={onAddShared}
                  onDragStartResource={onDragStartShared}
                  onDragEndResource={onDragEndComponent}
                />
              )}
            </section>
          ) : null}

          {tab === "todo" || tab === "imagenes"
            ? tab === "todo"
              ? visibleCategories.map((cat) => {
                  const items = previewItems(cat.id);
                  const total = searching
                    ? items.length
                    : elementsInCategory(cat.id).length;
                  return (
                    <section key={cat.id} className="min-w-0 space-y-2">
                      <SectionHead
                        title={cat.label}
                        action={total > items.length || !searching ? "Ver todo" : undefined}
                        onAction={() => setTab(cat.id)}
                      />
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
                  );
                })
              : null
            : categorySections.map(({ title, items }) => (
                <section key={title} className="min-w-0 space-y-2">
                  <SectionHead title={title} />
                  <div className="grid grid-cols-3 gap-2">
                    {items.map((def) => (
                      <ElementCard
                        key={def.id}
                        def={def}
                        fill
                        disabled={disabled}
                        onAdd={() => onAdd(def)}
                        onDragStartComponent={onDragStartComponent}
                        onDragEndComponent={onDragEndComponent}
                      />
                    ))}
                  </div>
                </section>
              ))}

          {tab !== "todo" && tab !== "imagenes" && categorySections.length === 0 ? (
            <p className="text-xs text-[var(--color-muted)]">
              {searching ? "Sin coincidencias." : "Esta categoría aún no tiene piezas."}
            </p>
          ) : null}

          {tab === "imagenes" && !showImages ? (
            <p className="text-xs text-[var(--color-muted)]">Sin imágenes.</p>
          ) : null}

          {tab === "todo" && nothingToShow ? (
            <p className="text-xs text-[var(--color-muted)]">Sin coincidencias.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SectionHead({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 px-0.5">
      <h3 className="min-w-0 truncate text-xs font-semibold text-[var(--color-ink)]">{title}</h3>
      {action && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 text-[11px] font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)]"
        >
          {action}
        </button>
      ) : null}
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

function ElementCard({
  def,
  disabled,
  fill = false,
  onAdd,
  onDragStartComponent,
  onDragEndComponent,
}: {
  def: InviteComponentDef;
  disabled: boolean;
  fill?: boolean;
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
        "editor-element-card flex flex-col items-center gap-1.5 border border-[var(--color-line)] bg-[var(--shell-field)] text-center transition",
        fill ? "w-full min-w-0" : "w-[6.25rem] shrink-0",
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
  const size = large ? "editor-element-thumb size-14" : "editor-picker-item size-11";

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
            <span className="w-[85%] rounded-sm bg-[#1a1b1f] py-0.5 text-center text-[7px] text-white">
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
            "absolute inset-1.5 border border-dashed border-[var(--color-ink)]/30",
            large ? "editor-element-thumb-inset" : "rounded-sm",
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
