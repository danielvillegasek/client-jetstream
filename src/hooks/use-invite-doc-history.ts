import { useCallback, useRef, useState } from "react";

import type { InviteDocument } from "@/lib/de/invite-document";

const DEFAULT_LIMIT = 40;

function cloneDoc(doc: InviteDocument): InviteDocument {
  return structuredClone(doc);
}

/**
 * Undo/redo stack for InviteDocument mutations (studio structured mode).
 * Call `record(before)` right before applying the next doc; undo/redo return
 * the snapshot to restore (caller applies via applyInviteDoc with skipHistory).
 */
export function useInviteDocHistory(limit = DEFAULT_LIMIT) {
  const pastRef = useRef<InviteDocument[]>([]);
  const futureRef = useRef<InviteDocument[]>([]);
  const [version, setVersion] = useState(0);

  const bump = useCallback(() => setVersion((n) => n + 1), []);

  const record = useCallback(
    (before: InviteDocument) => {
      pastRef.current = [...pastRef.current, cloneDoc(before)].slice(-limit);
      futureRef.current = [];
      bump();
    },
    [bump, limit],
  );

  const undo = useCallback(
    (current: InviteDocument | null): InviteDocument | null => {
      if (!current || pastRef.current.length === 0) return null;
      const prev = pastRef.current[pastRef.current.length - 1]!;
      pastRef.current = pastRef.current.slice(0, -1);
      futureRef.current = [...futureRef.current, cloneDoc(current)];
      bump();
      return prev;
    },
    [bump],
  );

  const redo = useCallback(
    (current: InviteDocument | null): InviteDocument | null => {
      if (!current || futureRef.current.length === 0) return null;
      const next = futureRef.current[futureRef.current.length - 1]!;
      futureRef.current = futureRef.current.slice(0, -1);
      pastRef.current = [...pastRef.current, cloneDoc(current)];
      bump();
      return next;
    },
    [bump],
  );

  const clear = useCallback(() => {
    pastRef.current = [];
    futureRef.current = [];
    bump();
  }, [bump]);

  return {
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    /** Bumps when stack changes — useful as effect dep. */
    version,
    record,
    undo,
    redo,
    clear,
  };
}

/** True when the event target is a field that owns typing / native undo. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}
