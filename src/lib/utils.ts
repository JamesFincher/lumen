import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind-aware className combiner. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Deterministic pseudo-random in [0,1) seeded by an integer — used so dummy
 *  orb positions are stable across reloads (FR-9 open question #3). */
export function seeded(n: number): number {
  const x = Math.sin(n * 9931.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Tiny sleep helper. */
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Clamp a number. */
export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Shared-keyword similarity in [0,1] — used by the cluster force when no
 *  dense embedding is present. */
export function keywordSimilarity(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  let shared = 0;
  for (const k of a) if (setB.has(k)) shared++;
  return shared / Math.max(a.length, b.length);
}

/** Cosine similarity for dense embeddings (used by the cluster force). */
export function cosine(a?: number[], b?: number[]): number {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function similarityBetween(
  a: { keywords: string[]; embedding?: number[] },
  b: { keywords: string[]; embedding?: number[] },
): number {
  const cos = cosine(a.embedding, b.embedding);
  if (cos > 0) return cos;
  return keywordSimilarity(a.keywords, b.keywords);
}
