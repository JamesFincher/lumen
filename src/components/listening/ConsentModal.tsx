"use client";

import { useEffect } from "react";

interface Props {
  open: boolean;
  participantCount: number;
  onAccept: () => void;
  onDecline: () => void;
}

/**
 * First-listen consent (FR-3.6). Friendly, not a legal waiver — everyone on the
 * board sees the "Listening Active" banner once accepted. Audio is never stored;
 * only extracted orbs persist.
 */
export function ConsentModal({ open, participantCount, onAccept, onDecline }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDecline();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onDecline]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onDecline} />
      <div className="glass animate-spawnIn relative w-full max-w-md rounded-3xl p-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-500/20 text-2xl">
          🎙️
        </div>
        <h2 className="text-xl font-semibold text-white">Lumen wants to listen</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/65">
          Lumen will transcribe this conversation and extract the ideas, questions,
          and decisions into orbs. <span className="text-white/90">Audio is never
          stored</span> — only the extracted insights are saved.
        </p>
        {participantCount > 1 && (
          <p className="mt-3 rounded-xl bg-fuchsia-500/10 px-3 py-2 text-xs text-fuchsia-200">
            {participantCount} people are on this board. Everyone will see a
            &ldquo;Listening active&rdquo; indicator. Make sure everyone&apos;s okay with that.
          </p>
        )}
        <div className="mt-6 flex gap-3">
          <button
            onClick={onDecline}
            className="flex-1 rounded-xl border border-white/10 py-3 text-sm text-white/70 transition hover:bg-white/5"
          >
            Not now
          </button>
          <button
            onClick={onAccept}
            className="flex-1 rounded-xl bg-fuchsia-500/90 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500"
          >
            Start listening
          </button>
        </div>
      </div>
    </div>
  );
}
