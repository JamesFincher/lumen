/**
 * Importance gate (guide §7). Not every utterance goes to extraction — a cheap
 * local heuristic filters filler before we spend an LLM call. This is what keeps
 * the 2–5s orb target achievable: we only call the model on signal.
 */
const FILLER = [
  /^(yeah|yep|yup|okay|ok|right|exactly|cool|sure|uh huh|mmm|hmm|sure thing|got it|makes sense|that makes sense|sounds good|nice|great|wow)[.!?]?$/i,
  /^let me think/i,
  /^can you hear me/i,
  /^i (can'?t|cannot) (hear|see) you/i,
  /^one sec/i,
  /^sorry (can you|what)/i,
];

const SIGNAL = [
  /\bwe should\b/i,
  /\blet'?s\b/i,
  /\bi'?ll\b/i,
  /\bwe need to\b/i,
  /\bwe could\b/i,
  /\bthe problem is\b/i,
  /\bthe real issue\b/i,
  /\bwhat if\b/i,
  /\bwhy\b/i,
  /\bhow (might|do|can|about)\b/i,
  /\bdecision\b/i,
  /\baction item\b/i,
  /\bto-?do\b/i,
  /\bthis connects\b/i,
  /\bremember\b/i,
  /\bidea\b/i,
  /\btest\b/i,
  /\btry\b/i,
  /\bship\b/i,
  /\bbuild\b/i,
  /\blauncn?ch\b/i,
  /\bmetric\b/i,
  /\bconversion\b/i,
  /\bhypothes[ie]s\b/i,
];

export function importanceGate(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  if (normalized.length < 25) return false;
  if (FILLER.some((p) => p.test(normalized))) return false;
  return SIGNAL.some((p) => p.test(normalized)) || normalized.length > 120;
}
