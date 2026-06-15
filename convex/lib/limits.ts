/**
 * Free-tier limits (FR-11.1). Centralized so mutations + actions enforce the
 * same numbers. Pro/Team lift these in the relevant checks.
 */
export const PLANS = {
  free: {
    maxBoards: 1,
    maxParticipants: 3,
    maxListeningSecondsPerWeek: 3 * 60 * 60, // 3 hrs/week
    retentionSeconds: 7 * 24 * 60 * 60, // 7-day orb retention
    patterns: false,
    reports: false,
    watermark: true,
  },
  pro: {
    maxBoards: Infinity,
    maxParticipants: 10,
    maxListeningSecondsPerWeek: Infinity,
    retentionSeconds: Infinity,
    patterns: true,
    reports: true,
    watermark: false,
  },
  team: {
    maxBoards: 1, // per team seat; team is per-board
    maxParticipants: 25,
    maxListeningSecondsPerWeek: Infinity,
    retentionSeconds: Infinity,
    patterns: true,
    reports: true,
    watermark: false,
  },
} as const;

export type PlanName = keyof typeof PLANS;

export function limitsFor(plan: string) {
  return PLANS[(plan as PlanName) ?? "free"] ?? PLANS.free;
}

/** ISO week key (e.g. "2026-W24") for usage accounting. */
export function weekKey(atMs: number): string {
  const d = new Date(atMs);
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
