import { defaultSkinFor } from "@/lib/de/seating-skins";
import type { DeSeatingItem, DeSeatingItemType } from "@/lib/de/types";

/** Seat dots around a table (circle or perimeter). */
export function seatSlots(
  item: DeSeatingItem,
): Array<{ index: number; x: number; y: number }> {
  const n = Math.max(0, item.seats);
  if (n === 0) return [];
  const cx = item.x + item.w / 2;
  const cy = item.y + item.h / 2;

  if (item.type === "round") {
    const radius = Math.min(item.w, item.h) / 2 + 22;
    return Array.from({ length: n }, (_, index) => {
      const a = (index / n) * Math.PI * 2 - Math.PI / 2;
      return {
        index,
        x: cx + Math.cos(a) * radius,
        y: cy + Math.sin(a) * radius,
      };
    });
  }

  // Bride: two seats together on the guest-facing long side.
  if (item.type === "bride") {
    const pad = 26;
    const gap = 40;
    const cx = item.x + item.w / 2;
    const y = item.y + item.h + pad;
    return [
      { index: 0, x: cx - gap / 2, y },
      { index: 1, x: cx + gap / 2, y },
    ];
  }

  // Head: long banquet — seats on the two long sides only.
  if (item.type === "head") {
    const pad = 26;
    const topY = item.y - pad;
    const bottomY = item.y + item.h + pad;
    const left = item.x + Math.min(28, item.w * 0.08);
    const right = item.x + item.w - Math.min(28, item.w * 0.08);
    const bottomCount = Math.ceil(n / 2);
    const topCount = n - bottomCount;
    const slots: Array<{ index: number; x: number; y: number }> = [];
    let i = 0;
    const along = (count: number, y: number) => {
      for (let k = 0; k < count; k += 1, i += 1) {
        const t = count === 1 ? 0.5 : k / (count - 1);
        slots.push({ index: i, x: left + (right - left) * t, y });
      }
    };
    along(bottomCount, bottomY);
    along(topCount, topY);
    return slots;
  }

  // Rect: distribute along the four sides.
  const pad = 22;
  const left = item.x - pad;
  const right = item.x + item.w + pad;
  const top = item.y - pad;
  const bottom = item.y + item.h + pad;
  const perSide = Math.max(1, Math.ceil(n / 4));
  const slots: Array<{ index: number; x: number; y: number }> = [];
  let i = 0;
  const pushSide = (
    count: number,
    at: (t: number) => { x: number; y: number },
  ) => {
    for (let k = 0; k < count && i < n; k += 1, i += 1) {
      const t = (k + 1) / (count + 1);
      slots.push({ index: i, ...at(t) });
    }
  };
  pushSide(perSide, (t) => ({ x: left + (right - left) * t, y: top }));
  pushSide(perSide, (t) => ({ x: right, y: top + (bottom - top) * t }));
  pushSide(perSide, (t) => ({ x: right - (right - left) * t, y: bottom }));
  pushSide(n - i, (t) => ({ x: left, y: bottom - (bottom - top) * t }));
  return slots;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function newItemId() {
  return crypto.randomUUID();
}

/** Default box for a furniture kind (ghost preview / makeItem). */
export function defaultItemSize(type: DeSeatingItemType): { w: number; h: number } {
  if (type === "zone") return { w: 220, h: 140 };
  if (type === "bride") return { w: 140, h: 56 };
  if (type === "head") return { w: 300, h: 64 };
  if (type === "round") return { w: 120, h: 120 };
  return { w: 160, h: 90 };
}

export function snapCoord(n: number, grid = 8) {
  return Math.round(n / grid) * grid;
}

export function makeItem(
  type: DeSeatingItemType,
  seats: number,
  label: string,
  x: number,
  y: number,
): DeSeatingItem {
  const { w, h } = defaultItemSize(type);
  // Bride table is always couple-only (2 seats).
  const seatCount = type === "zone" ? 0 : type === "bride" ? 2 : Math.max(0, seats);
  return {
    id: newItemId(),
    type,
    x,
    y,
    w,
    h,
    rotation: 0,
    label,
    seats: seatCount,
    skin: defaultSkinFor(type),
    assignments: Array.from({ length: seatCount }, () => null),
  };
}

export function resizeAssignments(item: DeSeatingItem, seats: number): DeSeatingItem {
  const next =
    item.type === "bride" ? 2 : item.type === "zone" ? 0 : Math.max(0, Math.min(40, seats));
  const assignments = Array.from({ length: next }, (_, i) => item.assignments[i] ?? null);
  return { ...item, seats: next, assignments };
}

const MIN_TABLE = 48;
const MAX_TABLE = 480;

/** Clamp table box; round tables stay square. */
export function clampSize(item: DeSeatingItem, w: number, h: number): { w: number; h: number } {
  let nextW = Math.max(MIN_TABLE, Math.min(MAX_TABLE, w));
  let nextH = Math.max(MIN_TABLE, Math.min(MAX_TABLE, h));
  if (item.type === "round") {
    const side = Math.max(nextW, nextH);
    return { w: side, h: side };
  }
  return { w: nextW, h: nextH };
}
