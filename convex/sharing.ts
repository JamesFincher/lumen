import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { nanoid } from "nanoid";
import { canAccessBoard } from "./lib/auth";

/** Create a share token for a board (viewer = read-only, participant = interact). */
export const createToken = mutation({
  args: {
    boardId: v.id("boards"),
    role: v.union(v.literal("viewer"), v.literal("participant")),
    label: v.optional(v.string()),
  },
  handler: async (ctx, { boardId, role, label }) => {
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    const identity = await ctx.auth.getUserIdentity();
    if (board.ownerId !== identity?.subject && !board.isPublicDemo) {
      throw new Error("Only the owner can create share links.");
    }
    const token = nanoid(24);
    const id = await ctx.db.insert("viewerTokens", {
      boardId,
      token,
      role,
      label,
      createdAt: Date.now(),
    });
    await ctx.db.patch(boardId, {
      viewerTokenIds: [...board.viewerTokenIds, id],
    });
    return { token, id };
  },
});

/** Resolve a share token to { boardId, role } for the guest route. */
export const resolveToken = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const t = await ctx.db
      .query("viewerTokens")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    if (!t || t.revokedAt) return null;
    return { boardId: t.boardId, role: t.role, label: t.label };
  },
});

/**
 * Read-only bundle for a guest viewer (FR-1.2 / FR-8.6). Resolves the share
 * token and returns the board + active orbs + patterns — no auth, no signup.
 * Reactive, so guests see the board grow live.
 */
export const guestView = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const t = await ctx.db
      .query("viewerTokens")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    if (!t || t.revokedAt) return null;
    const board = await ctx.db.get(t.boardId);
    if (!board) return null;
    const orbs = await ctx.db
      .query("orbs")
      .withIndex("by_board_status_created", (q) =>
        q.eq("boardId", t.boardId).eq("status", "active"),
      )
      .order("desc")
      .collect();
    const patterns = await ctx.db
      .query("patterns")
      .withIndex("by_board_created", (q) => q.eq("boardId", t.boardId))
      .order("desc")
      .collect();
    return {
      role: t.role,
      board: {
        name: board.name,
        description: board.description,
        orbCount: board.orbCount,
      },
      orbs,
      patterns,
    };
  },
});

export const listTokens = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    return ctx.db
      .query("viewerTokens")
      .withIndex("by_board", (q) => q.eq("boardId", boardId))
      .filter((q) => q.eq(q.field("revokedAt"), undefined))
      .collect();
  },
});

export const revokeToken = mutation({
  args: { tokenId: v.id("viewerTokens") },
  handler: async (ctx, { tokenId }) => {
    await ctx.db.patch(tokenId, { revokedAt: Date.now() });
  },
});
