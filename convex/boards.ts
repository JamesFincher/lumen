import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { requireIdentity, canAccessBoard } from "./lib/auth";
import { limitsFor, PLANS } from "./lib/limits";

export const get = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) return null;
    // Demo boards are world-readable; otherwise require membership.
    if (board.isPublicDemo) return board;
    const role = await canAccessBoard(ctx, board);
    if (!role) {
      // Allow guest viewers resolved via token elsewhere; here we just hide.
      return null;
    }
    return board;
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const owned = await ctx.db
      .query("boards")
      .withIndex("by_owner", (q) => q.eq("ownerId", identity.subject))
      .order("desc")
      .collect();
    const participating = await ctx.db
      .query("boards")
      .filter((q) => q.eq(q.field("isPublicDemo"), undefined))
      .collect();
    const member = participating.filter(
      (b) =>
        b.ownerId !== identity.subject &&
        b.participantIds.includes(identity.subject),
    );
    // Dedupe by _id.
    const seen = new Set<string>();
    const out: Doc<"boards">[] = [];
    for (const b of [...owned, ...member]) {
      if (seen.has(b._id)) continue;
      seen.add(b._id);
      out.push(b);
    }
    return out;
  },
});

export const getDemoBoard = query({
  args: {},
  handler: async (ctx) => {
    return ctx.db
      .query("boards")
      .withIndex("by_demo", (q) => q.eq("isPublicDemo", true))
      .first();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    topic: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("Complete onboarding first.");

    const plan = user.plan;
    const limits = limitsFor(plan);
    const owned = await ctx.db
      .query("boards")
      .withIndex("by_owner", (q) => q.eq("ownerId", identity.subject))
      .collect();
    if (owned.length >= limits.maxBoards) {
      throw new Error(
        `Free plan allows ${PLANS.free.maxBoards} board. Upgrade to Pro for unlimited boards.`,
      );
    }

    const now = Date.now();
    const boardId = await ctx.db.insert("boards", {
      ownerId: identity.subject,
      name: args.name.trim() || "Untitled board",
      description: args.description,
      topic: args.topic,
      plan,
      participantIds: [],
      viewerTokenIds: [],
      orbCount: 0,
      sessionCount: 0,
      totalListeningSeconds: 0,
      createdAt: now,
    });
    return boardId;
  },
});

export const rename = mutation({
  args: {
    boardId: v.id("boards"),
    name: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, { boardId, name, description }) => {
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    const identity = await requireIdentity(ctx);
    if (board.ownerId !== identity.subject) throw new Error("Only the owner can rename.");
    await ctx.db.patch(boardId, {
      name: name.trim() || board.name,
      description,
    });
  },
});

export const addParticipant = mutation({
  args: { boardId: v.id("boards"), clerkId: v.string() },
  handler: async (ctx, { boardId, clerkId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    const identity = await requireIdentity(ctx);
    if (board.ownerId !== identity.subject) throw new Error("Only the owner can invite.");
    if (board.participantIds.includes(clerkId)) return;
    const limits = limitsFor(board.plan);
    if (board.participantIds.length >= limits.maxParticipants) {
      throw new Error(`Participant limit reached (${limits.maxParticipants}).`);
    }
    await ctx.db.patch(boardId, {
      participantIds: [...board.participantIds, clerkId],
    });
  },
});

export const removeParticipant = mutation({
  args: { boardId: v.id("boards"), clerkId: v.string() },
  handler: async (ctx, { boardId, clerkId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    const identity = await requireIdentity(ctx);
    if (board.ownerId !== identity.subject) throw new Error("Only the owner can remove.");
    await ctx.db.patch(boardId, {
      participantIds: board.participantIds.filter((id) => id !== clerkId),
    });
  },
});

/** Internal: bump aggregate counters after a session / orb insert. */
export const bumpSessionCount = internalMutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) return;
    await ctx.db.patch(boardId, { sessionCount: board.sessionCount + 1 });
  },
});

export const addListeningSeconds = internalMutation({
  args: { boardId: v.id("boards"), seconds: v.number() },
  handler: async (ctx, { boardId, seconds }) => {
    const board = await ctx.db.get(boardId);
    if (!board) return;
    await ctx.db.patch(boardId, {
      totalListeningSeconds: board.totalListeningSeconds + seconds,
    });
  },
});

export const recomputeOrbCount = internalMutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const count = await ctx.db
      .query("orbs")
      .withIndex("by_board_status_created", (q) =>
        q.eq("boardId", boardId).eq("status", "active"),
      )
      .count();
    await ctx.db.patch(boardId, { orbCount: count });
  },
});

export type BoardDoc = Doc<"boards">;
export type BoardId = Id<"boards">;
