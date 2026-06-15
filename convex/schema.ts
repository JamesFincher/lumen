import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Lumen Convex schema.
 *
 * This schema is the single source of truth shared by every client — the
 * Next.js web app, a future iOS companion (via Convex's Swift client), and the
 * HTTP API in convex/http.ts. Keep it stable and additive.
 *
 * Tables: users, boards, orbs, sessions, patterns, presence,
 *         savedConstellations, weeklyReports, viewerTokens, snapshots.
 */
export default defineSchema({
  // ----------------------------------------------------------------------
  // users — denormalized mirror of the Clerk user + plan + weekly usage.
  // ----------------------------------------------------------------------
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    avatarUrl: v.optional(v.string()),
    email: v.optional(v.string()),
    plan: v.union(
      v.literal("free"),
      v.literal("pro"),
      v.literal("team"),
    ),
    // Weekly listening usage in seconds, reset by a cron. Keyed by ISO week.
    usageWeekKey: v.optional(v.string()),
    usageSecondsThisWeek: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  // ----------------------------------------------------------------------
  // boards — a living canvas. Owner + participants + viewers + counts.
  // ----------------------------------------------------------------------
  boards: defineTable({
    ownerId: v.string(), // clerkId
    name: v.string(),
    description: v.optional(v.string()),
    topic: v.optional(v.string()),
    theme: v.optional(v.string()), // reserved: color theme name
    plan: v.union(
      v.literal("free"),
      v.literal("pro"),
      v.literal("team"),
    ),
    participantIds: v.array(v.string()), // clerkIds with full interaction rights
    viewerTokenIds: v.array(v.string()), // viewerTokens._id (read-only guest links)
    isPublicDemo: v.optional(v.boolean()), // demo board shown to everyone
    orbCount: v.number(),
    sessionCount: v.number(),
    totalListeningSeconds: v.number(),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_demo", ["isPublicDemo"]),

  // ----------------------------------------------------------------------
  // orbs — the units of extracted intelligence. Color-coded by `type`.
  // Positions (x,y) are persisted for stable layout across reloads; the force
  // simulation refines them client-side and new orbs drift in from the edge.
  // ----------------------------------------------------------------------
  orbs: defineTable({
    boardId: v.id("boards"),
    sessionId: v.optional(v.id("sessions")),
    type: v.union(
      v.literal("idea"),
      v.literal("actionable"),
      v.literal("question"),
      v.literal("inspiration"),
      v.literal("decision"),
      v.literal("pattern"),
    ),
    content: v.string(),
    keywords: v.array(v.string()),
    // Semantic vector for clustering. May be a short local keyword-vector
    // (free) or a full API embedding. Absent until computed.
    embedding: v.optional(v.array(v.float64())),
    embeddingDims: v.optional(v.number()),
    speakerLabel: v.optional(v.string()),
    confidence: v.number(), // 0..1
    x: v.number(),
    y: v.number(),
    vx: v.optional(v.number()),
    vy: v.optional(v.number()),
    status: v.union(
      v.literal("active"),
      v.literal("saved"),
      v.literal("dismissed"),
    ),
    connectedOrbIds: v.array(v.id("orbs")), // AI + manual connections
    source: v.optional(
      v.union(v.literal("voice"), v.literal("manual"), v.literal("pattern")),
    ),
    createdAt: v.number(),
    savedAt: v.optional(v.number()),
    dismissedAt: v.optional(v.number()),
  })
    .index("by_board_status_created", ["boardId", "status", "createdAt"])
    .index("by_board_type", ["boardId", "type"])
    .index("by_session", ["sessionId"]),

  // ----------------------------------------------------------------------
  // sessions — one listening window on a board.
  // ----------------------------------------------------------------------
  sessions: defineTable({
    boardId: v.id("boards"),
    startedBy: v.string(), // clerkId
    startedAt: v.number(),
    endedAt: v.optional(v.number()),
    durationSeconds: v.optional(v.number()),
    orbCount: v.number(),
    participantIds: v.array(v.string()),
    // Debugging only — counts transcript chunks processed. We never store
    // raw audio or transcripts.
    transcriptChunkCount: v.optional(v.number()),
  })
    .index("by_board_started", ["boardId", "startedAt"]),

  // ----------------------------------------------------------------------
  // patterns — AI-detected connections rendered as purple "pattern orbs".
  // ----------------------------------------------------------------------
  patterns: defineTable({
    boardId: v.id("boards"),
    orbIds: v.array(v.id("orbs")),
    insightText: v.string(),
    patternType: v.union(
      v.literal("recurring_theme"),
      v.literal("cross_session"),
      v.literal("unactioned"),
      v.literal("thematic_shift"),
    ),
    confidence: v.number(),
    seenAt: v.optional(v.number()), // when the user first opened the "grew overnight" toast
    createdAt: v.number(),
  })
    .index("by_board_created", ["boardId", "createdAt"]),

  // ----------------------------------------------------------------------
  // presence — live cursors + focused orb, for multi-participant sync.
  // ----------------------------------------------------------------------
  presence: defineTable({
    boardId: v.id("boards"),
    userId: v.string(), // clerkId or guest id
    name: v.optional(v.string()),
    color: v.optional(v.string()),
    cursor: v.optional(v.object({ x: v.number(), y: v.number() })),
    focusedOrbId: v.optional(v.id("orbs")),
    lastActiveAt: v.number(),
  })
    .index("by_board_active", ["boardId", "lastActiveAt"]),

  // ----------------------------------------------------------------------
  // savedConstellations — protected regions of saved orbs (never expire).
  // ----------------------------------------------------------------------
  savedConstellations: defineTable({
    boardId: v.id("boards"),
    userId: v.string(),
    name: v.string(),
    orbIds: v.array(v.id("orbs")),
    createdAt: v.number(),
  }).index("by_board_user", ["boardId", "userId"]),

  // ----------------------------------------------------------------------
  // weeklyReports — the Sunday "Constellation Report".
  // ----------------------------------------------------------------------
  weeklyReports: defineTable({
    boardId: v.id("boards"),
    weekStart: v.string(), // ISO date (Monday)
    themeSummary: v.string(),
    topOrbIds: v.array(v.id("orbs")),
    patternCount: v.number(),
    newOrbCount: v.number(),
    actionableCount: v.number(),
    unactionedCount: v.number(),
    createdAt: v.number(),
  })
    .index("by_board_week", ["boardId", "weekStart"])
    .index("by_week", ["weekStart"]),

  // ----------------------------------------------------------------------
  // viewerTokens — read-only guest access without signup (FR-1.2, FR-8.6).
  // ----------------------------------------------------------------------
  viewerTokens: defineTable({
    boardId: v.id("boards"),
    token: v.string(), // unguessable share token
    role: v.union(v.literal("viewer"), v.literal("participant")),
    label: v.optional(v.string()),
    revokedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_board", ["boardId"]),

  // ----------------------------------------------------------------------
  // snapshots — captured PNG of a board for social sharing (FR-8).
  // We store the image as a Convex file reference; the data also lives in the
  // client-generated PNG.
  // ----------------------------------------------------------------------
  snapshots: defineTable({
    boardId: v.id("boards"),
    storageId: v.optional(v.id("_storage")),
    aspect: v.union(v.literal("landscape"), v.literal("square")),
    caption: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_board_created", ["boardId", "createdAt"]),
});
