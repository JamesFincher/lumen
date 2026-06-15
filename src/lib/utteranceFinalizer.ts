/**
 * Utterance finalizer (guide §6). Deepgram streams many `is_final` fragments;
 * a complete "thought" ends on `speech_final` (natural pause via endpointing)
 * or `UtteranceEnd` (longer silence). This accumulates fragments and emits one
 * clean utterance per thought, deduping back-to-back duplicates so
 * `speech_final` + `UtteranceEnd` can't double-fire the same text.
 */
export class UtteranceFinalizer {
  private buffer = "";
  private lastEmitted = "";
  readonly onUtterance: (text: string) => void;

  constructor(onUtterance: (text: string) => void) {
    this.onUtterance = onUtterance;
  }

  /** Called on every Transcript event from Deepgram. */
  handleTranscript(data: {
    is_final?: boolean;
    speech_final?: boolean;
    channel?: { alternatives?: Array<{ transcript?: string }> };
  }) {
    const text = (data.channel?.alternatives?.[0]?.transcript ?? "").trim();
    if (data.is_final && text) {
      this.buffer = (this.buffer ? this.buffer + " " : "") + text;
    }
    if (data.speech_final && this.buffer.trim()) {
      this.emit();
    }
  }

  /** Called on UtteranceEnd (flushes any trailing fragment). */
  handleUtteranceEnd() {
    if (this.buffer.trim()) this.emit();
  }

  private emit() {
    const text = this.buffer.trim();
    this.buffer = "";
    if (!text || text === this.lastEmitted) return;
    this.lastEmitted = text;
    this.onUtterance(text);
  }

  reset() {
    this.buffer = "";
    this.lastEmitted = "";
  }
}
