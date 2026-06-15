"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";

/**
 * The "board grew overnight" moment (FR-5.5 / FR-5.8). When a board has unseen
 * patterns, this slides in with the insight and an animated connection drawn
 * between the linked orbs on the canvas behind it.
 */
export function PatternToast({ boardId }: { boardId: string }) {
  const unseen = useQuery(api.patterns.listUnseen, { boardId });
  const markSeen = useMutation(api.patterns.markSeenPublic);
  const [idx, setIdx] = useState(0);

  if (!unseen || unseen.length === 0) return null;
  const current = unseen[Math.min(idx, unseen.length - 1)];

  const dismiss = async () => {
    if (idx < unseen.length - 1) {
      setIdx((i) => i + 1);
      return;
    }
    await markSeen({ boardId: boardId as any });
  };

  return (
    <div className="pointer-events-none absolute right-4 top-[68px] z-30 flex w-[min(92vw,22rem)] justify-end sm:top-[80px]">
      <div className="glass animate-spawnIn pointer-events-auto rounded-2xl border border-fuchsia-400/30 p-4 shadow-[0_0_40px_rgba(168,85,247,0.25)]">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-lg">🔮</span>
          <span className="text-xs font-semibold uppercase tracking-wide text-fuchsia-300">
            Lumen found {unseen.length} connection{unseen.length === 1 ? "" : "s"}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-white/85">{current.insightText}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[11px] text-white/35">
            {idx + 1} / {unseen.length}
          </span>
          <button
            onClick={dismiss}
            className="rounded-full bg-fuchsia-500/20 px-3 py-1 text-xs font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/30"
          >
            {idx < unseen.length - 1 ? "Next →" : "Got it"}
          </button>
        </div>
      </div>
    </div>
  );
}
