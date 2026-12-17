import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Settings2,
  Trash2,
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
  onDuplicateBlock: (blockId: string) => void;
  onToggleVisible: (blockId: string) => void;
  onRemoveBlock: (blockId: string) => void;
  onQuickAddAt?: (target: BlockDropTarget) => void;
  onConfigureScreen: (role: "cover" | "content") => void;
  onClose?: () => void;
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
  onDuplicateBlock,
  onToggleVisible,
  onRemoveBlock,
  onQuickAddAt,
  onConfigureScreen,
  onClose,
}: LayersDndPanelProps) {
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
    const raw =
      e.dataTransfer.getData(DE_COMPONENT_DND) ||
      (isComponentDrag(Array.from(e.dataTransfer.types))
        ? e.dataTransfer.getData("text/plain")
        : "");
    if (!raw) return false;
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
    e.dataTransfer.dropEffect = dropEffectFor(Array.from(e.dataTransfer.types));
  }

  function renderList(blocks: InviteBlock[], parentId: string | null, depth: number) {
    return (
      <>
        <DropGap
          active={sameTarget(overTarget, { parentId, index: 0 })}
          enabled={canMutate}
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
          return (
            <div key={block.id}>
              <BlockRow
                block={block}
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
                  onSelect(block.id);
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
    <div className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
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

      <div className="shrink-0 space-y-1.5 border-b border-[var(--color-line)] p-2.5">
        <p className="px-1 text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
          Pantallas
        </p>
        <ScreenRow
          label={cover?.settings?.label?.trim() || "Portada"}
          hint="Sello / abrir invitación"
          active={scene === "cover"}
          count={cover ? countBlocksDeep(cover.blocks) : 0}
          onClick={() => onScene("cover")}
          onConfigure={() => onConfigureScreen("cover")}
        />
        <ScreenRow
          label={content?.settings?.label?.trim() || "Contenido"}
          hint="Agenda, fotos, mapa, RSVP"
          active={scene === "invite"}
          count={content ? countBlocksDeep(content.blocks) : 0}
          onClick={() => onScene("invite")}
          onConfigure={() => onConfigureScreen("content")}
        />
        <ScreenRow
          label="Diseño Compartir"
          hint="Vista previa WhatsApp y navegador"
          active={scene === "share"}
          count={null}
          onClick={() => onScene("share")}
        />
      </div>

      <div
        className="min-h-0 min-w-0 flex-1 space-y-0.5 overflow-x-hidden overflow-y-auto overscroll-contain p-2"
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
          <p className="text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
            Bloques
          </p>
          {canMutate && activeScreen && onQuickAddAt ? (
            <button
              type="button"
              onClick={() =>
                onQuickAddAt({ parentId: null, index: activeScreen.blocks.length })
              }
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-3 text-[15px] font-semibold text-[var(--color-ink)] hover:bg-[var(--hig-fill)]"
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
            {activeScreen.blocks.length === 0 ? (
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

      {ctx ? (
        <div
          role="menu"
          className="fixed z-50 min-w-[12.5rem] rounded-xl border border-[var(--color-line)] bg-white p-1.5 text-xs shadow-xl"
          style={{ left: ctx.x, top: ctx.y }}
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
        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition disabled:opacity-40",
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

function ScreenRow({
  label,
  hint,
  active,
  count,
  onClick,
  onConfigure,
}: {
  label: string;
  hint?: string;
  active: boolean;
  count: number | null;
  onClick: () => void;
  onConfigure?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-xl border px-2 py-1.5 transition",
        active
          ? "border-[var(--color-ink)] bg-[var(--color-paper)] shadow-sm"
          : "border-[var(--color-line)] bg-[var(--hig-fill)] hover:bg-[var(--color-paper)]",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "true" : undefined}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
      >
        {active ? (
          <Check className="size-4 shrink-0 text-[var(--color-ink)]" aria-hidden />
        ) : (
          <span className="size-4 shrink-0" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-[15px] font-semibold text-[var(--color-ink)]">{label}</span>
          {count != null ? (
            <span className="shrink-0 rounded-full bg-[var(--color-champagne)] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[var(--color-ink)]">
              {count}
            </span>
          ) : null}
        </span>
        {hint ? (
          <span className="block truncate text-[13px] text-[var(--color-muted)]">{hint}</span>
        ) : null}
        </span>
      </button>
      {onConfigure ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onConfigure();
          }}
          title={`Configurar ${label}`}
          aria-label={`Configurar ${label}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[var(--color-muted)] hover:bg-[var(--hig-fill)] hover:text-[var(--color-ink)]"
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
  depth = 0,
  onDragOver,
  onDrop,
}: {
  active: boolean;
  enabled: boolean;
  tall?: boolean;
  label?: string;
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

function BlockRow({
  block,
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
        "group flex items-center gap-1 rounded-lg border px-1 py-1 transition",
        selected
          ? "border-[var(--color-ink)] bg-[var(--color-paper)] shadow-sm"
          : "border-transparent bg-[var(--color-paper)] hover:border-[var(--color-line)]",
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
        className="min-w-0 flex-1 truncate px-1 py-0.5 text-left text-xs font-medium text-[var(--color-ink)]"
      >
        <span className={cn(hidden && "line-through")}>{label}</span>
        {variant ? (
          <span className="ml-1 text-[10px] font-normal text-[var(--color-muted)]">· {variant}</span>
        ) : block.bind ? (
          <span className="ml-1 text-[10px] font-normal text-[var(--color-muted)]">· {block.bind}</span>
        ) : null}
        {childCount != null ? (
          <span className="ml-1 text-[10px] font-normal text-[var(--color-muted)]">
            ({childCount})
          </span>
        ) : null}
      </button>

      <div className="flex shrink-0 items-center opacity-0 transition group-hover:opacity-100">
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
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleVisible();
          }}
          title={hidden ? "Mostrar" : "Ocultar"}
          aria-label={hidden ? "Mostrar" : "Ocultar"}
          className="rounded p-0.5 text-[var(--color-muted)] hover:bg-[var(--color-champagne)] hover:text-[var(--color-ink)]"
        >
          {hidden ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
        </button>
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
      </div>
    </div>
  );
}
