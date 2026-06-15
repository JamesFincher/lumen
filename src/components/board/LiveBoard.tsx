"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { LivingCanvas, type SearchFilter } from "@/components/canvas/LivingCanvas";
import { BackgroundField } from "@/components/canvas/BackgroundField";
import { BoardChrome } from "./BoardChrome";
import { ListeningController } from "@/components/listening/ListeningController";
import { PatternToast } from "./PatternToast";
import { ShareDialog } from "./ShareDialog";
import { PLANS } from "@convex/lib/limits";
import { captureBoard } from "@/lib/snapshot";
import type { Orb, PatternDoc, PresenceDot } from "@/lib/types";

/**
 * The Convex-backed board. Same LivingCanvas as the demo, hydrated from live
 * queries, with real-time presence (focused-orb sync), search, snapshot, manual
 * add, and the full listening pipeline.
 */
export function LiveBoard({ boardId }: { boardId: string }) {
  const board = useQuery(api.boards.get, { boardId });
  const orbDocs = useQuery(api.orbs.list, { boardId });
  const patternDocs = useQuery(api.patterns.list, { boardId });
  const presenceDocs = useQuery(api.presence.list, { boardId });
  const me = useQuery(api.users.getMe, {});

  const saveOrb = useMutation(api.orbs.save);
  const dismissOrb = useMutation(api.orbs.dismiss);
  const connectOrbs = useMutation(api.orbs.connect);
  const addOrb = useMutation(api.orbs.add);
  const upsertPresence = useMutation(api.presence.upsert);
  const clearFocus = useMutation(api.presence.clearFocus);

  const [search, setSearch] = useState<SearchFilter | null>(null);
  const [listening, setListening] = useState(false);
  const [showLimit, setShowLimit] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const orbs: Orb[] = useMemo(() => (orbDocs ?? []).map(toOrb), [orbDocs]);
  const patterns: PatternDoc[] = useMemo(() => (patternDocs ?? []).map(toPattern), [patternDocs]);
  const presence: PresenceDot[] = useMemo(() => (presenceDocs ?? []).map(toPresence), [presenceDocs]);

  // Free-tier weekly listening budget remaining (Infinity when unlimited).
  const remainingSeconds = useMemo(() => {
    if (!me) return 0;
    const limits = PLANS[me.plan as keyof typeof PLANS] ?? PLANS.free;
    if (limits.maxListeningSecondsPerWeek === Infinity) return Infinity;
    const used = me.usageSecondsThisWeek ?? 0;
    return Math.max(0, limits.maxListeningSecondsPerWeek - used);
  }, [me]);

  const remoteFocusId = useMemo(() => {
    const other = presence.find((p) => p.focusedOrbId && p.userId !== me?.clerkId);
    return other?.focusedOrbId ?? null;
  }, [presence, me]);

  const onFocusOrb = useCallback(
    (id: string | null) => {
      if (id) upsertPresence({ boardId, focusedOrbId: id as any });
      else clearFocus({ boardId });
    },
    [boardId, upsertPresence, clearFocus],
  );

  const onCursorMove = useCallback(
    (x: number, y: number) => {
      upsertPresence({ boardId, cursor: { x, y } });
    },
    [boardId, upsertPresence],
  );

  const canShare = !!me && !!board && board.ownerId === me.clerkId;

  const onSnapshot = useCallback(async () => {
    await captureBoard({
      boardUrl: typeof window !== "undefined" ? window.location.href : "",
    });
  }, []);

  const onManualAdd = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      await addOrb({
        boardId: boardId as any,
        type: "idea",
        content: trimmed,
        keywords: [],
        source: "manual",
      });
    },
    [addOrb, boardId],
  );

  const boardMeta = board
    ? { name: board.name, description: board.description, isDemo: false }
    : { name: "Loading…", isDemo: false };

  // Board not found / inaccessible — graceful dead-end, not a crash.
  if (board === null) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-6">
        <BackgroundField />
        <div className="relative z-10 max-w-md text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-3xl">
            ✦
          </div>
          <h1 className="text-2xl font-semibold text-white">This board isn&apos;t here</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55">
            It may have been removed, or you may not have access to it. Your other
            boards are still glowing.
          </p>
          <a
            href="/dashboard"
            className="mt-6 inline-block rounded-full bg-fuchsia-500/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500"
          >
            Back to your boards
          </a>
        </div>
      </main>
    );
  }

  // Loading — quiet glow before the board resolves.
  if (board === undefined) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden">
        <BackgroundField />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="relative flex h-10 w-10">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-fuchsia-400 opacity-40" />
            <span className="relative inline-flex h-10 w-10 rounded-full bg-fuchsia-500/80" />
          </div>
          <p className="text-sm text-white/45">Opening the board…</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <BoardChrome
        board={boardMeta}
        orbCount={orbs.length}
        listening={listening}
        onToggleListening={() => {
          if (!listening && remainingSeconds <= 0) {
            setShowLimit(true);
            return;
          }
          setListening((l) => !l);
        }}
        search={search}
        onSearchChange={setSearch}
        presenceCount={presence.length}
        onSnapshot={onSnapshot}
        onManualAdd={onManualAdd}
        onShare={canShare ? () => setShowShare(true) : undefined}
      >
        <LivingCanvas
          orbs={orbs}
          patterns={patterns}
          presence={presence}
          listening={listening}
          search={search}
          onSaveOrb={(id) => saveOrb({ orbId: id as any })}
          onDismissOrb={(id) => dismissOrb({ orbId: id as any })}
          onConnectOrbs={(a, b) => connectOrbs({ a: a as any, b: b as any })}
          onFocusOrb={onFocusOrb}
          onCursorMove={onCursorMove}
          remoteFocusId={remoteFocusId}
        />

        {/* Empty state — nudge the first listen */}
        {orbs.length === 0 && !listening && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-2xl">
                ✦
              </div>
              <p className="text-base font-medium text-white/70">
                This canvas is waiting for your first thought
              </p>
              <p className="mt-1.5 text-sm text-white/40">
                Hit Listen below, or add a thought from the bottom-left.
              </p>
            </div>
          </div>
        )}
      </BoardChrome>

      <PatternToast boardId={boardId} />

      <ListeningController
        boardId={boardId}
        enabled={listening}
        onEnabledChange={setListening}
        participantCount={presence.length}
        remainingSeconds={remainingSeconds}
        onLimitReached={() => setShowLimit(true)}
      />

      {showLimit && <LimitUpsell onClose={() => setShowLimit(false)} />}

      <ShareDialog boardId={boardId} open={showShare} onClose={() => setShowShare(false)} />
    </>
  );
}

function LimitUpsell({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="glass animate-spawnIn relative w-full max-w-sm rounded-3xl p-6 text-center">
        <div className="mb-3 text-3xl">⏳</div>
        <h2 className="text-lg font-semibold text-white">That&apos;s your 3 hours this week</h2>
        <p className="mt-2 text-sm text-white/60">
          The free board listens for 3 hours a week. Go Pro for unlimited listening,
          pattern analysis, and weekly reports.
        </p>
        <a
          href="/upgrade"
          className="mt-5 block rounded-xl bg-fuchsia-500/90 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500"
        >
          Upgrade to Pro — $12.99/mo
        </a>
        <button
          onClick={onClose}
          className="mt-2 w-full py-2 text-xs text-white/50 hover:text-white/80"
        >
          Maybe later
        </button>
      </div>
    </div>
  );
}

function toOrb(d: any): Orb {
  return {
    _id: d._id as string,
    type: d.type,
    content: d.content,
    keywords: d.keywords ?? [],
    x: d.x ?? 0,
    y: d.y ?? 0,
    vx: d.vx ?? 0,
    vy: d.vy ?? 0,
    status: d.status ?? "active",
    connectedOrbIds: (d.connectedOrbIds ?? []).map(String),
    createdAt: d.createdAt ?? Date.now(),
    speakerLabel: d.speakerLabel,
    confidence: d.confidence,
    embedding: d.embedding,
    source: d.source,
    sessionId: d.sessionId ? String(d.sessionId) : undefined,
  };
}
function toPattern(d: any): PatternDoc {
  return {
    _id: d._id as string,
    orbIds: (d.orbIds ?? []).map(String),
    insightText: d.insightText,
    patternType: d.patternType,
    confidence: d.confidence,
    seenAt: d.seenAt,
    createdAt: d.createdAt,
  };
}
function toPresence(d: any): PresenceDot {
  return {
    _id: d._id as string,
    userId: d.userId,
    name: d.name,
    color: d.color,
    cursor: d.cursor,
    focusedOrbId: d.focusedOrbId ? String(d.focusedOrbId) : undefined,
  };
}
