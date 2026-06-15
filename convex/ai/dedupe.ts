/** Pure dedupe helpers mirrored from the client (guide §9). */

export function normalizeTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

export function jaccard(a: string, b: string): number {
  const sa = normalizeTokens(a);
  const sb = normalizeTokens(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter++;
  return inter / (sa.size + sb.size - inter);
}

export function keywordOverlap(a: string[], b: string[]): number {
  const sb = new Set(b.map((k) => k.toLowerCase()));
  let n = 0;
  for (const k of a) if (sb.has(k.toLowerCase())) n++;
  return n;
}

export interface DedupeCandidate {
  content: string;
  keywords: string[];
}

export function isDuplicate(
  candidate: DedupeCandidate,
  recent: DedupeCandidate[],
): boolean {
  return recent.some((orb) => {
    if (jaccard(candidate.content, orb.content) > 0.65) return true;
    if (keywordOverlap(candidate.keywords, orb.keywords) >= 2) return true;
    return false;
  });
}
