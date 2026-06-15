"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DeepgramClient } from "@deepgram/sdk";
import { UtteranceFinalizer } from "@/lib/utteranceFinalizer";

interface Options {
  onUtterance?: (text: string) => void;
  onInterim?: (text: string) => void;
  onError?: (msg: string) => void;
}

/**
 * Deepgram Nova-3 realtime STT (guide §4–6). Mints a short-lived token from
 * /api/deepgram/token, captures the mic at 16kHz mono, streams Int16 PCM frames
 * to a live transcription socket, and emits finalized *utterances* (not chunks).
 * Interim text is for ghost-UI feedback only.
 *
 * SDK API (v5): `new DeepgramClient(token)` → `listen.v1.connect(opts)` →
 * socket events "open"/"message"/"error"/"close"; audio via `sendMedia`.
 */
export function useDeepgram({ onUtterance, onInterim, onError }: Options = {}) {
  const supported =
    typeof window !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof AudioContext !== "undefined";

  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<any>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const finalizerRef = useRef<UtteranceFinalizer | null>(null);
  const wantRef = useRef(false);

  const cb = useRef({ onUtterance, onInterim, onError });
  cb.current = { onUtterance, onInterim, onError };

  const teardown = useCallback(() => {
    try {
      socketRef.current?.close?.();
    } catch {
      /* noop */
    }
    try {
      ctxRef.current?.close();
    } catch {
      /* noop */
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    socketRef.current = null;
    ctxRef.current = null;
    streamRef.current = null;
    setListening(false);
    setInterim("");
  }, []);

  const stop = useCallback(() => {
    wantRef.current = false;
    teardown();
  }, [teardown]);

  const start = useCallback(async (): Promise<boolean> => {
    if (!supported) {
      setError("Audio capture isn't supported in this browser.");
      return false;
    }
    setError(null);
    try {
      const tokenRes = await fetch("/api/deepgram/token");
      if (!tokenRes.ok) throw new Error("Couldn't start speech recognition. Please try again.");
      const { key } = (await tokenRes.json()) as { key: string };

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const AudioCtor: typeof AudioContext =
        window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtor({ sampleRate: 16000 });
      ctxRef.current = ctx;
      await ctx.resume().catch(() => undefined);
      const sampleRate = ctx.sampleRate;
      const source = ctx.createMediaStreamSource(stream);

      const deepgram = new DeepgramClient({ apiKey: key });
      const socket = await deepgram.listen.v1.connect({
        model: "nova-3",
        language: "en-US",
        smart_format: true,
        punctuate: true,
        interim_results: true,
        endpointing: 500,
        utterance_end_ms: 1000,
        vad_events: true,
        diarize: false,
        encoding: "linear16",
        sample_rate: sampleRate,
        channels: 1,
      } as any);
      socketRef.current = socket;

      const finalizer = new UtteranceFinalizer((text) => cb.current.onUtterance?.(text));
      finalizerRef.current = finalizer;

      socket.on("open", () => {
        wantRef.current = true;
        setListening(true);
        const processor = ctx.createScriptProcessor(4096, 1, 1);
        const mute = ctx.createGain();
        mute.gain.value = 0;
        processor.onaudioprocess = (e: AudioProcessingEvent) => {
          if (!wantRef.current) return;
          const frame = floatToInt16(e.inputBuffer.getChannelData(0));
          try {
            socketRef.current?.sendMedia?.(frame);
          } catch {
            /* socket not ready */
          }
        };
        source.connect(processor);
        processor.connect(mute);
        mute.connect(ctx.destination);
      });

      socket.on("message", (msg: any) => {
        if (msg?.type === "UtteranceEnd") {
          finalizer.handleUtteranceEnd();
          return;
        }
        if (msg?.type === "Results") {
          const text = (msg?.channel?.alternatives?.[0]?.transcript ?? "").trim();
          if (msg?.is_final === false && text) {
            setInterim(text);
            cb.current.onInterim?.(text);
          }
          finalizer.handleTranscript(msg);
        }
      });

      socket.on("error", (err: any) => {
        const msg = String((err as Error)?.message ?? err ?? "Deepgram error");
        setError(msg);
        cb.current.onError?.(msg);
      });

      socket.on("close", () => setListening(false));

      return true;
    } catch (e: any) {
      const msg = e?.message ?? "Couldn't start listening";
      setError(msg);
      cb.current.onError?.(msg);
      teardown();
      return false;
    }
  }, [supported, teardown]);

  useEffect(() => () => teardown(), [teardown]);

  return { supported, listening, interim, error, start, stop };
}

function floatToInt16(float32: Float32Array): Int16Array {
  const out = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}
