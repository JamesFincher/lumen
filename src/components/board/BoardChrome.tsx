"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ALL_ORB_TYPES, ORB_META } from "@/lib/orbTypes";
import type { SearchFilter } from "@/components/canvas/LivingCanvas";

interface BoardMeta {
  name: string;
  description?: string;
  isDemo?: boolean;
}

interface Props {
  board: BoardMeta;
  orbCount: number;
  listening: boolean;
  listeningLabel?: string;
  onToggleListening: () => void;
  children: ReactNode;
  onSnapshot?: () => void;
  onShare?: () => void;
  onManualAdd?: (content: string) => void;
  search?: SearchFilter | null;
  onSearchChange?: (s: SearchFilter | null) => void;
  presenceCount?: number;
  rightSlot?: ReactNode;
}

/**
 * The contextual chrome around the living canvas (PRD §6 "minimal chrome").
 * A slim top bar (name, count, search, share, snapshot) and the floating,
 * pulsing Listen button. Everything else is the canvas.
 */
export function BoardChrome({
  board,
  orbCount,
  listening,
  listeningLabel = "Listen",
  onToggleListening,
  children,
  onSnapshot,
  onShare,
  onManualAdd,
  search,
  onSearchChange,
  presenceCount = 0,
  rightSlot,
}: Props) {
  const [showSearch, setShowSearch] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState("");

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden">
      {children}

      {/* Top bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-4">
        <div className="glass pointer-events-auto flex min-w-0 items-center gap-3 rounded-2xl px-4 py-2.5">
          <a
            href="/"
            title="Home"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:text-white"
          >
            <span className="relative flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-fuchsia-500/40 blur-[4px]" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-gradient-to-br from-indigo-300 via-fuchsia-400 to-purple-500" />
            </span>
          </a>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-white/90">{board.name}</h1>
              {board.isDemo && (
                <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-fuchsia-300">
                  demo
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-2 text-[11px] text-white/45">
              <span>{orbCount} orbs</span>
              {presenceCount > 0 && <span>· {presenceCount} here</span>}
              {listening && (
                <span className="flex items-center gap-1 text-fuchsia-300">
                  <span className="inline-block h-1.5 w-1.5 animate-pulseGlow rounded-full bg-fuchsia-400" />
                  listening
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="glass pointer-events-auto flex items-center gap-1 rounded-2xl p-1">
          <IconBtn
            label="Search"
            active={showSearch}
            onClick={() => setShowSearch((s) => !s)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </IconBtn>
          {onShare && (
            <IconBtn label="Share" onClick={onShare}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
              </svg>
            </IconBtn>
          )}
          {onSnapshot && (
            <IconBtn label="Snapshot" onClick={onSnapshot}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14.5 4h-5L8 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </IconBtn>
          )}
          {rightSlot}
        </div>
      </header>

      {/* Search panel */}
      {showSearch && onSearchChange && (
        <div className="absolute inset-x-0 top-[72px] z-30 flex justify-center px-4">
          <div className="glass w-full max-w-md rounded-2xl p-3">
            <input
              autoFocus
              value={search?.q ?? ""}
              onChange={(e) =>
                onSearchChange({ q: e.target.value, type: search?.type })
              }
              placeholder="Search ideas, keywords…"
              className="w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white/90 outline-none placeholder:text-white/30 focus:bg-white/[0.07]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              <FilterChip
                active={!search?.type}
                onClick={() => onSearchChange({ q: search?.q ?? "", type: undefined })}
              >
                All
              </FilterChip>
              {ALL_ORB_TYPES.filter((t) => t !== "pattern").map((t) => (
                <FilterChip
                  key={t}
                  active={search?.type === t}
                  color={ORB_META[t].color}
                  onClick={() => onSearchChange({ q: search?.q ?? "", type: t })}
                >
                  {ORB_META[t].icon} {ORB_META[t].label}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Manual add (FR-3.8) — type a thought, drop it as an orb */}
      {onManualAdd && (
        <div className="absolute bottom-6 left-4 z-30">
          {showAdd && (
            <div className="glass mb-2 w-64 rounded-2xl p-2.5">
              <textarea
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    onManualAdd(draft);
                    setDraft("");
                    setShowAdd(false);
                  }
                }}
                placeholder="Type a thought… (Enter to add)"
                rows={2}
                className="w-full resize-none rounded-xl bg-white/5 px-3 py-2 text-sm text-white/90 outline-none placeholder:text-white/30 focus:bg-white/[0.07]"
              />
            </div>
          )}
          <button
            onClick={() => setShowAdd((s) => !s)}
            className={cn(
              "glass-soft flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-white/80 transition hover:text-white",
              showAdd && "bg-white/10",
            )}
          >
            <span className="text-lg leading-none">＋</span>
            Thought
          </button>
        </div>
      )}

      {/* Floating Listen button (bottom center) */}
      <button
        onClick={onToggleListening}
        className={cn(
          "absolute bottom-6 left-1/2 z-30 -translate-x-1/2",
          "flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition",
          listening
            ? "glass bg-fuchsia-500/30 text-white"
            : "glass text-white/90 hover:bg-white/10",
        )}
        aria-pressed={listening}
      >
        <MicIcon active={listening} />
        {listening ? "Listening… tap to pause" : listeningLabel}
      </button>
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  active,
  label,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white",
        active && "bg-white/10 text-white",
      )}
    >
      {children}
    </button>
  );
}

function FilterChip({
  children,
  active,
  color,
  onClick,
}: {
  children: ReactNode;
  active?: boolean;
  color?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-1 text-xs transition",
        active
          ? "border-white/30 bg-white/15 text-white"
          : "border-white/10 text-white/55 hover:bg-white/5",
      )}
      style={active && color ? { borderColor: color, color } : undefined}
    >
      {children}
    </button>
  );
}

function MicIcon({ active }: { active: boolean }) {
  return (
    <span className="relative flex h-4 w-4 items-center justify-center">
      {active && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-fuchsia-400 opacity-60" />
      )}
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="relative"
      >
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 10v1a7 7 0 0 0 14 0v-1M12 19v3" />
      </svg>
    </span>
  );
}
