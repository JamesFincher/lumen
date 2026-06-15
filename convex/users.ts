import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { requireIdentity } from "./lib/auth";
import { weekKey } from "./lib/limits";

/**
 * User mirror. The Clerk user is the source of truth for identity; we store
 * plan + weekly usage here for fast limit enforcement.
 */
export const getMe = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});

/** Called from the client on sign-in. Idempotent get-or-create. */
export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (existing) {
      // Refresh display name if Clerk updated it.
      if (identity.name && identity.name !== existing.name) {
        await ctx.db.patch(existing._id, {
          name: identity.name,
          avatarUrl: identity.pictureUrl ?? existing.avatarUrl,
          email: identity.email ?? existing.email,
        });
      }
      return existing._id;
    }
    const now = Date.now();
    return ctx.db.insert("users", {
      clerkId: identity.subject,
      name: identity.name ?? "Lumen user",
      avatarUrl: identity.pictureUrl,
      email: identity.email,
      plan: "free",
      usageWeekKey: weekKey(now),
      usageSecondsThisWeek: 0,
      createdAt: now,
    });
  },
});

/** Internal: add listening seconds to the caller's weekly usage. */
export const addUsage = internalMutation({
  args: { clerkId: v.string(), seconds: v.number() },
  handler: async (ctx, { clerkId, seconds }) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();
    if (!user) return;
    const wk = weekKey(Date.now());
    const sameWeek = user.usageWeekKey === wk;
    await ctx.db.patch(user._id, {
      usageWeekKey: wk,
      usageSecondsThisWeek:
        (sameWeek ? user.usageSecondsThisWeek ?? 0 : 0) + seconds,
    });
  },
});

/** Weekly cron: roll usage counters into a fresh week. */
export const resetWeeklyUsage = internalMutation({
  args: {},
  handler: async (ctx) => {
    const wk = weekKey(Date.now());
    const stale = await ctx.db
      .query("users")
      .filter((q) => q.neq(q.field("usageWeekKey"), wk))
      .collect();
    for (const u of stale) {
      await ctx.db.patch(u._id, {
        usageWeekKey: wk,
        usageSecondsThisWeek: 0,
      });
    }
  },
});
