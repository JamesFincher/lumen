import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

/** Patterns detected for a board — rendered as purple pattern orbs + lines. */
export const list = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    return ctx.db
      .query("patterns")
      .withIndex("by_board_created", (q) => q.eq("boardId", boardId))
      .order("desc")
      .collect();
  },
});

/** Latest unseen patterns (for the "board grew overnight" toast). */
export const listUnseen = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    return ctx.db
      .query("patterns")
      .withIndex("by_board_created", (q) => q.eq("boardId", boardId))
      .filter((q) => q.eq(q.field("seenAt"), undefined))
      .order("desc")
      .collect();
  },
});

/** Internal: store a detected pattern (called by the pattern-analysis action). */
export const create = internalMutation({
  args: {
    boardId: v.id("boards"),
    orbIds: v.array(v.id("orbs")),
    insightText: v.string(),
    patternType: v.string(),
    confidence: v.number(),
  },
  handler: async (ctx, { boardId, orbIds, insightText, patternType, confidence }) => {
    return ctx.db.insert("patterns", {
      boardId,
      orbIds: orbIds as Id<"orbs">[],
      insightText,
      patternType: patternType as any,
      confidence,
      createdAt: Date.now(),
    });
  },
});

/** Mark patterns as seen (toast dismissed). */
export const markSeen = internalMutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const unseen = await ctx.db
      .query("patterns")
      .withIndex("by_board_created", (q) => q.eq("boardId", boardId))
      .filter((q) => q.eq(q.field("seenAt"), undefined))
      .collect();
    const now = Date.now();
    for (const p of unseen) await ctx.db.patch(p._id, { seenAt: now });
  },
});

/** Public: mark a board's unseen patterns as seen (client toast dismissal). */
export const markSeenPublic = mutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const unseen = await ctx.db
      .query("patterns")
      .withIndex("by_board_created", (q) => q.eq("boardId", boardId))
      .filter((q) => q.eq(q.field("seenAt"), undefined))
      .collect();
    const now = Date.now();
    for (const p of unseen) await ctx.db.patch(p._id, { seenAt: now });
  },
});
