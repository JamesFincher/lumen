import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { canAccessBoard } from "./lib/auth";

/** Live presence on a board — cursors + focused orb for multi-participant sync. */
export const list = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const since = Date.now() - 15_000; // active within last 15s
    return ctx.db
      .query("presence")
      .withIndex("by_board_active", (q) =>
        q.eq("boardId", boardId).gte("lastActiveAt", since),
      )
      .collect();
  },
});

const PALETTE = [
  "#a855f7", "#4a9eff", "#22c55e", "#f59e0b", "#f97316",
  "#ec4899", "#06b6d4", "#8b5cf6",
];

/** Upsert the caller's presence on a board. Called ~5x/sec while active. */
export const upsert = mutation({
  args: {
    boardId: v.id("boards"),
    cursor: v.optional(v.object({ x: v.number(), y: v.number() })),
    focusedOrbId: v.optional(v.id("orbs")),
    name: v.optional(v.string()),
  },
  handler: async (ctx, { boardId, cursor, focusedOrbId, name }) => {
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    const identity = await ctx.auth.getUserIdentity();
    const userId = identity?.subject ?? "guest";
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_board_active", (q) =>
        q.eq("boardId", boardId).gte("lastActiveAt", 0),
      )
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        cursor: cursor ?? existing.cursor,
        focusedOrbId: focusedOrbId ?? existing.focusedOrbId,
        lastActiveAt: now,
        name: name ?? existing.name,
      });
      return existing._id;
    }
    return ctx.db.insert("presence", {
      boardId,
      userId,
      name: name ?? identity?.name,
      color: PALETTE[Math.floor((userId.length * 7) % PALETTE.length)],
      cursor,
      focusedOrbId,
      lastActiveAt: now,
    });
  },
});

/** Clear focus when the user closes an orb card. */
export const clearFocus = mutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const identity = await ctx.auth.getUserIdentity();
    const userId = identity?.subject ?? "guest";
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_board_active", (q) =>
        q.eq("boardId", boardId).gte("lastActiveAt", 0),
      )
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, { focusedOrbId: undefined });
    }
  },
});

/** Cron: remove stale presence rows older than 60s. */
export const reapStale = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - 60_000;
    const stale = await ctx.db
      .query("presence")
      .filter((q) => q.lt(q.field("lastActiveAt"), cutoff))
      .collect();
    for (const p of stale) await ctx.db.delete(p._id);
  },
});
