import React from "react";

/**
 * Atelier route announcement. Static band, real service copy only: the mockup's
 * drop claim and object tally are demo framing and never ship.
 */
export function AtelierAnnouncement() {
  return (
    <aside
      aria-label="Announcement"
      className="border-b border-line bg-panel text-ink-2 print:hidden"
    >
      <div className="shell flex min-h-9 items-center justify-between gap-4 text-[10px] font-medium tracking-[0.16em] uppercase max-[680px]:justify-center">
        <p className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block size-[5px] shrink-0 rounded-full bg-action"
          />
          Free shipping on every order
        </p>
        <p className="hidden text-muted-foreground min-[681px]:block">
          Carbon-neutral delivery
        </p>
      </div>
    </aside>
  );
}

export default AtelierAnnouncement;
