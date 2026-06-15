"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import type { Orb as OrbT } from "@/lib/types";
import { ORB_META, truncate, formatRelative } from "@/lib/orbTypes";
import { cn } from "@/lib/utils";

interface Props {
  orb: OrbT;
  focused: boolean;
  dimmed: boolean;
  highlighted: boolean;
  connectSource: boolean;
  connectTarget: boolean;
  registerEl: (id: string) => (el: HTMLElement | null) => void;
  onActivate: (orb: OrbT) => void;
}

/**
 * A single living orb. The force simulation owns its `transform` (written each
 * tick); React only controls content + classes. Initial position is painted in
 * a layout effect so orbs never flash at the world origin.
 *
 * Structure (three nested layers, each with one job):
 *  1. Outer  — the sim positions this node via `transform` every tick.
 *  2. Middle — one-shot spawn animation (scale + fade in), runs once.
 *  3. Inner  — the breathing/glow pulse + hover, loops independently.
 * Keeping these separate means no animation ever fights the sim's transform.
 */
export function Orb({
  orb,
  focused,
  dimmed,
  highlighted,
  connectSource,
  connectTarget,
  registerEl,
  onActivate,
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const meta = ORB_META[orb.type];
  const isPattern = orb.type === "pattern";

  // Paint the initial transform before the browser paints (no flash), then the
  // simulation takes over each tick.
  useLayoutEffect(() => {
    if (ref.current) {
      ref.current.style.transform = `translate3d(${orb.x}px, ${orb.y}px, 0) translate(-50%, -50%)`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Merge the sim's callback ref with the local ref (stable per orb).
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      ref.current = el;
      registerEl(orb._id)(el);
    },
    [orb._id, registerEl],
  );

  return (
    <div
      ref={setRef}
      onClick={() => onActivate(orb)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate(orb);
        }
      }}
      className={cn(
        "orb-node group absolute left-0 top-0 cursor-pointer select-none outline-none",
        "transition-opacity duration-500 will-change-transform",
        dimmed && !focused && "opacity-20",
        connectTarget && "ring-2 ring-white/70",
      )}
      style={
        {
          width: isPattern ? 132 : 116,
          "--orb-color": meta.color,
        } as React.CSSProperties
      }
      role="button"
      tabIndex={0}
      aria-label={`${meta.label}: ${truncate(orb.content, 4)}`}
    >
      {/* Layer 2: one-shot spawn-in */}
      <div className="animate-spawnIn">
        {/* Layer 3: breathing body + glow */}
        <div
          className={cn(
            "orb-body orb-glow relative flex items-center justify-center rounded-full px-4 text-center",
            isPattern ? "min-h-[132px] animate-pulseGlow" : "min-h-[116px] animate-breathe",
            "transition-transform duration-300 group-hover:scale-105",
            focused && "!animate-none scale-110 ring-2 ring-white/80",
            highlighted && "ring-2 ring-amber-300",
            connectSource && "ring-2 ring-fuchsia-300",
          )}
        >
          <div className="pointer-events-none flex flex-col items-center gap-1 px-1">
            {isPattern && (
              <span className="text-xl leading-none drop-shadow">{meta.icon}</span>
            )}
            <span
              className={cn(
                "font-medium leading-snug text-white/90",
                isPattern ? "text-sm" : "text-[13px]",
              )}
            >
              {truncate(orb.content, isPattern ? 10 : 7)}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-white/45">
              <span
                className="inline-block h-1 w-1 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              {formatRelative(orb.createdAt)}
              {orb.speakerLabel ? ` · ${orb.speakerLabel}` : ""}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
