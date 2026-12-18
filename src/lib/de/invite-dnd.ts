/** DnD MIME for palette → layers insert (InviteDocument JSON only). */
export const DE_COMPONENT_DND = "application/x-de-component";

/** DnD MIME for a shared catalog image. */
export const DE_SHARED_DND = "application/x-de-shared-resource";

export type SharedResourceDrag = {
  pid: string;
  title: string;
  media_pid: string;
  url: string;
};

export function writeSharedDrag(dt: DataTransfer, item: SharedResourceDrag) {
  const raw = JSON.stringify(item);
  dt.effectAllowed = "copyMove";
  dt.setData(DE_SHARED_DND, raw);
  dt.setData("text/plain", `shared:${raw}`);
}

export function readSharedDrag(dt: DataTransfer): SharedResourceDrag | null {
  const plain = dt.getData("text/plain");
  const raw = dt.getData(DE_SHARED_DND) || (plain.startsWith("shared:") ? plain.slice(7) : "");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SharedResourceDrag;
    if (!parsed?.media_pid || !parsed.url) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isSharedDrag(types: readonly string[]): boolean {
  return types.includes(DE_SHARED_DND);
}

/** DnD MIME for reordering existing blocks in Capas. */
export const DE_BLOCK_DND = "application/x-de-block";

/** True when the drag payload is a palette component (not a layers reorder). */
export function isComponentDrag(types: readonly string[]): boolean {
  return types.includes(DE_COMPONENT_DND);
}

/** True when the drag payload is a layers block reorder. */
export function isBlockDrag(types: readonly string[]): boolean {
  return types.includes(DE_BLOCK_DND);
}

/**
 * Match dropEffect to effectAllowed.
 * Mismatch (copy drag + move drop) → browser 🚫 cursor and drop rejected.
 */
export function dropEffectFor(types: readonly string[]): "copy" | "move" {
  return isComponentDrag(types) || isSharedDrag(types) ? "copy" : "move";
}
