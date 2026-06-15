"use client";

interface Props {
  elapsedSec: number;
  interim: string;
  orbsThisSession: number;
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** The "Listening Active" banner visible to all participants (FR-3.6 / FR-3.12). */
export function ListeningBanner({ elapsedSec, interim, orbsThisSession }: Props) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[68px] z-20 flex justify-center px-4 sm:top-[80px]">
      <div className="glass flex max-w-2xl items-center gap-3 rounded-2xl px-4 py-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-fuchsia-300">
          <span className="inline-block h-2 w-2 animate-pulseGlow rounded-full bg-fuchsia-400" />
          Listening
        </span>
        <span className="font-mono text-xs text-white/70">{fmt(elapsedSec)}</span>
        {orbsThisSession > 0 && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/70">
            {orbsThisSession} orb{orbsThisSession === 1 ? "" : "s"}
          </span>
        )}
        {interim && (
          <span className="min-w-0 flex-1 truncate text-xs italic text-white/45">
            “{interim}”
          </span>
        )}
      </div>
    </div>
  );
}
