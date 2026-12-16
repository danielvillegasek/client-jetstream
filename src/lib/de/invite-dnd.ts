/** DnD MIME for palette → layers insert (InviteDocument JSON only). */
export const DE_COMPONENT_DND = "application/x-de-component";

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
  return isComponentDrag(types) ? "copy" : "move";
}
