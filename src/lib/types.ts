/**
 * Shared client types. The Orb shape mirrors the Convex `orbs` document but is
 * generalized (string ids) so it works identically for the live Convex-backed
 * board and the local demo board.
 */

export type OrbType =
  | "idea"
  | "actionable"
  | "question"
  | "inspiration"
  | "decision"
  | "pattern";

export type OrbStatus = "active" | "saved" | "dismissed";

export interface Orb {
  _id: string;
  type: OrbType;
  content: string;
  keywords: string[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  status: OrbStatus;
  connectedOrbIds: string[];
  createdAt: number;
  speakerLabel?: string;
  confidence?: number;
  embedding?: number[];
  source?: "voice" | "manual" | "pattern";
  sessionId?: string;
}

export interface PresenceDot {
  _id: string;
  userId: string;
  name?: string;
  color?: string;
  cursor?: { x: number; y: number };
  focusedOrbId?: string;
}

export interface PatternDoc {
  _id: string;
  orbIds: string[];
  insightText: string;
  patternType: "recurring_theme" | "cross_session" | "unactioned" | "thematic_shift";
  confidence: number;
  seenAt?: number;
  createdAt: number;
}

/** Node shape the d3-force simulation mutates in place. */
export interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  orb: Orb;
}

/** A rendered connection between two orbs (pattern or manual). */
export interface Connection {
  id: string;
  source: string;
  target: string;
  kind: "pattern" | "manual";
}
