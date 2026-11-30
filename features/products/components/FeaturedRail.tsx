"use client";

import { useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Drag-to-scroll snap rail for the featured row.
 *
 * Touch uses native scrolling; mouse/pen drags track 1:1 (`scrollLeft =
 * start - dx`) past a 6px threshold, then release settles via
 * `snap-proximity` — never fighting the pointer. A click that follows a real
 * drag is swallowed so cards don't navigate by accident. Keyboard and
 * assistive-tech users are unaffected: focus scrolling and list semantics
 * stay native, and no smooth animation runs (safe under reduced motion).
 */
export default function FeaturedRail({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false });

  const onPointerDown = (event: ReactPointerEvent<HTMLUListElement>) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    drag.current = {
      active: true,
      startX: event.clientX,
      startScroll: track.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLUListElement>) => {
    const track = trackRef.current;
    const state = drag.current;
    if (!state.active || !track) return;
    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) < 6) return;
    state.moved = true;
    track.dataset.dragging = "";
    track.scrollLeft = state.startScroll - dx;
  };

  const endDrag = () => {
    const track = trackRef.current;
    drag.current.active = false;
    track?.removeAttribute("data-dragging");
  };

  const onClickCapture = (event: ReactMouseEvent<HTMLUListElement>) => {
    if (drag.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.moved = false;
    }
  };

  return (
    <ul
      ref={trackRef}
      role="list"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
      onClickCapture={onClickCapture}
      className={cn(
        "no-scrollbar mt-6 flex cursor-grab snap-x snap-proximity gap-4 overflow-x-auto pb-2",
        "touch-pan-x active:cursor-grabbing data-dragging:cursor-grabbing data-dragging:snap-none",
      )}
    >
      {children}
    </ul>
  );
}
