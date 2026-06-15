import { action, internalQuery } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { Id } from "../_generated/dataModel";
import { chat, chatJsonArray } from "./llm";
import { PATTERN_SYSTEM } from "./prompts";

interface PatternResult {
  orbIds?: number[];
  insightText?: string;
  patternType?: string;
  confidence?: number;
}

const boardDigest = internalQuery({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const orbs = await ctx.db
      .query("orbs")
      .withIndex("by_board_status_created", (q) =>
        q.eq("boardId", boardId).eq("status", "active"),
      )
      .order("asc")
      .collect();
    return orbs.map((o, i) => ({
      i,
      _id: o._id,
      type: o.type,
      content: o.content,
      keywords: o.keywords,
      createdAt: o.createdAt,
    }));
  },
});

/**
 * Pattern analysis (FR-5). Runs weekly via cron (and on demand). Loads every
 * active orb, asks the LLM to find connections humans missed, and persists each
 * pattern + a purple pattern orb linking the connected orbs.
 *
 * Pro-only at the access layer; the cron skips free boards.
 */
export const analyzeBoard = action({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const orbs = await ctx.runQuery(internal.ai.patterns.boardDigest, { boardId });
    if (orbs.length < 8) return { patterns: 0, reason: "not-enough-orbs" };

    const digest = orbs
      .map(
        (o) =>
          `#${o.i} [${o.type}] (${new Date(o.createdAt).toISOString().slice(0, 10)}) ${o.content}` +
          (o.keywords.length ? `  {${o.keywords.join(", ")}}` : ""),
      )
      .join("\n");

    const results = await chatJsonArray<PatternResult>(
      [
        { role: "system", content: PATTERN_SYSTEM },
        {
          role: "user",
          content: `Here are ${orbs.length} orbs from one board:\n\n${digest}\n\nFind the strongest connections. Return a JSON array.`,
        },
      ],
      { temperature: 0.5, maxTokens: 1000 },
    );

    let created = 0;
    for (const p of results) {
      const conf = p.confidence ?? 0;
      if (conf < 0.6) continue;
      const idxs = (p.orbIds ?? []).filter(
        (n) => Number.isInteger(n) && n >= 0 && n < orbs.length,
      );
      if (idxs.length < 2 || !p.insightText) continue;

      const connectedIds = idxs.map((n) => orbs[n]._id);

      // Persist the pattern record...
      await ctx.runMutation(internal.patterns.create, {
        boardId,
        orbIds: connectedIds as Id<"orbs">[],
        insightText: p.insightText.slice(0, 600),
        patternType: ["recurring_theme", "cross_session", "unactioned", "thematic_shift"].includes(
          p.patternType ?? "",
        )
          ? p.patternType!
          : "cross_session",
        confidence: conf,
      });

      // ...and a purple pattern orb that physically links them on the canvas.
      const centroid =
        connectedIds.length > 0 && orbs.length > 0
          ? averagePos(orbs.filter((o) => connectedIds.includes(o._id)))
          : { x: 0, y: 0 };
      const patternOrbId = await ctx.runMutation(internal.orbs.addMany, {
        boardId,
        sessionId: undefined,
        orbs: [
          {
            type: "pattern",
            content: p.insightText.slice(0, 200),
            keywords: ["pattern"],
            confidence: conf,
          },
        ],
      });
      // Wire the pattern orb to its connected orbs.
      const pid = patternOrbId[0];
      if (pid) {
        for (const cid of connectedIds) {
          await ctx.runMutation(internal.orbs.connect, { a: pid, b: cid as Id<"orbs"> });
        }
      }
      void centroid;
      created++;
    }

    if (created > 0) {
      await ctx.runMutation(internal.boards.recomputeOrbCount, { boardId });
    }
    return { patterns: created };
  },
});

function averagePos<T extends { _id: Id<"orbs"> }>(_orbs: T[]): { x: number; y: number } {
  // Positions live in the client; the pattern orb will drift into place.
  return { x: 0, y: 0 };
}

/** Generate the weekly Constellation Report (FR-9). Pro-only. */
export const generateReport = action({
  args: { boardId: v.id("boards"), weekStart: v.string() },
  handler: async (ctx, { boardId, weekStart }) => {
    const orbs = await ctx.runQuery(internal.ai.patterns.boardDigest, { boardId });
    const weekStartMs = Date.parse(weekStart);
    const weekEndMs = weekStartMs + 7 * 86400000;
    const thisWeek = orbs.filter(
      (o) => o.createdAt >= weekStartMs && o.createdAt < weekEndMs,
    );
    if (thisWeek.length === 0) return null;

    const patterns = await ctx.runQuery(internal.patterns.list, { boardId });
    const summary = await chat(
      [
        {
          role: "system",
          content:
            "You are Lumen's weekly reporter. Write a 3-4 sentence Constellation Report summarizing the week's themes. Warm, insightful prose.",
        },
        {
          role: "user",
          content: `Week of ${weekStart}. ${thisWeek.length} new orbs. Notable orbs:\n${thisWeek
            .slice(0, 25)
            .map((o) => `- [${o.type}] ${o.content}`)
            .join("\n")}`,
        },
      ],
      { temperature: 0.6, maxTokens: 400 },
    );

    const actionable = orbs.filter((o) => o.type === "actionable");
    return ctx.runMutation(internal.reports.create, {
      boardId,
      weekStart,
      themeSummary: summary,
      topOrbIds: thisWeek.slice(0, 5).map((o) => o._id) as Id<"orbs">[],
      patternCount: patterns.length,
      newOrbCount: thisWeek.length,
      actionableCount: actionable.length,
      unactionedCount: actionable.length, // (completion tracking is P2)
    });
  },
});
