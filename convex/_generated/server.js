/**
 * STUB runtime — overwritten by `npx convex dev`.
 * Re-exports the generic builders so backend modules load before a deployment
 * is linked.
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
