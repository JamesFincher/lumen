"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Web Speech API speech recognition — the FREE default STT provider. Runs
 * entirely in the browser (Chrome/Edge/Safari), needs no API key and no
 * server. Emits finalized transcript segments via `onFinal`; the listening
 * controller batches those and ships them to the extraction action.
 *
 * Handles the platform quirk where recognition auto-stops on silence by
 * restarting while the user intends to keep listening.
 */

type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: any) => void) | null;
  onstart: (() => void) | null;
};

function getRecognitionCtor(): (new () => RecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface Options {
  lang?: string;
  onFinal?: (text: string) => void;
}

export function useWebSpeech({ lang = "en-US", onFinal }: Options = {}) {
  const supported = typeof window !== "undefined" && !!getRecognitionCtor();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<RecognitionLike | null>(null);
  const wantRef = useRef(false); // user intent: keep listening
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  const stop = useCallback(() => {
    wantRef.current = false;
    setListening(false);
    try {
      recRef.current?.stop();
    } catch {
      /* noop */
    }
  }, []);

  const start = useCallback((): boolean => {
    setError(null);
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("Speech recognition isn't supported in this browser. Try Chrome.");
      return false;
    }
    if (recRef.current) {
      try {
        recRef.current.abort();
      } catch {
        /* noop */
      }
    }
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      wantRef.current = true;
      setListening(true);
    };

    rec.onresult = (e: any) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0]?.transcript ?? "";
        if (res.isFinal) {
          const clean = text.trim();
          if (clean) onFinalRef.current?.(clean);
        } else {
          interimText += text;
        }
      }
      setInterim(interimText);
    };

    rec.onerror = (e: any) => {
      const err = e?.error ?? "unknown";
      if (err === "no-speech" || err === "aborted") return; // benign
      if (err === "not-allowed" || err === "service-not-allowed") {
        setError("Microphone permission denied. Enable mic access to listen.");
        wantRef.current = false;
        setListening(false);
        return;
      }
      setError("Speech recognition hit a snag. Try listening again.");
    };

    rec.onend = () => {
      setInterim("");
      // Auto-restart while the user still wants to listen (platforms stop on silence).
      if (wantRef.current) {
        try {
          rec.start();
        } catch {
          /* will retry on next tick */
        }
      } else {
        setListening(false);
      }
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError("Couldn't start the microphone. Check your browser settings and try again.");
      return false;
    }
    return true;
  }, [lang]);

  useEffect(() => {
    return () => {
      wantRef.current = false;
      try {
        recRef.current?.abort();
      } catch {
        /* noop */
      }
    };
  }, []);

  return { supported, listening, interim, error, start, stop };
}
