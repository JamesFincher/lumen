"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { LivingCanvas } from "@/components/canvas/LivingCanvas";
import { BackgroundField } from "@/components/canvas/BackgroundField";
import { isLive } from "@/lib/runtime";
import type { Orb, PatternDoc } from "@/lib/types";

/**
 * Read-only guest view (no signup). Anyone with a share link explores the
 * constellation live; a soft CTA invites them to create their own board.
 * In demo mode (no Convex) it degrades to a notice rather than crashing.
 */
export function GuestBoard({ token }: { token: string }) {
  if (!isLive) return <GuestNotice />;
  return <GuestBoardInner token={token} />;
}

function GuestBoardInner({ token }: { token: string }) {
  const data = useQuery(api.sharing.guestView, { token });

  const orbs: Orb[] = useMemo(
    () => (data?.orbs ?? []).map((d: any) => ({
      _id: d._id as string,
      type: d.type,
      content: d.content,
      keywords: d.keywords ?? [],
      x: d.x ?? 0,
      y: d.y ?? 0,
      vx: 0,
      vy: 0,
      status: "active",
      connectedOrbIds: (d.connectedOrbIds ?? []).map(String),
      createdAt: d.createdAt ?? Date.now(),
      speakerLabel: d.speakerLabel,
      confidence: d.confidence,
    })),
    [data],
  );
  const patterns: PatternDoc[] = useMemo(
    () => (data?.patterns ?? []).map((d: any) => ({
      _id: d._id as string,
      orbIds: (d.orbIds ?? []).map(String),
      insightText: d.insightText,
      patternType: d.patternType,
      confidence: d.confidence,
      createdAt: d.createdAt,
    })),
    [data],
  );

  if (data === undefined) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden">
        <BackgroundField />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="relative flex h-10 w-10">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-fuchsia-400 opacity-40" />
            <span className="relative inline-flex h-10 w-10 rounded-full bg-fuchsia-500/80" />
          </div>
          <p className="text-sm text-white/45">Opening the constellation…</p>
        </div>
      </main>
    );
  }
  if (data === null) {
    return (
      <main className="relative min-h-[100dvh]">
        <BackgroundField />
        <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center gap-3 px-6 text-center">
          <h1 className="text-2xl font-semibold text-white">This link has expired</h1>
          <p className="text-sm text-white/50">Ask the board owner for a fresh share link.</p>
          <Link href="/" className="mt-2 text-fuchsia-300 hover:underline">
            Discover Lumen →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden">
      <LivingCanvas orbs={orbs} patterns={patterns} />

      {/* Guest banner + CTA */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center p-3 sm:p-4">
        <div className="glass pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-2.5">
          <div>
            <p className="text-sm font-semibold text-white/90">{data.board.name}</p>
            <p className="text-[11px] text-white/45">
              {data.role === "viewer" ? "Read-only guest view" : "Participant view"} · {orbs.length} orbs
            </p>
          </div>
          <Link
            href="/"
            className="ml-2 rounded-full bg-fuchsia-500/90 px-4 py-2 text-xs font-semibold text-white transition hover:bg-fuchsia-500"
          >
            Create your own
          </Link>
        </div>
      </div>
    </div>
  );
}

function GuestNotice() {
  return (
    <main className="relative min-h-[100dvh]">
      <BackgroundField />
      <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-3xl">
          ✦
        </div>
        <h1 className="text-3xl font-semibold text-white">A shared constellation lives here</h1>
        <p className="max-w-md text-sm leading-relaxed text-white/55">
          This link opens a real board. The living demo runs right now with zero
          signup — explore it, tap orbs, feel the magic.
        </p>
        <Link
          href="/b/demo"
          className="mt-2 rounded-full bg-fuchsia-500/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500"
        >
          Try the demo board →
        </Link>
      </div>
    </main>
  );
}
