import { action, internalQuery, internalAction } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { PLANS } from "../lib/limits";

/** Boards eligible for pattern analysis + reports (Pro/Team only — FR-5.7). */
const proBoards = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("boards")
      .filter((q) => q.or(q.eq(q.field("plan"), "pro"), q.eq(q.field("plan"), "team")))
      .collect();
  },
});

const boardsWithOrbs = internalQuery({
  args: { minOrbs: v.number() },
  handler: async (ctx, { minOrbs }) => {
    const all = await ctx.db.query("boards").collect();
    return all.filter((b) => b.orbCount >= minOrbs);
  },
});

/** Weekly pattern sweep — Pro/Team boards with enough orbs (FR-5.3). */
export const patternSweep = internalAction({
  args: {},
  handler: async (ctx) => {
    const boards = await ctx.runQuery(internal.ai.sweeps.proBoards, {});
    let analyzed = 0;
    for (const b of boards) {
      if (b.orbCount < 20) continue; // FR-5.3 threshold
      try {
        await ctx.runAction(internal.ai.patterns.analyzeBoard, { boardId: b._id });
        analyzed++;
      } catch (err) {
        console.error("pattern analysis failed", b._id, err);
      }
    }
    return { analyzed };
  },
});

/** Weekly report sweep (FR-9.1 — boards with > 10 orbs). */
export const reportSweep = internalAction({
  args: {},
  handler: async (ctx) => {
    const boards = await ctx.runQuery(internal.ai.sweeps.boardsWithOrbs, { minOrbs: 10 });
    const weekStart = mondayIso(Date.now());
    let written = 0;
    for (const b of boards) {
      if (PLANS[b.plan as keyof typeof PLANS]?.reports === false) continue;
      try {
        await ctx.runAction(internal.ai.patterns.generateReport, {
          boardId: b._id,
          weekStart,
        });
        written++;
      } catch (err) {
        console.error("report failed", b._id, err);
      }
    }
    return { written };
  },
});

/** Daily free-tier retention cleanup (FR-11.1: 7-day retention on free). */
export const retentionSweep = internalAction({
  args: {},
  handler: async (ctx) => {
    await ctx.runMutation(internal.orbs.cleanupExpired, {
      retentionSeconds: PLANS.free.retentionSeconds,
    });
    return { ok: true };
  },
});

/** ISO date for the Monday of the week containing `atMs` (UTC). */
export function mondayIso(atMs: number): string {
  const d = new Date(atMs);
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() - (dayNum - 1));
  return date.toISOString().slice(0, 10);
}
