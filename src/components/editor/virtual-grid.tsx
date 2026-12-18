import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

type VirtualGridProps<T> = {
  items: T[];
  columns: number;
  rowHeight: number;
  gap?: number;
  scrollRef: RefObject<HTMLElement | null>;
  hasMore?: boolean;
  onLoadMore?: () => void;
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
};

/** Renders only the rows inside the scrollport, and asks for the next block near the end. */
export function VirtualGrid<T>({
  items,
  columns,
  rowHeight,
  gap = 8,
  scrollRef,
  hasMore = false,
  onLoadMore,
  getKey,
  renderItem,
}: VirtualGridProps<T>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ start: 0, end: 8 });
  const rowCount = Math.max(1, Math.ceil(items.length / columns));
  const stride = rowHeight + gap;

  useEffect(() => {
    const scroller = scrollRef.current;
    const host = hostRef.current;
    if (!scroller || !host) return;

    const update = () => {
      const hostTop =
        host.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      const viewTop = scroller.scrollTop;
      const viewBottom = viewTop + scroller.clientHeight;
      const start = Math.max(0, Math.floor((viewTop - hostTop) / stride) - 2);
      const end = Math.min(rowCount, Math.ceil((viewBottom - hostTop) / stride) + 2);
      setRange({ start, end: Math.max(start + 1, end) });
      if (hasMore && end >= rowCount - 1) onLoadMore?.();
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(host);
    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [hasMore, items.length, onLoadMore, rowCount, scrollRef, stride]);

  const start = Math.min(range.start, Math.max(0, rowCount - 1));
  const end = Math.min(rowCount, Math.max(range.end, start + 1));

  return (
    <div ref={hostRef} className="relative w-full" style={{ height: rowCount * stride - gap }}>
      {Array.from({ length: Math.max(0, end - start) }, (_, offset) => {
        const row = start + offset;
        const slice = items.slice(row * columns, row * columns + columns);
        return (
          <div
            key={row}
            className="absolute right-0 left-0 grid"
            style={{
              top: row * stride,
              height: rowHeight,
              gap,
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {slice.map((item) => (
              <div key={getKey(item)} className="h-full min-h-0 w-full min-w-0 overflow-hidden">
                {renderItem(item)}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
