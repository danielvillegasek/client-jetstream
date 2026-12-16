import type { InviteBlock } from "@/lib/de/invite-document";

/** Where a block lands in the screen tree (root = parentId null). */
export type BlockDropTarget = {
  parentId: string | null;
  index: number;
};

export type BlockLocation = {
  block: InviteBlock;
  parentId: string | null;
  index: number;
  siblings: InviteBlock[];
};

/** Depth-first find. */
export function findBlockLocation(
  blocks: InviteBlock[],
  blockId: string,
  parentId: string | null = null,
): BlockLocation | null {
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]!;
    if (block.id === blockId) {
      return { block, parentId, index: i, siblings: blocks };
    }
    if (block.children?.length) {
      const hit = findBlockLocation(block.children, blockId, block.id);
      if (hit) return hit;
    }
  }
  return null;
}

/** Flat list (root + nested) for lookups. */
export function flattenBlocks(blocks: InviteBlock[]): InviteBlock[] {
  const out: InviteBlock[] = [];
  for (const b of blocks) {
    out.push(b);
    if (b.children?.length) out.push(...flattenBlocks(b.children));
  }
  return out;
}

export function countBlocksDeep(blocks: InviteBlock[]): number {
  return flattenBlocks(blocks).length;
}

function mapAtParent(
  blocks: InviteBlock[],
  parentId: string | null,
  mapFn: (siblings: InviteBlock[]) => InviteBlock[],
): InviteBlock[] {
  if (parentId == null) return mapFn(blocks);
  return blocks.map((b) => {
    if (b.id === parentId) {
      return { ...b, children: mapFn(b.children ?? []) };
    }
    if (b.children?.length) {
      return { ...b, children: mapAtParent(b.children, parentId, mapFn) };
    }
    return b;
  });
}

/** Remove by id anywhere in the tree. Returns removed block + new tree. */
export function extractBlock(
  blocks: InviteBlock[],
  blockId: string,
): { blocks: InviteBlock[]; extracted: InviteBlock | null } {
  let extracted: InviteBlock | null = null;

  function walk(list: InviteBlock[]): InviteBlock[] {
    const next: InviteBlock[] = [];
    for (const b of list) {
      if (b.id === blockId) {
        extracted = b;
        continue;
      }
      if (b.children?.length) {
        next.push({ ...b, children: walk(b.children) });
      } else {
        next.push(b);
      }
    }
    return next;
  }

  return { blocks: walk(blocks), extracted };
}

export function removeBlockById(blocks: InviteBlock[], blockId: string): InviteBlock[] {
  return extractBlock(blocks, blockId).blocks;
}

export function insertBlockAt(
  blocks: InviteBlock[],
  target: BlockDropTarget,
  block: InviteBlock,
): InviteBlock[] {
  const parent =
    target.parentId == null
      ? null
      : findBlockLocation(blocks, target.parentId)?.block ?? null;
  if (target.parentId != null && (!parent || parent.type !== "container")) {
    return blocks;
  }
  // v1: no container inside container
  if (target.parentId != null && block.type === "container") {
    return blocks;
  }
  return mapAtParent(blocks, target.parentId, (siblings) => {
    const idx = Math.max(0, Math.min(target.index, siblings.length));
    const next = [...siblings];
    next.splice(idx, 0, block);
    return next;
  });
}

/** True if `maybeAncestorId` is the block or an ancestor of `blockId`. */
export function isAncestorOf(
  blocks: InviteBlock[],
  maybeAncestorId: string,
  blockId: string,
): boolean {
  if (maybeAncestorId === blockId) return true;
  const loc = findBlockLocation(blocks, blockId);
  let pid = loc?.parentId ?? null;
  while (pid) {
    if (pid === maybeAncestorId) return true;
    pid = findBlockLocation(blocks, pid)?.parentId ?? null;
  }
  return false;
}

/**
 * Move block to a new parent/index. No-ops if dropping into self/descendant
 * or nesting a container inside a container.
 */
export function moveBlockInTree(
  blocks: InviteBlock[],
  blockId: string,
  target: BlockDropTarget,
): InviteBlock[] {
  if (target.parentId != null && isAncestorOf(blocks, blockId, target.parentId)) {
    return blocks;
  }
  const { blocks: without, extracted } = extractBlock(blocks, blockId);
  if (!extracted) return blocks;
  if (target.parentId != null && extracted.type === "container") {
    return blocks;
  }

  // Adjust index when moving within the same parent and from < to.
  let index = target.index;
  const from = findBlockLocation(blocks, blockId);
  if (from && from.parentId === target.parentId && from.index < target.index) {
    index = Math.max(0, target.index - 1);
  }

  return insertBlockAt(without, { parentId: target.parentId, index }, extracted);
}

/** Swap with neighbor among siblings (−1 / +1). */
export function reorderBlockInTree(
  blocks: InviteBlock[],
  blockId: string,
  dir: -1 | 1,
): InviteBlock[] {
  const loc = findBlockLocation(blocks, blockId);
  if (!loc) return blocks;
  const j = loc.index + dir;
  if (j < 0 || j >= loc.siblings.length) return blocks;
  return mapAtParent(blocks, loc.parentId, (siblings) => {
    const next = [...siblings];
    const tmp = next[loc.index]!;
    next[loc.index] = next[j]!;
    next[j] = tmp;
    return next;
  });
}

/** Patch one block by id (shallow merge on that node). */
export function patchBlockById(
  blocks: InviteBlock[],
  blockId: string,
  patch: Partial<InviteBlock>,
): InviteBlock[] {
  return blocks.map((b) => {
    if (b.id === blockId) {
      const next = { ...b, ...patch };
      if (patch.children === undefined && b.children) next.children = b.children;
      return next;
    }
    if (b.children?.length) {
      return { ...b, children: patchBlockById(b.children, blockId, patch) };
    }
    return b;
  });
}

/** Deep clone with fresh ids (for duplicate). */
export function cloneBlockTree(block: InviteBlock): InviteBlock {
  const id = `${block.type}-${crypto.randomUUID().slice(0, 8)}`;
  return {
    ...structuredClone(block),
    id,
    children: block.children?.map(cloneBlockTree),
  };
}
