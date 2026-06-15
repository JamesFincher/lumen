import { query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

/** Most recent weekly constellation report for a board. */
export const latest = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    return ctx.db
      .query("weeklyReports")
      .withIndex("by_board_week", (q) => q.eq("boardId", boardId))
      .order("desc")
      .first();
  },
});

export const list = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    return ctx.db
      .query("weeklyReports")
      .withIndex("by_board_week", (q) => q.eq("boardId", boardId))
      .order("desc")
      .collect();
  },
});

/** Internal: store a generated weekly report (called by the report cron). */
export const create = internalMutation({
  args: {
    boardId: v.id("boards"),
    weekStart: v.string(),
    themeSummary: v.string(),
    topOrbIds: v.array(v.id("orbs")),
    patternCount: v.number(),
    newOrbCount: v.number(),
    actionableCount: v.number(),
    unactionedCount: v.number(),
  },
  handler: async (ctx, args) => {
    return ctx.db.insert("weeklyReports", {
      ...args,
      topOrbIds: args.topOrbIds as Id<"orbs">[],
      createdAt: Date.now(),
    });
  },
});
