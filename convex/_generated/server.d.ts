/**
 * STUB — overwritten by `npx convex dev`.
 * Re-exports the generic builders + ctx types under the names the backend code
 * imports (`query`, `mutation`, `action`, …). Real generated version binds
 * these to this app's DataModel for fully-typed handlers.
 */
export {
  queryGeneric as query,
  mutationGeneric as mutation,
  internalQueryGeneric as internalQuery,
  internalMutationGeneric as internalMutation,
  actionGeneric as action,
  internalActionGeneric as internalAction,
  httpActionGeneric as httpAction,
  componentsGeneric,
} from "convex/server";

export type {
  QueryCtx,
  MutationCtx,
  ActionCtx,
  UserIdentity,
  FunctionReference,
  GenericDatabaseReader,
  GenericDatabaseWriter,
} from "convex/server";
