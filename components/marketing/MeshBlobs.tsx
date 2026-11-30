import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

const MESH_BLOBS: ReadonlyArray<CSSProperties> = [
  {
    backgroundImage:
      "radial-gradient(circle at 40% 40%, var(--mesh-mid), var(--mesh-deep) 70%)",
  },
  {
    backgroundImage:
      "radial-gradient(circle, var(--mesh-mid), var(--mesh-deep) 72%)",
  },
  {
    backgroundImage:
      "radial-gradient(circle, var(--mesh-lime), var(--mesh-mid) 65%)",
  },
];

/**
 * Opaque hero mesh backdrop (Direction C).
 *
 * The three decorative blobs are `absolute` and clipped by the parent frame,
 * so they can never paint over the catalog. Keep the parent `relative` with
 * `overflow: clip` (`.hero` / `.hero-compact`).
 */
export default function MeshBlobs({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "mesh pointer-events-none absolute inset-[-15%] z-0 opacity-70 blur-[64px]",
        className,
      )}
      aria-hidden="true"
    >
      <span
        style={MESH_BLOBS[0]}
        className="absolute top-[-6%] left-[52%] h-[38vw] w-[46vw] rounded-full opacity-70 blur-[30px]"
      />
      <span
        style={MESH_BLOBS[1]}
        className="absolute top-[34%] left-[-8%] size-[30vw] rounded-full opacity-55"
      />
      <span
        style={MESH_BLOBS[2]}
        className="absolute right-[2%] bottom-[-14%] size-[24vw] rounded-full opacity-40"
      />
    </div>
  );
}
