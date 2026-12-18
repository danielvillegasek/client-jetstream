import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type DragEvent as ReactDragEvent,
  type InputHTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useParams } from "react-router-dom";

import { PageHeader, fieldClass } from "@/components/project/project-ui";
import { ApiError, api } from "@/lib/api";
import {
  clampSize,
  defaultItemSize,
  initials,
  makeItem,
  resizeAssignments,
  seatSlots,
  snapCoord,
} from "@/lib/de/seating-geometry";
import { defaultSkinFor, skinById, skinsForType } from "@/lib/de/seating-skins";
import type {
  DeGuest,
  DeSeatingItem,
  DeSeatingItemType,
  DeSeatingLayout,
  DeSeatingSkinId,
} from "@/lib/de/types";
import { cn } from "@/lib/utils";

function RequirePermission({ children }: { permission?: string; children: ReactNode }) {
  return children;
}
function Can({ children }: { permission?: string; children: ReactNode }) {
  return children;
}
function Button({
  className,
  children,
  type = "button",
  size: _size,
  variant,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { size?: string; variant?: string }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-[15px] font-semibold disabled:opacity-40",
        (variant === "outline" || variant === "secondary") &&
          "bg-[var(--hig-fill)] text-[var(--shell-ink)]",
        variant === "ghost" && "bg-transparent text-[var(--shell-ink)]",
        variant === "danger" && "bg-transparent text-[var(--shell-danger)]",
        !variant && "bg-[var(--shell-accent)] text-[var(--shell-on-accent)]",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}
function ContextMenu({ children }: { children: ReactNode }) {
  return children;
}
function ContextMenuTrigger({ children }: { children: ReactNode; asChild?: boolean }) {
  return children;
}
function ContextMenuContent(_: { children?: ReactNode; className?: string }) {
  return null;
}
function ContextMenuItem(_: {
  children?: ReactNode;
  onSelect?: () => void;
  className?: string;
  variant?: string;
}) {
  return null;
}
function ContextMenuLabel(_: { children?: ReactNode }) {
  return null;
}
function ContextMenuSeparator() {
  return null;
}

const ROTATE_STEP = 15;
const TABLE_MIME = "application/x-de-table-type";
const GUEST_MIME = "text/guest-pid";
const TABLE_TYPES: DeSeatingItemType[] = ["round", "rect", "bride", "head", "zone"];

const SEAT_COLORS = [
  "bg-rose-500",
  "bg-sky-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-orange-500",
  "bg-teal-500",
  "bg-pink-500",
];

function colorFor(pid: string) {
  let hash = 0;
  for (let i = 0; i < pid.length; i += 1) hash = (hash + pid.charCodeAt(i) * (i + 1)) % 997;
  return SEAT_COLORS[hash % SEAT_COLORS.length]!;
}

/** How many chairs this guest party needs on the floor. */
function partySize(guest: DeGuest) {
  if (guest.status === "confirmed" && guest.confirmed_count > 0) {
    return guest.confirmed_count;
  }
  return Math.max(1, guest.quota || 1);
}

/** `/digital-events/projects/:pid/seating` — floor plan + seat guests. */
export function ProjectSeatingPage() {
  const { pid } = useParams<{ pid: string }>();
  const canUpdate = true;
  const queryClient = useQueryClient();
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragItemRef = useRef<{
    startX: number;
    startY: number;
    origins: Array<{ id: string; x: number; y: number }>;
  } | null>(null);
  const resizeItemRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);
  const marqueeRef = useRef<{
    x0: number;
    y0: number;
    additive: boolean;
  } | null>(null);

  const [layout, setLayout] = useState<DeSeatingLayout>({
    width: 1400,
    height: 900,
    items: [],
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [marquee, setMarquee] = useState<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);
  const [roundSeats, setRoundSeats] = useState(8);
  const [rectSeats, setRectSeats] = useState(8);
  const [pickGuestPid, setPickGuestPid] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tableCounter, setTableCounter] = useState(1);
  /** Palette type currently being dragged onto the floor. */
  const [paletteDrag, setPaletteDrag] = useState<DeSeatingItemType | null>(null);
  const [placeGhost, setPlaceGhost] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    type: DeSeatingItemType;
  } | null>(null);
  const [seatHoverKey, setSeatHoverKey] = useState<string | null>(null);

  const KEY = ["digital_events", "seating", pid] as const;

  const planQuery = useQuery({
    queryKey: KEY,
    queryFn: () => api.getSeating(pid!),
    enabled: Boolean(pid),
  });

  const guestsQuery = useQuery({
    queryKey: ["de-guests", pid, "all"],
    queryFn: () => api.allGuests(pid!),
    enabled: Boolean(pid),
  });

  useEffect(() => {
    const data = planQuery.data?.layout;
    if (!data) return;
    const raw = Array.isArray(data.items) ? data.items : [];
    const items = raw.map((item) => {
      let next = item.type === "bride" ? resizeAssignments(item, 2) : item;
      if (next.type !== "zone" && !next.skin) {
        next = { ...next, skin: defaultSkinFor(next.type) };
      }
      return next;
    });
    const brideFixed = raw.some((item) => item.type === "bride" && item.seats !== 2);
    setLayout({
      width: data.width || 1400,
      height: data.height || 900,
      items,
    });
    setDirty(brideFixed);
    const maxLabel = items.reduce((max, item) => {
      const m = /^Mesa\s+(\d+)/i.exec(item.label ?? "");
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    setTableCounter((maxLabel || 0) + 1);
  }, [planQuery.data]);

  const guests = guestsQuery.data ?? [];
  const guestByPid = useMemo(() => {
    const map = new Map<string, DeGuest>();
    for (const g of guests) map.set(g.pid, g);
    return map;
  }, [guests]);

  const seatedCountByPid = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of layout.items) {
      for (const g of item.assignments) {
        if (!g) continue;
        map.set(g, (map.get(g) ?? 0) + 1);
      }
    }
    return map;
  }, [layout.items]);

  /** Still needs chairs (party not fully placed). */
  const toSeat = guests.filter(
    (g) => (seatedCountByPid.get(g.pid) ?? 0) < partySize(g),
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selected =
    selectedIds.length === 1
      ? (layout.items.find((row) => row.id === selectedIds[0]) ?? null)
      : null;
  const multiSelected = selectedIds.length > 1;

  const saveMutation = useMutation({
    mutationFn: () => api.updateSeating(pid!, layout),
    onSuccess: () => {
      setDirty(false);
      setError(null);
      setInfo("Plano guardado.");
      void queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (err) => {
      setInfo(null);
      setError(err instanceof ApiError ? err.message : "No se pudo guardar.");
    },
  });

  function patchLayout(next: DeSeatingLayout) {
    setLayout(next);
    setDirty(true);
    setInfo(null);
  }

  function updateItem(id: string, patch: Partial<DeSeatingItem>) {
    setLayout((prev) => ({
      ...prev,
      items: prev.items.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }));
    setDirty(true);
    setInfo(null);
  }

  function seatsForType(type: DeSeatingItemType) {
    if (type === "zone") return 0;
    if (type === "bride") return 2;
    if (type === "round") return roundSeats;
    return rectSeats;
  }

  function labelForType(type: DeSeatingItemType, counter: number) {
    if (type === "zone") return "Pista";
    if (type === "bride") return "Novios";
    if (type === "head") return "Mesa principal";
    return `Mesa ${counter}`;
  }

  /** Place furniture; optional canvas coords = center of drop. */
  function addItemAt(type: DeSeatingItemType, atX?: number, atY?: number) {
    const seats = seatsForType(type);
    const counter = tableCounter;
    const label = labelForType(type, counter);
    if (type === "round" || type === "rect") setTableCounter((n) => n + 1);
    const size = defaultItemSize(type);
    const x =
      atX == null
        ? 80 + (layout.items.length % 6) * 40
        : snapCoord(Math.max(0, Math.min(layout.width - size.w, atX - size.w / 2)));
    const y =
      atY == null
        ? 80 + (layout.items.length % 5) * 40
        : snapCoord(Math.max(0, Math.min(layout.height - size.h, atY - size.h / 2)));
    const item = makeItem(type, seats, label, x, y);
    patchLayout({ ...layout, items: [...layout.items, item] });
    setSelectedIds([item.id]);
    setPlaceGhost(null);
    setPaletteDrag(null);
  }

  function addItem(type: DeSeatingItemType) {
    addItemAt(type);
  }

  function clientToCanvas(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * layout.width,
      y: ((clientY - rect.top) / rect.height) * layout.height,
    };
  }

  function updatePlaceGhost(type: DeSeatingItemType, clientX: number, clientY: number) {
    const pt = clientToCanvas(clientX, clientY);
    if (!pt) return;
    const size = defaultItemSize(type);
    setPlaceGhost({
      type,
      w: size.w,
      h: size.h,
      x: snapCoord(Math.max(0, Math.min(layout.width - size.w, pt.x - size.w / 2))),
      y: snapCoord(Math.max(0, Math.min(layout.height - size.h, pt.y - size.h / 2))),
    });
  }

  function onPaletteDragStart(type: DeSeatingItemType, event: ReactDragEvent) {
    event.dataTransfer.setData(TABLE_MIME, type);
    event.dataTransfer.effectAllowed = "copy";
    setPaletteDrag(type);
    setPickGuestPid(null);
  }

  function onPaletteDragEnd() {
    setPaletteDrag(null);
    setPlaceGhost(null);
  }

  function onCanvasDragOver(event: ReactDragEvent) {
    if (!canUpdate) return;
    const hasTable = paletteDrag != null || [...event.dataTransfer.types].includes(TABLE_MIME);
    const hasGuest = [...event.dataTransfer.types].includes(GUEST_MIME);
    if (!hasTable && !hasGuest) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = hasTable ? "copy" : "move";
    if (paletteDrag) updatePlaceGhost(paletteDrag, event.clientX, event.clientY);
  }

  function onCanvasDrop(event: ReactDragEvent) {
    if (!canUpdate) return;
    event.preventDefault();
    const rawType = event.dataTransfer.getData(TABLE_MIME) || paletteDrag;
    if (rawType && TABLE_TYPES.includes(rawType as DeSeatingItemType)) {
      const pt = clientToCanvas(event.clientX, event.clientY);
      if (!pt) return;
      addItemAt(rawType as DeSeatingItemType, pt.x, pt.y);
      return;
    }
    setPlaceGhost(null);
    setPaletteDrag(null);
  }

  function onCanvasDragLeave(event: ReactDragEvent) {
    if (event.currentTarget === event.target) setPlaceGhost(null);
  }

  function removeSelected() {
    if (selectedIds.length === 0) return;
    const drop = new Set(selectedIds);
    patchLayout({
      ...layout,
      items: layout.items.filter((row) => !drop.has(row.id)),
    });
    setSelectedIds([]);
  }

  function rotateSelected(delta: number) {
    if (selectedIds.length === 0) return;
    const ids = new Set(selectedIds);
    setLayout((prev) => ({
      ...prev,
      items: prev.items.map((row) =>
        ids.has(row.id)
          ? { ...row, rotation: normalizeRotation(row.rotation + delta) }
          : row,
      ),
    }));
    setDirty(true);
    setInfo(null);
  }

  function itemIntersectsRect(
    item: DeSeatingItem,
    rect: { left: number; top: number; right: number; bottom: number },
  ) {
    const left = item.x;
    const top = item.y;
    const right = item.x + item.w;
    const bottom = item.y + item.h;
    return !(right < rect.left || left > rect.right || bottom < rect.top || top > rect.bottom);
  }

  function normalizeMarquee(box: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  }) {
    return {
      left: Math.min(box.x0, box.x1),
      top: Math.min(box.y0, box.y1),
      right: Math.max(box.x0, box.x1),
      bottom: Math.max(box.y0, box.y1),
    };
  }

  /**
   * Seat a whole party on a table: clear prior chairs, then fill empty slots
   * up to quota / confirmed_count (starting at preferStart when dropping on a seat).
   */
  function assignGuestParty(itemId: string, guestPid: string, preferStart?: number) {
    const guest = guestByPid.get(guestPid);
    if (!guest) return;
    const need = partySize(guest);

    const items = layout.items.map((row) => ({
      ...row,
      assignments: row.assignments.map((g) => (g === guestPid ? null : g)),
    }));
    const target = items.find((row) => row.id === itemId);
    if (!target || target.type === "zone" || target.seats <= 0) {
      setInfo("Esa zona no tiene sillas.");
      return;
    }

    const n = target.assignments.length;
    const start = ((preferStart ?? 0) % n + n) % n;
    const empty: number[] = [];
    for (let k = 0; k < n; k += 1) {
      const i = (start + k) % n;
      if (!target.assignments[i]) empty.push(i);
    }

    if (empty.length === 0) {
      setError(null);
      setInfo("Mesa sin lugares libres.");
      setPickGuestPid(null);
      return;
    }

    const take = empty.slice(0, need);
    const assignments = [...target.assignments];
    for (const i of take) assignments[i] = guestPid;
    target.assignments = assignments;

    setLayout({ ...layout, items });
    setDirty(true);
    setPickGuestPid(null);
    if (take.length < need) {
      setInfo(`Solo cupieron ${take.length} de ${need} lugares en esta mesa.`);
    } else {
      setInfo(null);
    }
  }

  function clearGuest(guestPid: string) {
    patchLayout({
      ...layout,
      items: layout.items.map((row) => ({
        ...row,
        assignments: row.assignments.map((g) => (g === guestPid ? null : g)),
      })),
    });
    setPickGuestPid(null);
  }

  function onItemPointerDown(item: DeSeatingItem, event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-seat],[data-resize]")) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    marqueeRef.current = null;
    setMarquee(null);
    resizeItemRef.current = null;

    let nextIds = selectedIds;
    if (event.shiftKey) {
      nextIds = selectedSet.has(item.id)
        ? selectedIds.filter((id) => id !== item.id)
        : [...selectedIds, item.id];
      setSelectedIds(nextIds);
    } else if (!selectedSet.has(item.id)) {
      nextIds = [item.id];
      setSelectedIds(nextIds);
    }

    const moveIds = nextIds.includes(item.id) ? nextIds : [item.id];
    const origins = layout.items
      .filter((row) => moveIds.includes(row.id))
      .map((row) => ({ id: row.id, x: row.x, y: row.y }));
    dragItemRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      origins,
    };
  }

  function onItemPointerMove(event: ReactPointerEvent<HTMLElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = layout.width / Math.max(1, rect.width);
    const scaleY = layout.height / Math.max(1, rect.height);

    const resize = resizeItemRef.current;
    if (resize) {
      const item = layout.items.find((row) => row.id === resize.id);
      if (!item) return;
      const dw = (event.clientX - resize.startX) * scaleX;
      const dh = (event.clientY - resize.startY) * scaleY;
      updateItem(resize.id, clampSize(item, resize.origW + dw, resize.origH + dh));
      return;
    }

    const drag = dragItemRef.current;
    if (!drag) return;
    const dx = (event.clientX - drag.startX) * scaleX;
    const dy = (event.clientY - drag.startY) * scaleY;
    const byId = new Map(drag.origins.map((o) => [o.id, o]));
    setLayout((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        const orig = byId.get(row.id);
        if (!orig) return row;
        return {
          ...row,
          x: snapCoord(Math.max(0, Math.min(layout.width - 40, orig.x + dx))),
          y: snapCoord(Math.max(0, Math.min(layout.height - 40, orig.y + dy))),
        };
      }),
    }));
    setDirty(true);
    setInfo(null);
  }

  function onItemPointerUp(event: ReactPointerEvent<HTMLElement>) {
    dragItemRef.current = null;
    resizeItemRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* noop */
    }
  }

  function onResizePointerDown(item: DeSeatingItem, event: ReactPointerEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedIds([item.id]);
    dragItemRef.current = null;
    resizeItemRef.current = {
      id: item.id,
      startX: event.clientX,
      startY: event.clientY,
      origW: item.w,
      origH: item.h,
    };
  }

  function normalizeRotation(deg: number) {
    const n = ((deg % 360) + 360) % 360;
    return n > 180 ? n - 360 : n;
  }

  function onCanvasPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (paletteDrag) return;
    if (event.pointerType === "touch") {
      setSelectedIds([]);
      return;
    }
    event.preventDefault();
    const pt = clientToCanvas(event.clientX, event.clientY);
    if (!pt) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragItemRef.current = null;
    resizeItemRef.current = null;
    marqueeRef.current = { x0: pt.x, y0: pt.y, additive: event.shiftKey };
    setMarquee({ x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y });
    if (!event.shiftKey) setSelectedIds([]);
  }

  function onCanvasPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!marqueeRef.current) return;
    const pt = clientToCanvas(event.clientX, event.clientY);
    if (!pt) return;
    setMarquee({
      x0: marqueeRef.current.x0,
      y0: marqueeRef.current.y0,
      x1: pt.x,
      y1: pt.y,
    });
  }

  function onCanvasPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const draft = marqueeRef.current;
    const box = marquee;
    marqueeRef.current = null;
    setMarquee(null);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* noop */
    }
    if (!draft || !box) return;
    const rect = normalizeMarquee(box);
    const thin = rect.right - rect.left < 4 && rect.bottom - rect.top < 4;
    if (thin) {
      if (!draft.additive) setSelectedIds([]);
      return;
    }
    const hits = layout.items
      .filter((item) => itemIntersectsRect(item, rect))
      .map((item) => item.id);
    setSelectedIds((prev) =>
      draft.additive ? Array.from(new Set([...prev, ...hits])) : hits,
    );
  }

  function onGuestDragStart(guestPid: string, event: ReactDragEvent) {
    event.dataTransfer.setData(GUEST_MIME, guestPid);
    event.dataTransfer.effectAllowed = "move";
    setPickGuestPid(guestPid);
    setPaletteDrag(null);
    setPlaceGhost(null);
  }

  function onSeatDrop(itemId: string, seatIndex: number, event: ReactDragEvent) {
    event.preventDefault();
    setSeatHoverKey(null);
    const guestPid = event.dataTransfer.getData(GUEST_MIME) || pickGuestPid;
    if (!guestPid) return;
    assignGuestParty(itemId, guestPid, seatIndex);
  }

  function onTableDrop(itemId: string, event: ReactDragEvent) {
    event.preventDefault();
    event.stopPropagation();
    setSeatHoverKey(null);
    const guestPid = event.dataTransfer.getData(GUEST_MIME) || pickGuestPid;
    if (!guestPid) return;
    assignGuestParty(itemId, guestPid);
  }

  function onSidebarDrop(event: ReactDragEvent) {
    event.preventDefault();
    const guestPid = event.dataTransfer.getData(GUEST_MIME);
    if (!guestPid) return;
    clearGuest(guestPid);
  }

  if (!planQuery.data) {
    return <p className="home-panel p-4" role="status">{planQuery.isError ? "No se pudo abrir el plano." : "Cargando plano…"}</p>;
  }

  return (
    <RequirePermission permission="digital_events.seating:read">
      <main className="floor-studio home-panel section-main">
        <PageHeader
          title="Mesas"
          description="Toca o arrastra una mesa para añadirla. Selecciónala para editarla."
          actions={
            <Can permission="digital_events.seating:update">
              <Button
                type="button"
                size="sm"
                disabled={!dirty || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? "Guardando…" : "Guardar plano"}
              </Button>
            </Can>
          }
        />

        {error ? (
          <p role="alert" className="text-[15px] leading-5 text-[var(--shell-danger)]">
            {error}
          </p>
        ) : null}
        {info ? <p className="text-[17px] leading-[22px] text-[var(--shell-muted)]">{info}</p> : null}

        <Can permission="digital_events.seating:update">
          <div className="floor-tools" role="group" aria-label="Añadir al plano">
            <ToolbarTable
              label="Redonda"
              seats={roundSeats}
              onSeats={setRoundSeats}
              onAdd={() => addItem("round")}
              onDragStart={(e) => onPaletteDragStart("round", e)}
              onDragEnd={onPaletteDragEnd}
              round
            />
            <ToolbarTable
              label="Rectangular"
              seats={rectSeats}
              onSeats={setRectSeats}
              onAdd={() => addItem("rect")}
              onDragStart={(e) => onPaletteDragStart("rect", e)}
              onDragEnd={onPaletteDragEnd}
            />
            <PaletteChip
              label="Novios"
              pill
              onAdd={() => addItem("bride")}
              onDragStart={(e) => onPaletteDragStart("bride", e)}
              onDragEnd={onPaletteDragEnd}
            />
            <PaletteChip
              label="Mesa principal"
              onAdd={() => addItem("head")}
              onDragStart={(e) => onPaletteDragStart("head", e)}
              onDragEnd={onPaletteDragEnd}
            />
            <PaletteChip
              label="Zona / pista"
              dashed
              onAdd={() => addItem("zone")}
              onDragStart={(e) => onPaletteDragStart("zone", e)}
              onDragEnd={onPaletteDragEnd}
            />
          </div>
        </Can>

        {multiSelected ? (
          <div className="floor-tools" role="group" aria-label="Mesas seleccionadas">
            <span className="text-[15px] font-semibold">{selectedIds.length} mesas</span>
            <span className="text-[var(--shell-muted)] text-[15px]">Arrastra una para mover todas</span>
            {canUpdate ? (
              <>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="shrink-0"
                    title="Rotar −15°"
                    onClick={() => rotateSelected(-ROTATE_STEP)}
                  >
                    <RotateCcw className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="shrink-0"
                    title="Rotar +15°"
                    onClick={() => rotateSelected(ROTATE_STEP)}
                  >
                    <RotateCw className="size-3.5" />
                  </Button>
                </div>
                <Button type="button" size="sm" variant="danger" onClick={removeSelected}>
                  <Trash2 className="size-4" />
                  Eliminar
                </Button>
              </>
            ) : null}
          </div>
        ) : null}

        {selected && !multiSelected ? (
          <div className="floor-tools" role="group" aria-label="Editar selección">
            <Input
              aria-label="Nombre"
              className="w-44"
              value={selected.label}
              disabled={!canUpdate}
              onChange={(e) => updateItem(selected.id, { label: e.target.value })}
            />
            {selected.type !== "zone" && selected.type !== "bride" ? (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="shrink-0"
                  aria-label="Quitar silla"
                  disabled={!canUpdate}
                  onClick={() =>
                    updateItem(
                      selected.id,
                      resizeAssignments(selected, selected.seats - 1),
                    )
                  }
                >
                  <Minus className="size-3.5" />
                </Button>
                <span className="text-[var(--shell-muted)] w-8 text-center text-[15px] tabular-nums">
                  {selected.seats}
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="shrink-0"
                  aria-label="Añadir silla"
                  disabled={!canUpdate}
                  onClick={() =>
                    updateItem(
                      selected.id,
                      resizeAssignments(selected, selected.seats + 1),
                    )
                  }
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
            ) : null}
            {selected.type === "bride" ? (
              <span className="text-[var(--shell-muted)] text-[15px]">2 sillas juntas</span>
            ) : null}
            {canUpdate && selected.type !== "zone" ? (
              <div className="flex max-w-full flex-wrap items-center gap-1">
                <span className="text-[var(--shell-muted)] text-[15px]">Imagen</span>
                {skinsForType(selected.type).map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    title={choice.label}
                    className={cn(
                      "size-11 overflow-hidden rounded-lg border",
                      selected.skin === choice.id
                        ? "border-[var(--shell-accent)] ring-[var(--shell-accent)] ring-1"
                        : "border-[var(--shell-line)]",
                    )}
                    onClick={() => updateItem(selected.id, { skin: choice.id })}
                  >
                    <img src={choice.src} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
            {canUpdate ? (
              <>
                <div className="flex items-center gap-1">
                  <span className="text-[var(--shell-muted)] text-[15px]">Rotar</span>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="shrink-0"
                    title="Rotar −15°"
                    onClick={() => rotateSelected(-ROTATE_STEP)}
                  >
                    <RotateCcw className="size-3.5" />
                  </Button>
                  <span className="text-[var(--shell-muted)] w-10 text-center text-[15px] tabular-nums">
                    {selected.rotation}°
                  </span>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="shrink-0"
                    title="Rotar +15°"
                    onClick={() => rotateSelected(ROTATE_STEP)}
                  >
                    <RotateCw className="size-3.5" />
                  </Button>
                </div>
                <div className="flex items-center gap-1">
                  <label className="text-[var(--shell-muted)] text-[15px]">Ancho</label>
                  <Input
                    type="number"
                    aria-label="Ancho"
                    className="w-20"
                    min={48}
                    max={480}
                    value={Math.round(selected.w)}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      if (!Number.isFinite(w)) return;
                      updateItem(selected.id, clampSize(selected, w, selected.h));
                    }}
                  />
                  <label className="text-[var(--shell-muted)] text-[15px]">Alto</label>
                  <Input
                    type="number"
                    aria-label="Alto"
                    className="w-20"
                    min={48}
                    max={480}
                    value={Math.round(selected.h)}
                    onChange={(e) => {
                      const h = Number(e.target.value);
                      if (!Number.isFinite(h)) return;
                      updateItem(selected.id, clampSize(selected, selected.w, h));
                    }}
                  />
                </div>
                <Button type="button" size="sm" variant="danger" onClick={removeSelected}>
                  <Trash2 className="size-4" />
                  Eliminar
                </Button>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="floor-layout">
          <aside
            className="home-card"
            onDragOver={(e) => e.preventDefault()}
            onDrop={onSidebarDrop}
          >
            <div>
              <div className="home-row"><h3>Por sentar</h3><span>{toSeat.length} restantes</span></div>
              <p className="mt-1">Toca un invitado y luego una silla, o arrástralo a la mesa.</p>
            </div>
            <ul className="section-scroll">
              {toSeat.map((g) => {
                const need = partySize(g);
                const placed = seatedCountByPid.get(g.pid) ?? 0;
                return (
                  <li key={g.pid}>
                    <button
                      type="button"
                      draggable
                      aria-pressed={pickGuestPid === g.pid}
                      onDragStart={(e) => onGuestDragStart(g.pid, e)}
                      onClick={() => setPickGuestPid((cur) => (cur === g.pid ? null : g.pid))}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left",
                        pickGuestPid === g.pid
                          ? "bg-[var(--shell-fill)] font-semibold"
                          : "hover:bg-[var(--shell-fill)]",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white",
                          colorFor(g.pid),
                        )}
                      >
                        {initials(g.name)}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{g.name}</span>
                      <span className="text-[var(--shell-muted)] shrink-0 text-[13px] tabular-nums">
                        {placed > 0 ? `${placed}/` : ""}
                        {need}
                      </span>
                    </button>
                  </li>
                );
              })}
              {toSeat.length === 0 ? (
                <li className="text-[var(--shell-muted)] px-2 py-6 text-center text-[15px]">
                  {guestsQuery.isError ? "No se pudo cargar la lista." : guestsQuery.isLoading ? "Cargando invitados…" : guests.length ? "Todos tienen lugar." : "Sin invitados."}
                </li>
              ) : null}
            </ul>
          </aside>

          <div
            className={cn(
              "floor-viewport",
              paletteDrag && "ring-[var(--shell-accent)]/40 ring-2 ring-offset-1",
            )}
          >
            <div
              ref={canvasRef}
              className="relative mx-auto origin-top-left"
              style={{
                width: layout.width,
                height: layout.height,
              }}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerUp}
              onPointerCancel={onCanvasPointerUp}
              onDragOver={onCanvasDragOver}
              onDrop={onCanvasDrop}
              onDragLeave={onCanvasDragLeave}
            >
              {marquee ? (
                <div
                  className="border-[var(--shell-accent)]/60 bg-[var(--shell-accent)]/10 pointer-events-none absolute z-40 border border-dashed"
                  style={{
                    left: Math.min(marquee.x0, marquee.x1),
                    top: Math.min(marquee.y0, marquee.y1),
                    width: Math.abs(marquee.x1 - marquee.x0),
                    height: Math.abs(marquee.y1 - marquee.y0),
                  }}
                />
              ) : null}
              {placeGhost ? (
                <div
                  className={cn(
                    "pointer-events-none absolute z-30 border-2 border-dashed border-emerald-500/70 bg-emerald-400/20 shadow-sm",
                    placeGhost.type === "round" || placeGhost.type === "bride"
                      ? "rounded-full"
                      : placeGhost.type === "zone"
                        ? "rounded-xl border-amber-500/70 bg-amber-300/20"
                        : "rounded-xl",
                  )}
                  style={{
                    left: placeGhost.x,
                    top: placeGhost.y,
                    width: placeGhost.w,
                    height: placeGhost.h,
                  }}
                />
              ) : null}
              {layout.items.map((item) => (
                <FloorItem
                  key={item.id}
                  item={item}
                  selected={selectedSet.has(item.id)}
                  guestByPid={guestByPid}
                  pickGuestPid={pickGuestPid}
                  seatHoverKey={seatHoverKey}
                  canEdit={canUpdate}
                  onSelect={() => setSelectedIds([item.id])}
                  onPointerDown={(e) => onItemPointerDown(item, e)}
                  onPointerMove={onItemPointerMove}
                  onPointerUp={onItemPointerUp}
                  onResizePointerDown={(e) => onResizePointerDown(item, e)}
                  onSeatClick={(seatIndex) => {
                    if (!pickGuestPid) return;
                    assignGuestParty(item.id, pickGuestPid, seatIndex);
                  }}
                  onTableDrop={(e) => onTableDrop(item.id, e)}
                  onSeatDrop={(seatIndex, e) => onSeatDrop(item.id, seatIndex, e)}
                  onGuestDragStart={onGuestDragStart}
                  onSeatDragOver={(seatIndex) => setSeatHoverKey(`${item.id}:${seatIndex}`)}
                  onSeatDragLeave={(seatIndex) =>
                    setSeatHoverKey((cur) => (cur === `${item.id}:${seatIndex}` ? null : cur))
                  }
                  onSkinChange={(skin) => {
                    setSelectedIds([item.id]);
                    updateItem(item.id, { skin });
                  }}
                  onRotate={(delta) => {
                    setSelectedIds((prev) =>
                      prev.includes(item.id) ? prev : [item.id],
                    );
                    updateItem(item.id, {
                      rotation: normalizeRotation(item.rotation + delta),
                    });
                  }}
                  onRemove={() => {
                    patchLayout({
                      ...layout,
                      items: layout.items.filter((row) => row.id !== item.id),
                    });
                    setSelectedIds((prev) => prev.filter((id) => id !== item.id));
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </main>
    </RequirePermission>
  );
}

function ToolbarTable({
  label,
  seats,
  onSeats,
  onAdd,
  onDragStart,
  onDragEnd,
  round,
}: {
  label: string;
  seats: number;
  onSeats: (n: number) => void;
  onAdd: () => void;
  onDragStart: (e: ReactDragEvent) => void;
  onDragEnd: () => void;
  round?: boolean;
}) {
  return (
    <div className="border-[var(--shell-line)] flex items-center gap-1 rounded-lg border px-1.5 py-1">
      <button
        type="button"
        draggable
        className="hover:bg-[var(--shell-fill)] flex cursor-grab items-center gap-1.5 rounded-md px-1.5 py-1 text-[15px] active:cursor-grabbing"
        onClick={onAdd}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        title="Arrastra al plano o clic para agregar"
      >
        <span
          className={cn(
            "border-muted-foreground/40 size-5 border",
            round ? "rounded-full" : "rounded-sm",
          )}
        />
        {label}
      </button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={`Quitar silla: ${label}`}
        onClick={() => onSeats(Math.max(1, seats - 1))}
      >
        <Minus className="size-3" />
      </Button>
      <span className="w-4 text-center text-[15px] tabular-nums">{seats}</span>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={`Añadir silla: ${label}`}
        onClick={() => onSeats(Math.min(40, seats + 1))}
      >
        <Plus className="size-3" />
      </Button>
    </div>
  );
}

function PaletteChip({
  label,
  onAdd,
  onDragStart,
  onDragEnd,
  pill,
  dashed,
}: {
  label: string;
  onAdd: () => void;
  onDragStart: (e: ReactDragEvent) => void;
  onDragEnd: () => void;
  pill?: boolean;
  dashed?: boolean;
}) {
  return (
    <button
      type="button"
      draggable
      className="border-[var(--shell-line)] hover:bg-[var(--shell-fill)] flex cursor-grab items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[15px] active:cursor-grabbing"
      onClick={onAdd}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      title="Arrastra al plano o clic para agregar"
    >
      <span
        className={cn(
          "border-muted-foreground/40 size-5 border",
          pill ? "rounded-full" : "rounded-sm",
          dashed && "border-dashed",
        )}
      />
      {label}
    </button>
  );
}

function FloorItem({
  item,
  selected,
  guestByPid,
  pickGuestPid,
  seatHoverKey,
  canEdit,
  onSelect,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onResizePointerDown,
  onSeatClick,
  onTableDrop,
  onSeatDrop,
  onGuestDragStart,
  onSeatDragOver,
  onSeatDragLeave,
  onSkinChange,
  onRotate,
  onRemove,
}: {
  item: DeSeatingItem;
  selected: boolean;
  guestByPid: Map<string, DeGuest>;
  pickGuestPid: string | null;
  seatHoverKey: string | null;
  canEdit: boolean;
  onSelect: () => void;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onResizePointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onSeatClick: (seatIndex: number) => void;
  onTableDrop: (e: ReactDragEvent) => void;
  onSeatDrop: (seatIndex: number, e: ReactDragEvent) => void;
  onGuestDragStart: (guestPid: string, e: ReactDragEvent) => void;
  onSeatDragOver: (seatIndex: number) => void;
  onSeatDragLeave: (seatIndex: number) => void;
  onSkinChange: (skin: DeSeatingSkinId | null) => void;
  onRotate: (delta: number) => void;
  onRemove: () => void;
}) {
  const filled = item.assignments.filter(Boolean).length;
  const slots = seatSlots(item);
  const isZone = item.type === "zone";
  const isRound = item.type === "round";
  const isPill = item.type === "bride";
  const seatPad = item.type === "bride" || item.type === "head" ? 36 : 28;
  const acceptsGuests = !isZone && item.seats > 0;
  const skin = skinById(item.skin);
  const skinChoices = skinsForType(item.type);
  const roundish = isRound || isPill;

  const tableBody = (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelect();
      }}
      className={cn(
        "absolute z-0 flex cursor-grab touch-none flex-col items-center justify-center overflow-hidden transition-shadow active:cursor-grabbing",
        isZone
          ? "border-muted-foreground/50 bg-amber-100/80 text-amber-950 border border-dashed"
          : skin
            ? "border-black/10 border bg-transparent text-white"
            : "border-emerald-700/30 bg-emerald-200 text-emerald-950 border",
        roundish ? "rounded-full" : "rounded-xl",
        selected && "ring-[var(--shell-accent)] ring-2 ring-offset-2",
        pickGuestPid && acceptsGuests && "ring-[var(--shell-accent)]/50 ring-2",
      )}
      style={{
        left: seatPad,
        top: seatPad,
        width: item.w,
        height: item.h,
      }}
      onPointerDown={canEdit ? onPointerDown : undefined}
      onPointerMove={canEdit ? onPointerMove : undefined}
      onPointerUp={canEdit ? onPointerUp : undefined}
      onPointerCancel={canEdit ? onPointerUp : undefined}
      onDragOver={
        canEdit && acceptsGuests
          ? (e) => {
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = "move";
            }
          : undefined
      }
      onDrop={
        canEdit && acceptsGuests
          ? (e) => {
              e.stopPropagation();
              onTableDrop(e);
            }
          : undefined
      }
    >
      {skin && !isZone ? (
        <img
          src={skin.src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
      ) : null}
      <span
        className={cn(
          "relative z-[1] px-2 text-center text-[15px] font-semibold drop-shadow-sm",
          skin && !isZone && "rounded bg-black/35 px-1.5 py-0.5 text-white",
        )}
      >
        {item.label}
      </span>
      {!isZone ? (
        <span
          className={cn(
            "relative z-[1] text-[13px] tabular-nums",
            skin ? "rounded bg-black/35 px-1 text-white" : "opacity-80",
          )}
        >
          {filled}/{item.seats}
        </span>
      ) : null}
    </div>
  );

  return (
    <div
      className="absolute"
      style={{
        left: item.x - seatPad,
        top: item.y - seatPad,
        width: item.w + seatPad * 2,
        height: item.h + seatPad * 2,
        transform: `rotate(${item.rotation}deg)`,
        transformOrigin: "center center",
      }}
    >
      {canEdit && !isZone ? (
        <ContextMenu>
          <ContextMenuTrigger asChild>{tableBody}</ContextMenuTrigger>
          <ContextMenuContent className="w-56">
            <ContextMenuLabel>Imagen de mesa</ContextMenuLabel>
            {skinChoices.map((choice) => (
              <ContextMenuItem
                key={choice.id}
                onSelect={() => onSkinChange(choice.id)}
                className="gap-2"
              >
                <img
                  src={choice.src}
                  alt=""
                  className="size-7 rounded-sm object-cover"
                />
                <span className="flex-1">{choice.label}</span>
                {item.skin === choice.id ? (
                  <span className="text-[var(--shell-accent)] text-[13px]">✓</span>
                ) : null}
              </ContextMenuItem>
            ))}
            <ContextMenuItem onSelect={() => onSkinChange(null)}>Sin imagen</ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuLabel>Rotar (UI)</ContextMenuLabel>
            <ContextMenuItem onSelect={() => onRotate(-ROTATE_STEP)}>
              <RotateCcw className="size-3.5" />
              −15°
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => onRotate(ROTATE_STEP)}>
              <RotateCw className="size-3.5" />
              +15°
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem variant="destructive" onSelect={onRemove}>
              Eliminar
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      ) : (
        tableBody
      )}

      {canEdit && selected && !isZone ? (
        <div
          className="absolute z-30 flex -translate-x-1/2 gap-1"
          style={{ left: seatPad + item.w / 2, top: Math.max(2, seatPad - 28) }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="size-7 shadow"
            title="Rotar −15°"
            onClick={() => onRotate(-ROTATE_STEP)}
          >
            <RotateCcw className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="size-7 shadow"
            title="Rotar +15°"
            onClick={() => onRotate(ROTATE_STEP)}
          >
            <RotateCw className="size-3.5" />
          </Button>
        </div>
      ) : null}

      {slots.map((slot) => {
        const guestPid = item.assignments[slot.index] ?? null;
        const guest = guestPid ? guestByPid.get(guestPid) : null;
        const hover = seatHoverKey === `${item.id}:${slot.index}`;
        return (
          <button
            key={slot.index}
            type="button"
            data-seat
            draggable={canEdit && Boolean(guest)}
            title={
              guest
                ? `${guest.name} — arrastra a otra silla o a la lista`
                : `Silla ${slot.index + 1}`
            }
            className={cn(
              "absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[13px] font-semibold shadow-sm",
              guest
                ? cn("cursor-grab border-transparent text-white active:cursor-grabbing", colorFor(guest.pid))
                : "border-[var(--shell-line)] bg-[var(--shell-bg)] text-[var(--shell-muted)]",
              (pickGuestPid && !guest) || hover ? "ring-[var(--shell-accent)] scale-110 ring-2" : null,
            )}
            style={{ left: slot.x - item.x + seatPad, top: slot.y - item.y + seatPad }}
            onClick={(e) => {
              e.stopPropagation();
              if (!canEdit || guest) return;
              onSeatClick(slot.index);
            }}
            onDragStart={(e) => {
              if (!guest || !canEdit) {
                e.preventDefault();
                return;
              }
              e.stopPropagation();
              onGuestDragStart(guest.pid, e);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSeatDragOver(slot.index);
            }}
            onDragLeave={() => onSeatDragLeave(slot.index)}
            onDrop={(e) => {
              e.stopPropagation();
              if (canEdit) onSeatDrop(slot.index, e);
            }}
          >
            {guest ? initials(guest.name) : slot.index + 1}
          </button>
        );
      })}

      {canEdit && selected ? (
        <span
          data-resize
          title="Redimensionar"
          className="border-background bg-[var(--shell-accent)] absolute z-20 size-3 cursor-se-resize rounded-sm border shadow"
          style={{ right: seatPad - 4, bottom: seatPad - 4 }}
          onPointerDown={onResizePointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
      ) : null}
    </div>
  );
}
