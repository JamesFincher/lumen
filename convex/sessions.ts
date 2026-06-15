import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { canAccessBoard } from "./lib/auth";

/** Start a listening session. Returns the session id; client tracks duration. */
export const start = mutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    const identity = await ctx.auth.getUserIdentity();
    const role = await canAccessBoard(ctx, board);
    if (!role && !board.isPublicDemo) throw new Error("No access to this board.");
    const now = Date.now();
    const sessionId = await ctx.db.insert("sessions", {
      boardId,
      startedBy: identity?.subject ?? "demo",
      startedAt: now,
      orbCount: 0,
      participantIds: board.participantIds,
      transcriptChunkCount: 0,
    });
    await ctx.runMutation(internal.boards.bumpSessionCount, { boardId });
    return sessionId as Id<"sessions">;
  },
});

/** End a session; record duration + orb count + roll board/user usage. */
export const end = mutation({
  args: {
    sessionId: v.id("sessions"),
    durationSeconds: v.number(),
    orbCount: v.number(),
  },
  handler: async (ctx, { sessionId, durationSeconds, orbCount }) => {
    const session = await ctx.db.get(sessionId);
    if (!session) return;
    await ctx.db.patch(sessionId, {
      endedAt: Date.now(),
      durationSeconds,
      orbCount,
    });

    // Roll board total + the starter's weekly usage (free-tier accounting).
    const board = await ctx.db.get(session.boardId);
    if (board) {
      await ctx.db.patch(board._id, {
        totalListeningSeconds: board.totalListeningSeconds + durationSeconds,
      });
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", session.startedBy))
      .unique();
    if (user) {
      const { weekKey, PLANS } = await import("./lib/limits");
      const wk = weekKey(Date.now());
      const sameWeek = user.usageWeekKey === wk;
      const usage = (sameWeek ? user.usageSecondsThisWeek ?? 0 : 0) + durationSeconds;
      const capped = Math.min(usage, PLANS.free.maxListeningSecondsPerWeek * 2);
      await ctx.db.patch(user._id, {
        usageWeekKey: wk,
        usageSecondsThisWeek: user.plan === "free" ? Math.min(usage, PLANS.free.maxListeningSecondsPerWeek) : capped,
      });
    }
  },
});

export const recent = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    return ctx.db
      .query("sessions")
      .withIndex("by_board_started", (q) => q.eq("boardId", boardId))
      .order("desc")
      .take(20);
  },
});
