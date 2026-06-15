"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Connection, Orb, PatternDoc, PresenceDot } from "@/lib/types";
import { useForceSimulation } from "./useForceSimulation";
import { usePanZoom } from "./usePanZoom";
import { BackgroundField } from "./BackgroundField";
import { ConnectionLines } from "./ConnectionLines";
import { Orb as OrbEl } from "@/components/orbs/Orb";
import { OrbCard } from "@/components/orbs/OrbCard";
import { ORB_META } from "@/lib/orbTypes";
import { cn, similarityBetween } from "@/lib/utils";

export interface SearchFilter {
  q: string;
  type?: string;
}

export interface LivingCanvasProps {
  orbs: Orb[];
  patterns?: PatternDoc[];
  presence?: PresenceDot[];
  listening?: boolean;
  search?: SearchFilter | null;
  onSaveOrb?: (id: string) => void;
  onDismissOrb?: (id: string) => void;
  onConnectOrbs?: (a: string, b: string) => void;
  onFocusOrb?: (id: string | null) => void;
  onSettlePositions?: (positions: { id: string; x: number; y: number }[]) => void;
  onCursorMove?: (worldX: number, worldY: number) => void;
  /** Focused orb id coming from another participant (synced). */
  remoteFocusId?: string | null;
}

/**
 * THE LIVING CANVAS (PRD §4.6 / §6). The core visual experience. Purely
 * presentational + interactive: it takes orbs/patterns as props and emits
 * intents (save, dismiss, connect, focus). The same canvas powers the dummy-data
 * demo and the live Convex board.
 */
export function LivingCanvas({
  orbs,
  patterns,
  presence,
  listening,
  search,
  onSaveOrb,
  onDismissOrb,
  onConnectOrbs,
  onFocusOrb,
  onSettlePositions,
  onCursorMove,
  remoteFocusId,
}: LivingCanvasProps) {
  const worldRef = useRef<HTMLDivElement>(null);
  const { containerRef, recenter, zoomBy, zoomPct, fitToBounds } = usePanZoom(
    worldRef,
    onCursorMove,
  );

  const connectionsRef = useRef<Connection[]>([]);
  const connections = useMemo(() => buildConnections(orbs, patterns), [orbs, patterns]);
  useEffect(() => {
    connectionsRef.current = connections;
  }, [connections]);

  const { syncOrbs, syncConnections, reheat, registerOrb, registerLine, getBounds } =
    useForceSimulation({
      connectionsRef,
      onSettle: onSettlePositions,
    });

  // Fit the whole constellation in view: once on load (after the sim settles)
  // and on demand from the recenter control.
  const fitNow = useCallback(() => {
    const b = getBounds();
    if (b) fitToBounds(b);
    else recenter();
  }, [getBounds, fitToBounds, recenter]);

  useEffect(() => {
    const t = setTimeout(() => {
      const b = getBounds();
      if (b) fitToBounds(b);
    }, 1300);
    return () => clearTimeout(t);
  }, [getBounds, fitToBounds]);

  useEffect(() => {
    syncOrbs(orbs);
  }, [orbs, syncOrbs]);

  useEffect(() => {
    syncConnections();
  }, [connections, syncConnections]);

  // ---- interaction state ----
  const [activeId, setActiveId] = useState<string | null>(null); // open card
  const [myFocusId, setMyFocusId] = useState<string | null>(null);
  const [connectMode, setConnectMode] = useState(false);

  const focusId = myFocusId ?? remoteFocusId ?? null;
  const active = orbs.find((o) => o._id === activeId) ?? null;

  // Search match set.
  const matches = useMemo(() => {
    if (!search || (!search.q && !search.type)) return null;
    const q = search.q.trim().toLowerCase();
    const set = new Set<string>();
    for (const o of orbs) {
      if (search.type && o.type !== search.type) continue;
      if (!q) {
        set.add(o._id);
        continue;
      }
      if (
        o.content.toLowerCase().includes(q) ||
        o.keywords.some((k) => k.toLowerCase().includes(q))
      )
        set.add(o._id);
    }
    return set;
  }, [search, orbs]);

  const related = useMemo(() => {
    if (!active) return [];
    return orbs
      .filter((o) => o._id !== active._id)
      .map((o) => ({ o, sim: similarityBetween(active, o) }))
      .filter((x) => x.sim > 0.2 || active.connectedOrbIds.includes(x.o._id))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 6)
      .map((x) => x.o);
  }, [active, orbs]);

  const activate = useCallback(
    (orb: Orb) => {
      if (connectMode && activeId && onConnectOrbs) {
        onConnectOrbs(activeId, orb._id);
        setConnectMode(false);
        setActiveId(null);
        reheat();
        return;
      }
      setActiveId(orb._id);
    },
    [connectMode, activeId, onConnectOrbs, reheat],
  );

  const focus = useCallback(
    (id: string | null) => {
      setMyFocusId((cur) => {
        const next = cur === id ? null : id;
        onFocusOrb?.(next);
        return next;
      });
      reheat(0.4);
    },
    [onFocusOrb, reheat],
  );

  const save = useCallback(
    (id: string) => {
      onSaveOrb?.(id);
      setActiveId(null);
    },
    [onSaveOrb],
  );

  const dismiss = useCallback(
    (id: string) => {
      onDismissOrb?.(id);
      setActiveId(null);
      if (myFocusId === id) setMyFocusId(null);
    },
    [onDismissOrb, myFocusId],
  );

  return (
    <div
      ref={containerRef}
      data-lumen-canvas
      className={cn(
        "relative h-[100dvh] w-full touch-none select-none overflow-hidden",
        listening && "listening-aura",
      )}
    >
      <BackgroundField />

      {/* World layer (panned + zoomed) */}
      <div ref={worldRef} className="absolute left-0 top-0">
        <ConnectionLines connections={connections} registerLine={registerLine} />
        {orbs.map((o) => {
          const isActive = o._id === activeId;
          const isMyFocus = o._id === myFocusId;
          const dimmed =
            (!!myFocusId && !isMyFocus) || (!!matches && !matches.has(o._id));
          return (
            <OrbEl
              key={o._id}
              orb={o}
              focused={isMyFocus}
              dimmed={dimmed || false}
              highlighted={!!matches?.has(o._id)}
              connectSource={connectMode && o._id === activeId}
              connectTarget={connectMode && o._id !== activeId}
              registerEl={registerOrb}
              onActivate={activate}
            />
          );
        })}
        {/* Presence cursors */}
        {presence?.map((p) => (p.cursor ? <PresenceCursor key={p._id} dot={p} /> : null))}
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-5 right-4 z-20 flex flex-col items-center gap-1.5">
        <ZoomBtn title="Zoom in" onClick={() => zoomBy(1.25)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </ZoomBtn>
        <ZoomBtn title="Zoom out" onClick={() => zoomBy(0.8)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M5 12h14" />
          </svg>
        </ZoomBtn>
        <ZoomBtn title="Fit to view" onClick={fitNow}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4" />
          </svg>
        </ZoomBtn>
        <span className="mt-1 font-mono text-[10px] text-white/40">{zoomPct}%</span>
      </div>

      {/* Legend (subtle, dismissible-ish) */}
      <div className="pointer-events-none absolute bottom-5 left-4 z-20 hidden flex-wrap gap-x-3 gap-y-1 sm:flex">
        {(["idea", "actionable", "question", "inspiration", "decision", "pattern"] as const).map(
          (t) => (
            <span key={t} className="flex items-center gap-1.5 text-[11px] text-white/45">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: ORB_META[t].color }}
              />
              {ORB_META[t].label}
            </span>
          ),
        )}
      </div>

      {/* Expanded orb card */}
      {active && (
        <OrbCard
          orb={active}
          related={related}
          focused={myFocusId === active._id}
          connectMode={connectMode}
          onActivateRelated={(o) => setActiveId(o._id)}
          onClose={() => {
            setActiveId(null);
            setConnectMode(false);
          }}
          onFocus={() => focus(active._id)}
          onSave={() => save(active._id)}
          onDismiss={() => dismiss(active._id)}
          onConnect={() => setConnectMode((c) => !c)}
        />
      )}
    </div>
  );
}

function ZoomBtn({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      className="glass-soft flex h-9 w-9 items-center justify-center rounded-xl text-white/80 transition hover:bg-white/10 hover:text-white active:scale-95"
    >
      {children}
    </button>
  );
}

function PresenceCursor({ dot }: { dot: PresenceDot }) {
  if (!dot.cursor) return null;
  return (
    <div
      className="pointer-events-none absolute left-0 top-0"
      style={{
        transform: `translate3d(${dot.cursor.x}px, ${dot.cursor.y}px, 0)`,
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill={dot.color ?? "#a855f7"}>
        <path d="M5 3l14 9-6 1-3 6z" />
      </svg>
      <span
        className="ml-1 inline-block rounded px-1 text-[10px] text-white/80"
        style={{ backgroundColor: dot.color ?? "#a855f7" }}
      >
        {dot.name ?? "guest"}
      </span>
    </div>
  );
}

/** Derive the connection set from orb links + patterns. */
function buildConnections(orbs: Orb[], patterns?: PatternDoc[]): Connection[] {
  const map = new Map<string, Connection>();
  const byId = new Map(orbs.map((o) => [o._id, o]));
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  for (const o of orbs) {
    for (const cid of o.connectedOrbIds) {
      if (!byId.has(cid)) continue;
      const k = key(o._id, cid);
      if (!map.has(k)) {
        const isPattern = o.type === "pattern" || byId.get(cid)?.type === "pattern";
        map.set(k, { id: k, source: o._id, target: cid, kind: isPattern ? "pattern" : "manual" });
      }
    }
  }
  if (patterns) {
    for (const p of patterns) {
      for (let i = 0; i < p.orbIds.length; i++) {
        for (let j = i + 1; j < p.orbIds.length; j++) {
          const a = p.orbIds[i];
          const b = p.orbIds[j];
          if (!byId.has(a) || !byId.has(b)) continue;
          const k = key(a, b);
          if (!map.has(k)) map.set(k, { id: k, source: a, target: b, kind: "pattern" });
        }
      }
    }
  }
  return Array.from(map.values());
}
