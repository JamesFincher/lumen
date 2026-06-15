"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LivingCanvas } from "@/components/canvas/LivingCanvas";
import { BoardChrome } from "./BoardChrome";
import { DUMMY_ORBS, DUMMY_PATTERNS } from "@/lib/dummyData";
import type { Orb, PatternDoc } from "@/lib/types";
import { nanoid } from "nanoid";

/**
 * The Phase 1 demo board — fully self-contained, zero external dependencies.
 * Holds the dummy constellation in local state and wires orb intents to local
 * reducers. "Simulate listening" spawns orbs on a timer to demonstrate the
 * real-time magic moment without any API keys.
 */
export function DemoBoard() {
  const [orbs, setOrbs] = useState<Orb[]>(() => DUMMY_ORBS.map((o) => ({ ...o })));
  const [patterns] = useState<PatternDoc[]>(
    DUMMY_PATTERNS.map((p, i) => ({ _id: `pat-${i}`, confidence: 0.85, createdAt: Date.now(), ...p })),
  );
  const [simulating, setSimulating] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeOrbs = useMemo(() => orbs.filter((o) => o.status === "active"), [orbs]);

  const spawnOrb = useCallback((content: string, type: Orb["type"], keywords: string[]) => {
    setOrbs((prev) => [
      {
        _id: nanoid(8),
        type,
        content,
        keywords,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        status: "active",
        connectedOrbIds: [],
        createdAt: Date.now(),
        speakerLabel: "live",
        confidence: 0.8,
        source: "voice",
      },
      ...prev,
    ]);
  }, []);

  // "Simulate listening" — drip orbs from a scripted startup brainstorm.
  useEffect(() => {
    if (!simulating) {
      if (timer.current) clearTimeout(timer.current);
      return;
    }
    let i = 0;
    const script: { c: string; t: Orb["type"]; k: string[] }[] = [
      { c: "What if the board could answer questions in plain language?", t: "idea", k: ["search", "ai", "product"] },
      { c: "We should A/B test the freemium limits.", t: "actionable", k: ["pricing", "experiment", "conversion"] },
      { c: "How do we make the overnight patterns feel like a gift, not a notification?", t: "question", k: ["patterns", "retention", "delight"] },
      { c: "The constellation report should be beautiful enough to screenshot.", t: "inspiration", k: ["reports", "sharing", "design"] },
      { c: "Decision: ship the snapshot export this week.", t: "decision", k: ["sharing", "ship", "growth"] },
      { c: "Voice journaling is the solo wedge — market to writers and founders.", t: "idea", k: ["positioning", "wedge", "growth"] },
    ];
    const tick = () => {
      const next = script[i % script.length];
      spawnOrb(next.c, next.t, next.k);
      i++;
      timer.current = setTimeout(tick, 4200);
    };
    timer.current = setTimeout(tick, 1200);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [simulating, spawnOrb]);

  const onSave = useCallback((id: string) => {
    setOrbs((prev) => prev.map((o) => (o._id === id ? { ...o, status: "saved" } : o)));
  }, []);
  const onDismiss = useCallback((id: string) => {
    setOrbs((prev) => prev.map((o) => (o._id === id ? { ...o, status: "dismissed" } : o)));
  }, []);
  const onConnect = useCallback((a: string, b: string) => {
    setOrbs((prev) =>
      prev.map((o) => {
        if (o._id === a && !o.connectedOrbIds.includes(b))
          return { ...o, connectedOrbIds: [...o.connectedOrbIds, b] };
        if (o._id === b && !o.connectedOrbIds.includes(a))
          return { ...o, connectedOrbIds: [...o.connectedOrbIds, a] };
        return o;
      }),
    );
  }, []);

  const boardMeta = {
    name: "Lumen Demo Board",
    description: "A fictional startup's conversations over 9 weeks — explore, tap, save, dismiss.",
    isDemo: true,
  };

  return (
    <BoardChrome
      board={boardMeta}
      orbCount={activeOrbs.length}
      listening={simulating}
      onToggleListening={() => setSimulating((s) => !s)}
    >
      <LivingCanvas
        orbs={activeOrbs}
        patterns={patterns}
        listening={simulating}
        onSaveOrb={onSave}
        onDismissOrb={onDismiss}
        onConnectOrbs={onConnect}
        onFocusOrb={setFocusId}
        remoteFocusId={focusId}
      />
    </BoardChrome>
  );
}
