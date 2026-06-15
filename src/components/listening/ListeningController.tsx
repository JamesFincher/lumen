"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAction, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useDeepgram } from "@/hooks/useDeepgram";
import { useWebSpeech } from "@/hooks/useWebSpeech";
import { importanceGate } from "@/lib/importanceGate";
import { ConsentModal } from "./ConsentModal";
import { ListeningBanner } from "./ListeningBanner";

const CLEANUP_MS = 45_000; // merge/dedupe pass cadence (guide §10)
const CONSENT_KEY = "lumen-consent-v1";
const RECENT_CONTEXT = 5;

interface Props {
  boardId: string;
  enabled: boolean;
  onEnabledChange: (b: boolean) => void;
  participantCount: number;
  remainingSeconds: number;
  onLimitReached: () => void;
}

/**
 * Orchestrates the low-latency pipeline (guide §16): consent → Deepgram Nova-3
 * (Web Speech fallback) → utterance finalization → importance gate → rolling-
 * context extraction → dedupe (server-side) → orb spawn, with a periodic cleanup
 * pass. Target: orb within 2–5s of an important sentence ending.
 */
export function ListeningController({
  boardId,
  enabled,
  onEnabledChange,
  participantCount,
  remainingSeconds,
  onLimitReached,
}: Props) {
  const [consented, setConsented] = useState<boolean>(
    () => typeof window !== "undefined" && sessionStorage.getItem(CONSENT_KEY) === "1",
  );
  const [showConsent, setShowConsent] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [orbs, setOrbs] = useState(0);

  const startSession = useMutation(api.sessions.start);
  const endSession = useMutation(api.sessions.end);
  const extract = useAction(api.ai.extract);
  const cleanup = useAction(api.ai.cleanup.cleanupRecent);

  const sessionIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const orbsRef = useRef(0);
  const limitRef = useRef(remainingSeconds);
  const recentUtterancesRef = useRef<string[]>([]);
  const providerRef = useRef<"deepgram" | "webspeech" | null>(null);

  const handleUtterance = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const context = [...recentUtterancesRef.current];
      recentUtterancesRef.current = [...context, trimmed].slice(-RECENT_CONTEXT);

      // Importance gate — only spend an extraction call on signal (guide §7).
      if (!importanceGate(trimmed)) return;
      const sid = sessionIdRef.current;
      if (!sid) return;

      try {
        const res = await extract({
          boardId: boardId as any,
          sessionId: sid as any,
          currentUtterance: trimmed,
          recentContext: context,
        });
        if (res?.inserted) {
          orbsRef.current += res.inserted;
          setOrbs(orbsRef.current);
        }
      } catch (e) {
        console.error("extraction failed", e);
      }
    },
    [boardId, extract],
  );

  // Deepgram first; Web Speech fallback. Both route utterances to handleUtterance.
  const deepgram = useDeepgram({
    onUtterance: handleUtterance,
    onError: (m) => console.warn("deepgram:", m),
  });
  const webspeech = useWebSpeech({ onFinal: handleUtterance });

  const stop = useCallback(async () => {
    if (!runningRef.current) return;
    runningRef.current = false;
    void deepgram.stop();
    void webspeech.stop();
    const sid = sessionIdRef.current;
    if (sid && startedAtRef.current) {
      const dur = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      try {
        await endSession({ sessionId: sid as any, durationSeconds: dur, orbCount: orbsRef.current });
      } catch (e) {
        console.error("session end failed", e);
      }
    }
    sessionIdRef.current = null;
    startedAtRef.current = null;
    providerRef.current = null;
    onEnabledChange(false);
  }, [deepgram, webspeech, endSession, onEnabledChange]);

  // React to the parent's listening intent.
  useEffect(() => {
    if (!enabled) {
      if (runningRef.current) void stop();
      return;
    }
    if (!consented) {
      setShowConsent(true);
      return;
    }
    if (remainingSeconds <= 0) {
      onLimitReached();
      onEnabledChange(false);
      return;
    }

    limitRef.current = remainingSeconds;
    void (async () => {
      try {
        const sid = await startSession({ boardId: boardId as any });
        sessionIdRef.current = sid;
        startedAtRef.current = Date.now();
        orbsRef.current = 0;
        recentUtterancesRef.current = [];
        runningRef.current = true;
        setElapsed(0);
        setOrbs(0);

        // Prefer Deepgram Nova-3; fall back to in-browser Web Speech.
        let ok = false;
        if (deepgram.supported) ok = await deepgram.start();
        if (!ok && webspeech.supported) {
          webspeech.start();
          providerRef.current = "webspeech";
          ok = true;
        } else if (ok) {
          providerRef.current = "deepgram";
        }
        if (!ok) {
          await stop();
        }
      } catch (e) {
        console.error("session start failed", e);
        onEnabledChange(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, consented, boardId]);

  // 1s tick: elapsed + limit auto-stop.
  useEffect(() => {
    if (!runningRef.current || !startedAtRef.current) return;
    const iv = setInterval(() => {
      const el = Math.round((Date.now() - startedAtRef.current!) / 1000);
      setElapsed(el);
      if (limitRef.current !== Infinity && el >= limitRef.current) {
        onLimitReached();
        void stop();
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [stop, onLimitReached]);

  // Periodic cleanup/merge pass (guide §10).
  useEffect(() => {
    if (!runningRef.current) return;
    const iv = setInterval(() => {
      void cleanup({ boardId: boardId as any }).catch(() => undefined);
    }, CLEANUP_MS);
    return () => clearInterval(iv);
  }, [boardId, cleanup]);

  useEffect(() => () => void stop(), [stop]);

  const accept = () => {
    try {
      sessionStorage.setItem(CONSENT_KEY, "1");
    } catch {
      /* ignore */
    }
    setConsented(true);
    setShowConsent(false);
  };

  const interim = deepgram.interim || webspeech.interim;

  return (
    <>
      <ConsentModal
        open={showConsent}
        participantCount={participantCount}
        onAccept={accept}
        onDecline={() => {
          setShowConsent(false);
          onEnabledChange(false);
        }}
      />
      {runningRef.current && (
        <ListeningBanner elapsedSec={elapsed} interim={interim} orbsThisSession={orbs} />
      )}
      {(deepgram.error || webspeech.error) && (
        <div className="absolute inset-x-0 bottom-24 z-40 flex justify-center px-4">
          <div className="glass max-w-md rounded-xl bg-rose-500/15 px-4 py-2 text-center text-xs text-rose-200">
            {deepgram.error || webspeech.error}
          </div>
        </div>
      )}
    </>
  );
}
