import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { canAccessBoard } from "./lib/auth";

/** Active orbs on a board — what the living canvas renders. */
export const list = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) return [];
    if (!board.isPublicDemo) {
      const role = await canAccessBoard(ctx, board);
      if (!role) return [];
    }
    return ctx.db
      .query("orbs")
      .withIndex("by_board_status_created", (q) =>
        q.eq("boardId", boardId).eq("status", "active"),
      )
      .order("desc")
      .collect();
  },
});

/** Saved orbs (the protected constellation) for a board. */
export const listSaved = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    return ctx.db
      .query("orbs")
      .withIndex("by_board_status_created", (q) =>
        q.eq("boardId", boardId).eq("status", "saved"),
      )
      .order("desc")
      .collect();
  },
});

export const search = query({
  args: { boardId: v.id("boards"), q: v.string(), type: v.optional(v.string()) },
  handler: async (ctx, { boardId, q, type }) => {
    const term = q.trim().toLowerCase();
    const all = await ctx.db
      .query("orbs")
      .withIndex("by_board_status_created", (q2) =>
        q2.eq("boardId", boardId).eq("status", "active"),
      )
      .collect();
    return all.filter((o) => {
      if (type && o.type !== type) return false;
      if (!term) return true;
      return (
        o.content.toLowerCase().includes(term) ||
        o.keywords.some((k) => k.toLowerCase().includes(term))
      );
    });
  },
});

/** Public mutation: add a single orb (manual entry, pattern seeding). */
export const add = mutation({
  args: {
    boardId: v.id("boards"),
    type: v.string(),
    content: v.string(),
    keywords: v.array(v.string()),
    speakerLabel: v.optional(v.string()),
    confidence: v.optional(v.number()),
    source: v.optional(v.string()),
    x: v.optional(v.number()),
    y: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const board = await ctx.db.get(args.boardId);
    if (!board) throw new Error("Board not found");
    const role = await canAccessBoard(ctx, board);
    if (!role && !board.isPublicDemo) throw new Error("No access to this board.");
    return insertOrb(ctx, {
      boardId: args.boardId,
      type: args.type as any,
      content: args.content,
      keywords: args.keywords,
      speakerLabel: args.speakerLabel,
      confidence: args.confidence ?? 0.8,
      source: (args.source as any) ?? "manual",
      x: args.x,
      y: args.y,
      sessionId: undefined,
    });
  },
});

/** Internal bulk insert used by the extraction action. */
export const addMany = internalMutation({
  args: {
    boardId: v.id("boards"),
    sessionId: v.optional(v.id("sessions")),
    orbs: v.array(
      v.object({
        type: v.string(),
        content: v.string(),
        keywords: v.array(v.string()),
        speakerLabel: v.optional(v.string()),
        confidence: v.number(),
      }),
    ),
  },
  handler: async (ctx, { boardId, sessionId, orbs }) => {
    const ids: Id<"orbs">[] = [];
    for (const o of orbs) {
      const id = await insertOrb(ctx, {
        boardId,
        sessionId,
        type: o.type as any,
        content: o.content,
        keywords: o.keywords,
        speakerLabel: o.speakerLabel,
        confidence: o.confidence,
        source: "voice",
        x: undefined,
        y: undefined,
      });
      ids.push(id);
    }
    await ctx.db.patch(boardId, {}); // touch (counts recomputed by caller)
    return ids;
  },
});

async function insertOrb(
  ctx: any,
  args: {
    boardId: Id<"boards">;
    sessionId?: Id<"sessions">;
    type: Doc<"orbs">["type"];
    content: string;
    keywords: string[];
    speakerLabel?: string;
    confidence: number;
    source: Doc<"orbs">["source"];
    x?: number;
    y?: number;
  },
): Promise<Id<"orbs">> {
  const now = Date.now();
  // Spawn near the edge if no position provided (client drifts it into place).
  const angle = Math.random() * Math.PI * 2;
  const radius = 520 + Math.random() * 240;
  const x = args.x ?? Math.cos(angle) * radius;
  const y = args.y ?? Math.sin(angle) * radius;
  return ctx.db.insert("orbs", {
    boardId: args.boardId,
    sessionId: args.sessionId,
    type: args.type,
    content: args.content,
    keywords: args.keywords,
    speakerLabel: args.speakerLabel,
    confidence: args.confidence,
    x,
    y,
    vx: 0,
    vy: 0,
    status: "active",
    connectedOrbIds: [],
    source: args.source,
    createdAt: now,
  });
}

export const save = mutation({
  args: { orbId: v.id("orbs") },
  handler: async (ctx, { orbId }) => {
    const orb = await ctx.db.get(orbId);
    if (!orb) return;
    await ctx.db.patch(orbId, { status: "saved", savedAt: Date.now() });
  },
});

export const dismiss = mutation({
  args: { orbId: v.id("orbs") },
  handler: async (ctx, { orbId }) => {
    const orb = await ctx.db.get(orbId);
    if (!orb) return;
    await ctx.db.patch(orbId, {
      status: "dismissed",
      dismissedAt: Date.now(),
    });
  },
});

export const restore = mutation({
  args: { orbId: v.id("orbs") },
  handler: async (ctx, { orbId }) => {
    const orb = await ctx.db.get(orbId);
    if (!orb) return;
    await ctx.db.patch(orbId, {
      status: "active",
      dismissedAt: undefined,
      savedAt: undefined,
    });
  },
});

/** Manually connect two orbs (custom edge). Bidirectional. */
export const connect = mutation({
  args: { a: v.id("orbs"), b: v.id("orbs") },
  handler: async (ctx, { a, b }) => {
    if (a === b) return;
    const oa = await ctx.db.get(a);
    const ob = await ctx.db.get(b);
    if (!oa || !ob) return;
    if (!oa.connectedOrbIds.includes(b)) {
      await ctx.db.patch(a, { connectedOrbIds: [...oa.connectedOrbIds, b] });
    }
    if (!ob.connectedOrbIds.includes(a)) {
      await ctx.db.patch(b, { connectedOrbIds: [...ob.connectedOrbIds, a] });
    }
  },
});

/** Debounced position persistence — client batches refined force-layout coords. */
export const updatePositions = mutation({
  args: {
    positions: v.array(
      v.object({ _id: v.id("orbs"), x: v.number(), y: v.number() }),
    ),
  },
  handler: async (ctx, { positions }) => {
    for (const p of positions) {
      const orb = await ctx.db.get(p._id);
      if (!orb) continue;
      await ctx.db.patch(p._id, { x: p.x, y: p.y });
    }
  },
});

/** Internal: store a computed embedding on an orb. */
export const setEmbedding = internalMutation({
  args: {
    orbId: v.id("orbs"),
    embedding: v.array(v.float64()),
    dims: v.number(),
  },
  handler: async (ctx, { orbId, embedding, dims }) => {
    await ctx.db.patch(orbId, { embedding, embeddingDims: dims });
  },
});

/** Internal: free-tier retention — hard-delete orbs older than the window. */
export const cleanupExpired = internalMutation({
  args: { retentionSeconds: v.number() },
  handler: async (ctx, { retentionSeconds }) => {
    const cutoff = Date.now() - retentionSeconds * 1000;
    // Only free boards are subject to retention. We delete expired active orbs
    // that aren't saved.
    const freeBoards = await ctx.db
      .query("boards")
      .filter((q) => q.eq(q.field("plan"), "free"))
      .collect();
    const ids = new Set(freeBoards.map((b) => b._id));
    const expired = await ctx.db
      .query("orbs")
      .filter((q) =>
        q.and(
          q.lt(q.field("createdAt"), cutoff),
          q.eq(q.field("status"), "active"),
        ),
      )
      .collect();
    for (const orb of expired) {
      if (!ids.has(orb.boardId)) continue;
      await ctx.db.delete(orb._id);
    }
  },
});

export type OrbDoc = Doc<"orbs">;
export type OrbId = Id<"orbs">;
