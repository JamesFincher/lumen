"use client";

import type { Connection } from "@/lib/types";

/**
 * SVG layer of glowing connection lines (pattern + manual). Rendered in world
 * space inside the transformed world container; the force simulation updates
 * each line's endpoints imperatively each tick via registerLine.
 */
export function ConnectionLines({
  connections,
  registerLine,
}: {
  connections: Connection[];
  registerLine: (id: string) => (el: SVGLineElement | null) => void;
}) {
  return (
    <svg
      className="pointer-events-none absolute left-0 top-0 overflow-visible"
      style={{ width: 1, height: 1 }}
      aria-hidden
    >
      {connections.map((c) => (
        <line
          key={c.id}
          ref={registerLine(c.id)}
          className={c.kind === "pattern" ? "conn-line" : "conn-line"}
          stroke={c.kind === "pattern" ? "rgba(168,85,247,0.5)" : "rgba(196,181,253,0.35)"}
          strokeWidth={c.kind === "pattern" ? 1.4 : 1}
          x1={0}
          y1={0}
          x2={0}
          y2={0}
        />
      ))}
    </svg>
  );
}
