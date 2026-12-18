import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  ImageIcon,
  Layers,
  MailOpen,
  MousePointer2,
  Plus,
  Settings2,
  Trash2,
  Type,
} from "lucide-react";
import { useEffect, useState, type DragEvent } from "react";

import {
  INVITE_COMPONENT_CATALOG,
  type InviteComponentDef,
} from "@/lib/de/invite-block-catalog";
import {
  countBlocksDeep,
  type BlockDropTarget,
} from "@/lib/de/invite-block-tree";
import {
  DE_BLOCK_DND,
  DE_COMPONENT_DND,
  dropEffectFor,
  isComponentDrag,
  isSharedDrag,
  readSharedDrag,
  type SharedResourceDrag,
} from "@/lib/de/invite-dnd";
import type { InviteBlock, InviteDocument, InviteScreen } from "@/lib/de/invite-document";
import { cn } from "@/lib/utils";

export type StudioScene = "cover" | "invite" | "share";

const BLOCK_LABEL: Record<string, string> = {
  heading: "Título",
  text: "Texto",
  image: "Imagen",
  button: "Botón / RSVP",
  countdown: "Contador",
  gallery: "Galería",
  schedule: "Agenda",
  padrinos: "Padrinos",
  map: "Mapa",
  dress: "Dress code",
  gift: "Regalos",
  player: "Música",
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
  lodging: "Hospedaje",
  giftTable: "Mesa universal",
  cashFund: "Fondo",
  guestPass: "Pase de invitado",
  dressSplit: "Vestimenta",
  privateGate: "Entrada privada",
};

type LayerCtx = {
  x: number;
  y: number;
  block: InviteBlock;
  parentId: string | null;
  index: number;
  siblingCount: number;
};

type LayersDndPanelProps = {
  document: InviteDocument | null;
  scene: StudioScene;
  onScene: (s: StudioScene) => void;
  selectedBlockId: string | null;
  onSelect: (id: string | null) => void;
  onReorderBlock: (screenId: string, blockId: string, dir: -1 | 1) => void;
  onMoveBlock: (screenId: string, blockId: string, target: BlockDropTarget) => void;
  onMoveBlockToScreen: (blockId: string, targetRole: "cover" | "content") => void;
  onInsertComponent: (def: InviteComponentDef, target: BlockDropTarget) => void;
  onInsertShared?: (item: SharedResourceDrag, target: BlockDropTarget) => void;
  onDuplicateBlock: (blockId: string) => void;
  onToggleVisible: (blockId: string) => void;
  onRemoveBlock: (blockId: string) => void;
  onQuickAddAt?: (target: BlockDropTarget) => void;
  onConfigureScreen: (role: "cover" | "content") => void;
  onClose?: () => void;
  studio?: boolean;
  onBackHome?: () => void;
};

/** Full InviteDocument layers tree with DnD nesting, quick item actions, & right-click menu. */
export function LayersDndPanel({
  document: doc,
  scene,
  onScene,
  selectedBlockId,
  onSelect,
  onReorderBlock,
  onMoveBlock,
  onMoveBlockToScreen,
  onInsertComponent,
  onInsertShared,
  onDuplicateBlock,
  onToggleVisible,
  onRemoveBlock,
  onQuickAddAt,
  onConfigureScreen,
  onClose,
  studio = false,
  onBackHome,
}: LayersDndPanelProps) {
  const [query, setQuery] = useState("");
  const cover = doc?.screens.find((s) => s.role === "cover");
  const content = doc?.screens.find((s) => s.role === "content");
  const activeScreen: InviteScreen | undefined =
    scene === "cover" ? cover : scene === "invite" ? content : undefined;

  const [dragId, setDragId] = useState<string | null>(null);
  const [overTarget, setOverTarget] = useState<BlockDropTarget | null>(null);
  const [ctx, setCtx] = useState<LayerCtx | null>(null);

  const canMutate = Boolean(doc && !doc.dirtyHtml);

  useEffect(() => {
    if (!ctx) return;
    const close = () => setCtx(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCtx(null);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [ctx]);

  function clearDrag() {
    setDragId(null);
    setOverTarget(null);
  }

  function sameTarget(a: BlockDropTarget | null, b: BlockDropTarget) {
    return a != null && a.parentId === b.parentId && a.index === b.index;
  }

  function handleBlockDrop(target: BlockDropTarget) {
    if (!activeScreen || !dragId) {
      clearDrag();
      return;
    }
    onMoveBlock(activeScreen.id, dragId, target);
    clearDrag();
  }

  function acceptComponentDrop(e: DragEvent, target: BlockDropTarget) {
    const shared = readSharedDrag(e.dataTransfer);
    if (shared && onInsertShared) {
      e.preventDefault();
      onInsertShared(shared, target);
      clearDrag();
      return true;
    }
    const raw =
      e.dataTransfer.getData(DE_COMPONENT_DND) ||
      (isComponentDrag(Array.from(e.dataTransfer.types))
        ? e.dataTransfer.getData("text/plain")
        : "");
    if (!raw || raw.startsWith("shared:")) return false;
    const def =
      INVITE_COMPONENT_CATALOG.find((d) => d.id === raw) ||
      INVITE_COMPONENT_CATALOG.find((d) => d.label === raw);
    if (!def) return false;
    e.preventDefault();
    onInsertComponent(def, target);
    clearDrag();
    return true;
  }

  function allowDragOver(e: DragEvent) {
    if (!canMutate) return;
    e.preventDefault();
    const types = Array.from(e.dataTransfer.types);
    e.dataTransfer.dropEffect = isSharedDrag(types) ? "copy" : dropEffectFor(types);
  }

  function renderList(blocks: InviteBlock[], parentId: string | null, depth: number) {
    return (
      <>
        <DropGap
          active={sameTarget(overTarget, { parentId, index: 0 })}
          enabled={canMutate}
          compact={studio}
          depth={depth}
          onDragOver={(e) => {
            allowDragOver(e);
            setOverTarget({ parentId, index: 0 });
          }}
          onDrop={(e) => {
            const t = { parentId, index: 0 };
            if (acceptComponentDrop(e, t)) return;
            if (dragId) handleBlockDrop(t);
          }}
        />
        {blocks.map((block, index) => {
          const kids = block.type === "container" ? (block.children ?? []) : null;
          const needle = query.trim().toLowerCase();
          if (needle && !layerMatches(block, needle)) return null;
          return (
            <div key={block.id}>
              <BlockRow
                block={block}
                studio={studio}
                depth={depth}
                selected={selectedBlockId === block.id}
                dragging={dragId === block.id}
                canMutate={canMutate}
                canUp={index > 0}
                canDown={index < blocks.length - 1}
                dropIntoActive={
                  block.type === "container" &&
                  sameTarget(overTarget, {
                    parentId: block.id,
                    index: kids?.length ?? 0,
                  })
                }
                onSelect={() => onSelect(block.id)}
                onUp={() => activeScreen && onReorderBlock(activeScreen.id, block.id, -1)}
                onDown={() => activeScreen && onReorderBlock(activeScreen.id, block.id, 1)}
                onDuplicate={() => onDuplicateBlock(block.id)}
                onToggleVisible={() => onToggleVisible(block.id)}
                onRemove={() => onRemoveBlock(block.id)}
                onContextMenu={(e) => {
                  if (!canMutate) return;
                  e.preventDefault();
                  e.stopPropagation();
                  setCtx({
                    x: Math.min(e.clientX, window.innerWidth - 200),
                    y: Math.min(e.clientY, window.innerHeight - 280),
                    block,
                    parentId,
                    index,
                    siblingCount: blocks.length,
                  });
                }}
                onDragStart={() => setDragId(block.id)}
                onDragEnd={clearDrag}
                onDragOverGap={(e) => {
                  allowDragOver(e);
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const after = e.clientY >= rect.top + rect.height / 2;
                  setOverTarget({ parentId, index: after ? index + 1 : index });
                }}
                onDropGap={(e) => {
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const after = e.clientY >= rect.top + rect.height / 2;
                  const t = { parentId, index: after ? index + 1 : index };
                  if (acceptComponentDrop(e, t)) return;
                  if (dragId) handleBlockDrop(t);
                }}
                onDragOverInto={
                  block.type === "container"
                    ? (e) => {
                        allowDragOver(e);
                        e.stopPropagation();
                        setOverTarget({ parentId: block.id, index: kids?.length ?? 0 });
                      }
                    : undefined
                }
                onDropInto={
                  block.type === "container"
                    ? (e) => {
                        e.stopPropagation();
                        const t = { parentId: block.id, index: kids?.length ?? 0 };
                        if (acceptComponentDrop(e, t)) return;
                        if (dragId) handleBlockDrop(t);
                      }
                    : undefined
                }
              />
              {kids ? (
                <div className="ml-3 border-l border-[var(--color-line)] pl-1">
                  {kids.length === 0 ? (
                    <DropGap
                      active={sameTarget(overTarget, { parentId: block.id, index: 0 })}
                      enabled={canMutate}
                      tall
                      depth={depth + 1}
                      label="Suelta bloques dentro"
                      onDragOver={(e) => {
                        allowDragOver(e);
                        e.stopPropagation();
                        setOverTarget({ parentId: block.id, index: 0 });
                      }}
                      onDrop={(e) => {
                        e.stopPropagation();
                        const t = { parentId: block.id, index: 0 };
                        if (acceptComponentDrop(e, t)) return;
                        if (dragId) handleBlockDrop(t);
                      }}
                    />
                  ) : (
                    renderList(kids, block.id, depth + 1)
                  )}
                </div>
              ) : null}
              <DropGap
                active={sameTarget(overTarget, { parentId, index: index + 1 })}
                enabled={canMutate}
                compact={studio}
                depth={depth}
                onDragOver={(e) => {
                  allowDragOver(e);
                  setOverTarget({ parentId, index: index + 1 });
                }}
                onDrop={(e) => {
                  const t = { parentId, index: index + 1 };
                  if (acceptComponentDrop(e, t)) return;
                  if (dragId) handleBlockDrop(t);
                }}
              />
            </div>
          );
        })}
      </>
    );
  }

  return (
    <div className={cn("relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden", studio && "gap-4")}>
      {studio ? null : (
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--color-line)] px-3 py-2.5">
        <div>
          <p className="text-sm font-semibold">Capas</p>
          <p className="text-[11px] text-[var(--color-muted)]">
            Clic derecho para opciones · arrastra para ordenar.
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-[15px] font-semibold text-[var(--color-ink)] hover:bg-[var(--hig-fill)]"
            onClick={onClose}
          >
            Cerrar
          </button>
        ) : null}
      </div>
      )}

      <div className={cn("shrink-0", studio ? "flex flex-col gap-1.5 p-0" : "space-y-1.5 border-b border-[var(--color-line)] p-2.5")}>
        <p className="px-1 text-[12px] leading-[14px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
          Pantallas
        </p>
        <ScreenRow
          label={cover?.settings?.label?.trim() || "Portada"}
          hint="Sello / abrir invitación"
          active={scene === "cover"}
          count={cover ? countBlocksDeep(cover.blocks) : 0}
          onClick={() => onScene("cover")}
          onConfigure={() => onConfigureScreen("cover")}
          compact={studio}
        />
        <ScreenRow
          label={content?.settings?.label?.trim() || "Contenido"}
          hint="Agenda, fotos, mapa, RSVP"
          active={scene === "invite"}
          count={content ? countBlocksDeep(content.blocks) : 0}
          onClick={() => onScene("invite")}
          onConfigure={() => onConfigureScreen("content")}
          compact={studio}
          icon="ri-article-line"
        />
        <ScreenRow
          label="Diseño Compartir"
          hint="Vista previa de WhatsApp"
          active={scene === "share"}
          count={null}
          onClick={() => onScene("share")}
          compact={studio}
          icon="ri-share-forward-line"
        />
      </div>

      <div
        className={cn(
          "min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain",
          studio ? "p-0" : "space-y-0.5 p-2",
        )}
        onDragOver={allowDragOver}
        onDragLeave={() => setOverTarget(null)}
        onDrop={(e) => {
          if (!canMutate) return;
          e.preventDefault();
          const t = overTarget ?? {
            parentId: null,
            index: activeScreen?.blocks.length ?? 0,
          };
          if (acceptComponentDrop(e, t)) return;
          if (dragId) handleBlockDrop(t);
        }}
      >
        <div className="mb-1 flex items-center justify-between px-1">
          <p className="text-[12px] leading-[14px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
            {studio
              ? `Bloques · ${scene === "cover" ? "Portada" : scene === "share" ? "Compartir" : "Contenido"}`
              : "Bloques"}
          </p>
          {studio && activeScreen ? (
            <span className="font-mono text-[12px] text-[var(--color-muted)] tabular-nums">
              {countBlocksDeep(activeScreen.blocks)}
            </span>
          ) : null}
          {!studio && canMutate && activeScreen && onQuickAddAt ? (
            <button
              type="button"
              onClick={() =>
                onQuickAddAt({ parentId: null, index: activeScreen.blocks.length })
              }
              className={cn(
                "inline-flex items-center gap-1 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] font-semibold text-[var(--color-ink)] hover:bg-[var(--hig-fill)]",
                studio ? "min-h-7 px-2 text-[12px]" : "min-h-11 px-3 text-[15px]",
              )}
            >
              <Plus className="size-3" />
              Agregar
            </button>
          ) : null}
        </div>

        {!doc ? (
          <p className="px-2 text-xs text-[var(--color-muted)]">Sin documento.</p>
        ) : scene === "share" ? (
          <p className="px-2 text-xs text-[var(--color-muted)]">
            Vista de tarjeta WhatsApp y navegador. Edita título, descripción y miniatura en{" "}
            <strong>Variables</strong>.
          </p>
        ) : !activeScreen ? (
          <p className="px-2 text-xs text-[var(--color-muted)]">Sin pantalla.</p>
        ) : (
          <>
            {renderList(activeScreen.blocks, null, 0)}
            {query.trim() && !activeScreen.blocks.some((block) => layerMatches(block, query.trim().toLowerCase())) ? (
              <p className="p-2 text-xs text-[var(--color-muted)]">No hay capas que coincidan.</p>
            ) : activeScreen.blocks.length === 0 ? (
              <DropGap
                active={sameTarget(overTarget, { parentId: null, index: 0 })}
                enabled={canMutate}
                tall
                depth={0}
                label="Arrastra o agrega un bloque"
                onDragOver={(e) => {
                  allowDragOver(e);
                  setOverTarget({ parentId: null, index: 0 });
                }}
                onDrop={(e) => {
                  acceptComponentDrop(e, { parentId: null, index: 0 });
                }}
              />
            ) : null}
          </>
        )}
      </div>

      {studio ? (
        <div className="flex shrink-0 flex-col gap-2 border-t border-[var(--color-line)] pt-2">
          <label className="relative block">
            <i className="ri-search-line pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--color-muted)]" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar capa o bloque..."
              aria-label="Buscar capa o bloque"
              className="editor-edge-control h-8 w-full border border-[var(--color-line)] bg-[var(--shell-field)] pr-3 pl-8 text-[12px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]"
            />
          </label>
          {onBackHome ? (
            <button
              type="button"
              onClick={onBackHome}
              className="editor-edge-control flex h-8 items-center justify-between bg-[var(--shell-field)]/60 px-2.5 text-[12px] font-medium text-[var(--color-muted)] hover:bg-[var(--hig-fill)] hover:text-[var(--color-ink)]"
            >
              <span className="inline-flex items-center gap-2">
                <i className="ri-home-4-line" aria-hidden />
                Volver a Inicio
              </span>
              <i className="ri-arrow-right-line" aria-hidden />
            </button>
          ) : null}
        </div>
      ) : null}

      {ctx ? (
        <div
          role="menu"
          className="editor-menu fixed z-50 min-w-[12.5rem] border border-[var(--color-line)] bg-white text-xs shadow-xl"
          style={{ left: ctx.x, top: ctx.y, maxHeight: `calc(100dvh - ${ctx.y + 12}px)` }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <p className="truncate px-2 py-1 text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
            {BLOCK_LABEL[ctx.block.type] ?? ctx.block.type}
          </p>
          <CtxItem
            icon="ri-edit-line"
            label="Editar propiedades"
            onClick={() => {
              onSelect(ctx.block.id);
              setCtx(null);
            }}
          />
          {onQuickAddAt ? (
            <>
              <CtxItem
                icon="ri-insert-row-top"
                label="Agregar bloque arriba"
                onClick={() => {
                  onQuickAddAt({ parentId: ctx.parentId, index: ctx.index });
                  setCtx(null);
                }}
              />
              <CtxItem
                icon="ri-insert-row-bottom"
                label="Agregar bloque abajo"
                onClick={() => {
                  onQuickAddAt({ parentId: ctx.parentId, index: ctx.index + 1 });
                  setCtx(null);
                }}
              />
              {ctx.block.type === "container" ? (
                <CtxItem
                  icon="ri-add-box-line"
                  label="Agregar dentro del contenedor"
                  onClick={() => {
                    onQuickAddAt({
                      parentId: ctx.block.id,
                      index: ctx.block.children?.length ?? 0,
                    });
                    setCtx(null);
                  }}
                />
              ) : null}
            </>
          ) : null}
          <div className="my-1 h-px bg-[var(--color-line)]" />
          <CtxItem
            icon="ri-file-copy-line"
            label="Duplicar"
            shortcut="Ctrl+D"
            onClick={() => {
              onDuplicateBlock(ctx.block.id);
              setCtx(null);
            }}
          />
          <CtxItem
            icon="ri-arrow-up-line"
            label="Subir"
            disabled={ctx.index === 0}
            onClick={() => {
              if (activeScreen) onReorderBlock(activeScreen.id, ctx.block.id, -1);
              setCtx(null);
            }}
          />
          <CtxItem
            icon="ri-arrow-down-line"
            label="Bajar"
            disabled={ctx.index >= ctx.siblingCount - 1}
            onClick={() => {
              if (activeScreen) onReorderBlock(activeScreen.id, ctx.block.id, 1);
              setCtx(null);
            }}
          />
          {ctx.parentId && activeScreen ? (
            <CtxItem
              icon="ri-logout-box-r-line"
              label="Sacar del contenedor"
              onClick={() => {
                onMoveBlock(activeScreen.id, ctx.block.id, {
                  parentId: null,
                  index: activeScreen.blocks.length,
                });
                setCtx(null);
              }}
            />
          ) : null}
          {scene !== "share" ? (
            <CtxItem
              icon="ri-arrow-left-right-line"
              label={scene === "cover" ? "Mover a Contenido" : "Mover a Portada"}
              onClick={() => {
                onMoveBlockToScreen(ctx.block.id, scene === "cover" ? "content" : "cover");
                setCtx(null);
              }}
            />
          ) : null}
          <CtxItem
            icon={ctx.block.visible === false ? "ri-eye-line" : "ri-eye-off-line"}
            label={ctx.block.visible === false ? "Mostrar bloque" : "Ocultar bloque"}
            onClick={() => {
              onToggleVisible(ctx.block.id);
              setCtx(null);
            }}
          />
          <div className="my-1 h-px bg-[var(--color-line)]" />
          <CtxItem
            icon="ri-delete-bin-line"
            label="Eliminar"
            danger
            onClick={() => {
              onRemoveBlock(ctx.block.id);
              setCtx(null);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function CtxItem({
  icon,
  label,
  shortcut,
  disabled,
  danger,
  onClick,
}: {
  icon: string;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 px-2 py-1.5 text-left transition disabled:opacity-40",
        danger
          ? "text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10"
          : "text-[var(--color-ink)] hover:bg-[var(--color-champagne)]",
      )}
    >
      <i className={cn(icon, "text-sm")} />
      <span className="flex-1 truncate">{label}</span>
      {shortcut ? <span className="text-[10px] text-[var(--color-muted)]">{shortcut}</span> : null}
    </button>
  );
}

function layerMatches(block: InviteBlock, needle: string): boolean {
  const label = (BLOCK_LABEL[block.type] ?? block.type).toLowerCase();
  if (label.includes(needle)) return true;
  return (block.children ?? []).some((child) => layerMatches(child, needle));
}

function ScreenRow({
  label,
  hint,
  active,
  count,
  onClick,
  onConfigure,
  compact = false,
  icon,
}: {
  label: string;
  hint?: string;
  active: boolean;
  count: number | null;
  onClick: () => void;
  onConfigure?: () => void;
  compact?: boolean;
  icon?: string;
}) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "true" : undefined}
        className={cn(
          "editor-screen-card flex w-full items-center justify-between gap-2 border text-left",
          active
            ? "border-[var(--color-gold)] bg-[var(--shell-field)] shadow-sm"
            : "border-[var(--color-line)] bg-[var(--shell-field)]/60 hover:bg-[var(--shell-field)]",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              "editor-screen-thumb flex size-8 shrink-0 items-center justify-center border",
              !icon
                ? "border-[#c98c5b] bg-[#fdf8ee]"
                : "border-[var(--color-line)] bg-[var(--hig-fill)] text-[var(--color-muted)]",
            )}
            aria-hidden
          >
            {icon ? <i className={cn(icon, "text-[14px]")} /> : null}
          </span>
          <span className="min-w-0">
            <span className={cn("block truncate text-[13px] leading-[18px] text-[var(--color-ink)]", active ? "font-semibold" : "font-medium")}>{label}</span>
            {hint ? <span className="block truncate text-[12px] leading-4 text-[var(--color-muted)]">{hint}</span> : null}
          </span>
        </span>
        {count != null ? (
          <span
            className={cn(
              "shrink-0 rounded-full bg-[var(--hig-fill)] px-2 py-0.5 font-mono text-[12px] leading-4 tabular-nums",
              active ? "text-[var(--color-gold)]" : "text-[var(--color-muted)]",
            )}
          >
            {count}
          </span>
        ) : null}
      </button>
    );
  }
  return (
    <div
      className={cn(
        "flex items-center border transition",
        compact ? "gap-2 rounded-lg px-2.5 py-2" : "gap-1 rounded-xl px-2 py-1.5",
        active
          ? compact
            ? "border-[var(--color-gold)] bg-[var(--hig-fill)] shadow-sm"
            : "border-[var(--color-ink)] bg-[var(--color-paper)] shadow-sm"
          : compact
            ? "border-[var(--color-line)] bg-[var(--hig-fill)]/60 hover:bg-[var(--hig-fill)]"
            : "border-[var(--color-line)] bg-[var(--hig-fill)] hover:bg-[var(--color-paper)]",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-center text-left",
          compact ? "gap-2.5" : "min-h-11 gap-2",
        )}
      >
        {compact ? (
          <span
            className={cn(
              "editor-screen-thumb flex size-8 shrink-0 items-center justify-center border",
              active
                ? "border-[#c98c5b] bg-[#fdf8ee]"
                : "border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-muted)]",
            )}
            aria-hidden
          >
            {active || !icon ? null : <i className={cn(icon, "text-[13px]")} />}
          </span>
        ) : active ? (
          <Check className="size-4 shrink-0 text-[var(--color-ink)]" aria-hidden />
        ) : (
          <span className="size-4 shrink-0" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className={cn("truncate text-[var(--color-ink)]", compact ? "text-[12px] leading-4 font-medium" : "text-[15px] font-semibold")}>{label}</span>
          {count != null ? (
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 font-mono text-[12px] leading-4 tabular-nums",
                active ? "bg-[var(--color-paper)] text-[var(--color-gold)]" : "bg-[var(--color-paper)] text-[var(--color-muted)]",
              )}
            >
              {count}
            </span>
          ) : null}
        </span>
        {hint ? (
          <span className={cn("block truncate text-[var(--color-muted)]", compact ? "text-[12px] leading-4" : "text-[13px]")}>{hint}</span>
        ) : null}
        </span>
      </button>
      {onConfigure && !compact ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onConfigure();
          }}
          title={`Configurar ${label}`}
          aria-label={`Configurar ${label}`}
          className={cn(
            "flex shrink-0 items-center justify-center rounded-lg text-[var(--color-muted)] hover:bg-[var(--hig-fill)] hover:text-[var(--color-ink)]",
            compact ? "size-6" : "size-11",
          )}
        >
          <Settings2 className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

function DropGap({
  active,
  enabled,
  tall,
  label,
  compact = false,
  depth = 0,
  onDragOver,
  onDrop,
}: {
  active: boolean;
  enabled: boolean;
  tall?: boolean;
  label?: string;
  compact?: boolean;
  depth?: number;
  onDragOver: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
}) {
  if (!enabled) return <div className="h-1" style={{ marginLeft: depth * 8 }} />;
  return (
    <div
      onDragOver={onDragOver}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(e);
      }}
      style={{ marginLeft: depth * 8 }}
      className={cn(
        "mx-1 rounded-md transition-all",
        tall
          ? "flex min-h-12 items-center justify-center border border-dashed px-2 py-2 text-center text-[11px]"
          : compact
            ? "h-1"
            : "h-2",
        active
          ? "h-4 border-2 border-dashed border-[var(--color-gold)] bg-[var(--color-gold)]/20"
          : tall
            ? "border-[var(--color-line)] text-[var(--color-muted)]"
            : "bg-transparent",
      )}
    >
      {tall ? label : null}
    </div>
  );
}

const layerIcons: Record<string, typeof Layers> = {
  heading: Type, text: Type, image: ImageIcon, stoneArch: ImageIcon, heroMotif: ImageIcon,
  date: CalendarDays, calendar: CalendarDays, dateBadge: CalendarDays, schedule: CalendarDays,
  seal: MailOpen, button: MousePointer2, envelopeArt: MailOpen, waxEnvelope: MailOpen,
};

function BlockRow({
  block,
  studio = false,
  depth,
  selected,
  dragging,
  canMutate,
  canUp,
  canDown,
  dropIntoActive,
  onSelect,
  onUp,
  onDown,
  onDuplicate,
  onToggleVisible,
  onRemove,
  onContextMenu,
  onDragStart,
  onDragEnd,
  onDragOverGap,
  onDropGap,
  onDragOverInto,
  onDropInto,
}: {
  block: InviteBlock;
  studio?: boolean;
  depth: number;
  selected: boolean;
  dragging: boolean;
  canMutate: boolean;
  canUp: boolean;
  canDown: boolean;
  dropIntoActive?: boolean;
  onSelect: () => void;
  onUp: () => void;
  onDown: () => void;
  onDuplicate: () => void;
  onToggleVisible: () => void;
  onRemove: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragOverGap: (e: DragEvent) => void;
  onDropGap: (e: DragEvent) => void;
  onDragOverInto?: (e: DragEvent) => void;
  onDropInto?: (e: DragEvent) => void;
}) {
  const label = BLOCK_LABEL[block.type] ?? block.type;
  const variant =
    typeof block.props?.variant === "string" ? block.props.variant : null;
  const childCount = block.type === "container" ? (block.children?.length ?? 0) : null;
  const hidden = block.visible === false;
  const Icon = layerIcons[block.type] ?? Layers;
  const tag = variant || block.bind?.split(".").pop() || (childCount != null ? String(childCount) : block.type);

  function onDragStartEv(e: DragEvent) {
    if (!canMutate) return;
    e.dataTransfer.effectAllowed = "copyMove";
    e.dataTransfer.setData(DE_BLOCK_DND, block.id);
    e.dataTransfer.setData("text/plain", block.id);
    onDragStart();
  }

  return (
    <div
      draggable={canMutate}
      onDragStart={onDragStartEv}
      onDragEnd={onDragEnd}
      onContextMenu={onContextMenu}
      onDragOver={(e) => {
        if (!canMutate) return;
        if (onDragOverInto) {
          onDragOverInto(e);
          return;
        }
        onDragOverGap(e);
      }}
      onDrop={(e) => {
        if (!canMutate) return;
        e.preventDefault();
        if (onDropInto) {
          onDropInto(e);
          return;
        }
        onDropGap(e);
      }}
      style={{ marginLeft: depth * 8 }}
      className={cn(
        "editor-layer-row group flex items-center border transition",
        studio ? "gap-1.5 bg-[var(--shell-field)] pr-0.5 pl-1.5" : "gap-1 bg-[var(--hig-fill)] px-1 py-1",
        selected
          ? studio
            ? "border-[#3b82f6] bg-[var(--hig-fill)]"
            : "border-[var(--color-ink)] bg-[var(--color-paper)] shadow-sm"
          : "border-transparent hover:border-[var(--color-line)]",
        dragging && "opacity-40",
        hidden && "opacity-55",
        dropIntoActive && "border-[var(--color-gold)] bg-[var(--color-gold)]/15 ring-1 ring-[var(--color-gold)]",
        canMutate && "cursor-grab active:cursor-grabbing",
        block.type === "container" && "border-dashed border-[var(--color-ink)]/25",
      )}
    >
      <GripVertical className="size-3.5 shrink-0 text-[var(--color-muted)]" aria-hidden />
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        title={label}
        className="flex h-9 min-w-0 flex-1 items-center gap-2 text-left text-[13px] leading-4 font-medium text-[var(--color-ink)]"
      >
        {studio ? (
          <span className={cn("editor-layer-icon grid size-5 shrink-0 place-items-center", selected ? "bg-blue-500/20 text-[var(--editor-blue-label)]" : "bg-[var(--hig-fill)] text-[var(--color-muted)]")}>
            <Icon size={13} />
          </span>
        ) : null}
        <span className={cn("truncate", hidden && "line-through", selected && "font-semibold")}>{label}</span>
        {!studio && variant ? (
          <span className="ml-1 text-[10px] font-normal text-[var(--color-muted)]">· {variant}</span>
        ) : !studio && block.bind ? (
          <span className="ml-1 text-[10px] font-normal text-[var(--color-muted)]">· {block.bind}</span>
        ) : null}
        {!studio && childCount != null ? (
          <span className="ml-1 text-[10px] font-normal text-[var(--color-muted)]">
            ({childCount})
          </span>
        ) : null}
      </button>
      {studio ? (
        <span title={block.bind || tag} className="max-w-[24%] truncate font-mono text-[12px] leading-4 text-[var(--color-muted)]">
          {tag}
        </span>
      ) : null}

      <div className={cn("flex shrink-0 items-center", studio ? "" : "opacity-0 transition group-hover:opacity-100")}>
        {studio ? null : (
        <>
        <button
          type="button"
          disabled={!canUp}
          onClick={(e) => {
            e.stopPropagation();
            onUp();
          }}
          title="Subir"
          aria-label="Subir"
          className="rounded p-0.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)] hover:text-[var(--color-ink)] disabled:opacity-30"
        >
          <ChevronUp className="size-3.5" />
        </button>
        <button
          type="button"
          disabled={!canDown}
          onClick={(e) => {
            e.stopPropagation();
            onDown();
          }}
          title="Bajar"
          aria-label="Bajar"
          className="rounded p-0.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)] hover:text-[var(--color-ink)] disabled:opacity-30"
        >
          <ChevronDown className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          title="Duplicar"
          aria-label="Duplicar"
          className="rounded p-0.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)] hover:text-[var(--color-ink)]"
        >
          <Copy className="size-3" />
        </button>
        </>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleVisible();
          }}
          title={hidden ? "Mostrar" : "Ocultar"}
          aria-label={`${hidden ? "Mostrar" : "Ocultar"} ${label}`}
          className={cn(
            "rounded p-0.5 hover:bg-[var(--color-champagne)]",
            studio ? "editor-visibility grid size-8 place-items-center text-[var(--shell-link)]" : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
          )}
        >
          {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
        {studio ? null : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          title="Eliminar"
          aria-label="Eliminar"
          className="rounded p-0.5 text-[var(--color-muted)] hover:bg-[var(--color-coral)]/15 hover:text-[var(--color-coral)]"
        >
          <Trash2 className="size-3" />
        </button>
        )}
      </div>
    </div>
  );
}
