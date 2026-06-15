import { action, internalMutation } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { Id } from "../_generated/dataModel";
import { jaccard, keywordOverlap } from "./dedupe";

/**
 * Cleanup / merge pass (guide §10). Runs every 30–60s during active listening
 * to keep the board tidy: near-duplicate recent orbs are merged (the lower-
 * confidence one is dismissed), and genuinely-related-but-distinct orbs get a
 * connection line on the canvas. Heuristic-only (no LLM) so it's cheap and fast.
 */

/** Dismiss a batch of orbs (used by the merge step). */
export const dismissBatch = internalMutation({
  args: { ids: v.array(v.id("orbs")) },
  handler: async (ctx, { ids }) => {
    for (const id of ids) {
      const orb = await ctx.db.get(id);
      if (orb && orb.status === "active") {
        await ctx.db.patch(id, { status: "dismissed", dismissedAt: Date.now() });
      }
    }
  },
});

/** Connect related orbs (bidirectional) — draws a canvas line. */
export const connectBatch = internalMutation({
  args: {
    pairs: v.array(v.object({ a: v.id("orbs"), b: v.id("orbs") })),
  },
  handler: async (ctx, { pairs }) => {
    for (const { a, b } of pairs) {
      if (a === b) continue;
      const oa = await ctx.db.get(a);
      const ob = await ctx.db.get(b);
      if (!oa || !ob) continue;
      if (!oa.connectedOrbIds.includes(b)) {
        await ctx.db.patch(a, { connectedOrbIds: [...oa.connectedOrbIds, b] });
      }
      if (!ob.connectedOrbIds.includes(a)) {
        await ctx.db.patch(b, { connectedOrbIds: [...ob.connectedOrbIds, a] });
      }
    }
  },
});

export const cleanupRecent = action({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const recent = (await ctx.runQuery(internal.ai.extraction.recentOrbs, {
      boardId,
      sinceMs: Date.now() - 2 * 60 * 1000,
    })) as Array<{
      _id: Id<"orbs">;
      content: string;
      keywords: string[];
      confidence: number;
      type: string;
    }>;
    if (recent.length < 2) return { dismissed: 0, linked: 0 };

    // Greedy near-duplicate merge (keep highest-confidence representative).
    const dismiss: Id<"orbs">[] = [];
    const representatives: typeof recent = [];
    for (const orb of recent) {
      const dup = representatives.find(
        (r) => jaccard(orb.content, r.content) > 0.75,
      );
      if (dup) {
        if ((orb.confidence ?? 0) > (dup.confidence ?? 0)) {
          dismiss.push(dup._id);
          representatives[representatives.indexOf(dup)] = orb;
        } else {
          dismiss.push(orb._id);
        }
      } else {
        representatives.push(orb);
      }
    }

    // Link related-but-distinct representatives (shared theme, not duplicates).
    const pairs: { a: Id<"orbs">; b: Id<"orbs"> }[] = [];
    for (let i = 0; i < representatives.length; i++) {
      for (let j = i + 1; j < representatives.length; j++) {
        const a = representatives[i];
        const b = representatives[j];
        const sim = jaccard(a.content, b.content);
        const overlap = keywordOverlap(a.keywords, b.keywords);
        if ((sim > 0.4 && sim <= 0.75) || overlap >= 2) {
          pairs.push({ a: a._id, b: b._id });
        }
      }
    }

    if (dismiss.length > 0) {
      await ctx.runMutation(internal.ai.cleanup.dismissBatch, { ids: dismiss });
    }
    if (pairs.length > 0) {
      await ctx.runMutation(internal.ai.cleanup.connectBatch, { pairs });
    }
    return { dismissed: dismiss.length, linked: pairs.length };
  },
});
