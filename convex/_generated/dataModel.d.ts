/**
 * STUB — overwritten by `npx convex dev`.
 *
 * Loose DataModel typing so the app typechecks before a Convex deployment is
 * linked. `convex dev` regenerates this with the real schema-derived types.
 */
import type { GenericId } from "convex/values";

export type TableNames =
  | "users"
  | "boards"
  | "orbs"
  | "sessions"
  | "patterns"
  | "presence"
  | "savedConstellations"
  | "weeklyReports"
  | "viewerTokens"
  | "snapshots";

export type DataModel = Record<TableNames, any>;

// Doc is intentionally loose (`any`); the generated version is fully typed.
export type Doc<TableName extends TableNames = TableNames> = any;

// Id matches Convex's GenericId so values flow through db.get/insert/patch.
export type Id<TableName extends TableNames = TableNames> = GenericId<TableName>;
