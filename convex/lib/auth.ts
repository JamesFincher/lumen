import { QueryCtx, MutationCtx, UserIdentity } from "../_generated/server";
import { Doc } from "../_generated/dataModel";

/**
 * Auth helpers for Clerk-issued identities.
 * `getUserIdentity()` returns the Clerk user when the request is authenticated;
 * in demo mode (no Clerk) it returns null and we operate without per-user data.
 */

export async function getCurrentUser(
  ctx: QueryCtx | MutationCtx,
): Promise<{ identity: UserIdentity; user: Doc<"users"> | null } | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
  return { identity, user };
}

/** Throws unless the caller is authenticated. Returns the Clerk identity. */
export async function requireIdentity(ctx: QueryCtx | MutationCtx): Promise<UserIdentity> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Not authenticated. Sign in to do that.");
  }
  return identity;
}

/** Throws unless the caller is authenticated AND has a user record. */
export async function requireUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const identity = await requireIdentity(ctx);
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
  if (!user) {
    throw new Error("User record not found. Complete onboarding first.");
  }
  return user;
}

/**
 * Membership check: is the caller the owner, a participant, or a viewer of the
 * board? Guest viewers (via share token) are resolved separately by the share
 * route and read-only APIs.
 */
export async function canAccessBoard(
  ctx: QueryCtx,
  board: Doc<"boards">,
  clerkId?: string,
): Promise<"owner" | "participant" | "viewer" | null> {
  const identity = await ctx.auth.getUserIdentity();
  const id = clerkId ?? identity?.subject;
  if (!id) return null;
  if (board.ownerId === id) return "owner";
  if (board.participantIds.includes(id)) return "participant";
  return null;
}
