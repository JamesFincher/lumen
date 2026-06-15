"use client";

import { useEffect } from "react";
import type { Orb } from "@/lib/types";
import { ORB_META, formatRelative } from "@/lib/orbTypes";
import { cn } from "@/lib/utils";

interface Props {
  orb: Orb;
  related: Orb[];
  focused: boolean;
  connectMode: boolean;
  onActivateRelated: (orb: Orb) => void;
  onClose: () => void;
  onFocus: () => void;
  onSave: () => void;
  onDismiss: () => void;
  onConnect: () => void;
}

/** Expanded orb card — full text, metadata, related orbs, and the four actions. */
export function OrbCard({
  orb,
  related,
  focused,
  connectMode,
  onActivateRelated,
  onClose,
  onFocus,
  onSave,
  onDismiss,
  onConnect,
}: Props) {
  const meta = ORB_META[orb.type];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <div
        className="glass animate-spawnIn relative w-full max-w-md rounded-3xl p-6"
        style={{ "--orb-color": meta.color } as React.CSSProperties}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between">
          <span
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide"
            style={{
              color: meta.color,
              backgroundColor: `rgba(${meta.glow},0.14)`,
              border: `1px solid rgba(${meta.glow},0.3)`,
            }}
          >
            <span>{meta.icon}</span>
            {meta.label}
          </span>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-white/50 transition hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Full content */}
        <p className="text-lg leading-relaxed text-white/95">{orb.content}</p>

        {/* Metadata */}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/55">
          {orb.speakerLabel && <span>🎙️ {orb.speakerLabel}</span>}
          <span>🕒 {formatRelative(orb.createdAt)}</span>
          {orb.source === "voice" && <span>📡 captured</span>}
          {orb.source === "manual" && <span>✍️ manual</span>}
        </div>

        {orb.keywords.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {orb.keywords.slice(0, 8).map((k) => (
              <span
                key={k}
                className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/60"
              >
                #{k}
              </span>
            ))}
          </div>
        )}

        {/* Related orbs */}
        {related.length > 0 && (
          <div className="mt-5 border-t border-white/10 pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/40">
              Related
            </p>
            <div className="flex flex-col gap-1.5">
              {related.slice(0, 4).map((r) => {
                const rm = ORB_META[r.type];
                return (
                  <button
                    key={r._id}
                    onClick={() => onActivateRelated(r)}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm text-white/75 transition hover:bg-white/5"
                  >
                    <span style={{ color: rm.color }}>{rm.icon}</span>
                    <span className="line-clamp-1">{r.content}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 grid grid-cols-4 gap-2">
          <ActionBtn label="Focus" icon="🎯" active={focused} onClick={onFocus} />
          <ActionBtn
            label="Save"
            icon="⭐"
            active={orb.status === "saved"}
            onClick={onSave}
          />
          <ActionBtn label="Connect" icon="🔗" active={connectMode} onClick={onConnect} />
          <ActionBtn label="Dismiss" icon="✕" onClick={onDismiss} danger />
        </div>

        {connectMode && (
          <p className="mt-3 text-center text-xs text-fuchsia-300">
            Tap another orb to link them · Esc to cancel
          </p>
        )}
      </div>
    </div>
  );
}

function ActionBtn({
  label,
  icon,
  onClick,
  active,
  danger,
}: {
  label: string;
  icon: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 rounded-xl border border-white/10 py-2.5 text-xs transition",
        danger
          ? "text-rose-300 hover:border-rose-400/40 hover:bg-rose-500/10"
          : "text-white/80 hover:border-white/20 hover:bg-white/10",
        active && "border-fuchsia-400/50 bg-fuchsia-500/15 text-white",
      )}
    >
      <span className="text-base">{icon}</span>
      {label}
    </button>
  );
}
