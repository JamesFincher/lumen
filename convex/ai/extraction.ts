import { action, internalQuery } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { Id } from "../_generated/dataModel";
import { chatJsonArray } from "./llm";
import { EXTRACTION_SYSTEM, ORB_TYPES } from "./prompts";
import { isDuplicate } from "./dedupe";

/** Recent active orbs on a board (for dedupe + the cleanup pass). */
export const recentOrbs = internalQuery({
  args: { boardId: v.id("boards"), sinceMs: v.optional(v.number()) },
  handler: async (ctx, { boardId, sinceMs }) => {
    const since = sinceMs ?? Date.now() - 2 * 60 * 1000;
    return ctx.db
      .query("orbs")
      .withIndex("by_board_status_created", (q) =>
        q.eq("boardId", boardId).eq("status", "active"),
      )
      .filter((q) => q.gte(q.field("createdAt"), since))
      .collect();
  },
});

interface ExtractedItem {
  type?: string;
  content?: string;
  keywords?: string[];
  confidence?: number;
}

/**
 * Utterance-level extraction (guide §8). Receives the current finalized
 * utterance + a small rolling context (last few utterances), asks the LLM for
 * zero-or-more orbs, filters confidence < 0.5, dedupes against orbs created in
 * the last 2 minutes, embeds, and persists. Target: 2–5s speech → orb.
 */
export const extract = action({
  args: {
    boardId: v.id("boards"),
    sessionId: v.optional(v.id("sessions")),
    currentUtterance: v.string(),
    recentContext: v.array(v.string()),
    speakerLabel: v.optional(v.string()),
    /** Legacy chunk path (Web Speech fallback) — still supported. */
    transcript: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const utterance = (args.currentUtterance || args.transcript || "").trim();
    if (utterance.length < 12) return { inserted: 0 };

    const context = args.recentContext.filter((c) => c.trim()).slice(-5);

    const items = await chatJsonArray<ExtractedItem>(
      [
        { role: "system", content: EXTRACTION_SYSTEM },
        {
          role: "user",
          content:
            `Recent context (for disambiguation, do not re-extract these):\n${context
              .map((c) => `- ${c}`)
              .join("\n")}\n\nCurrent utterance:\n"""\n${utterance.slice(
                0,
                2000,
              )}\n"""\n\nExtract zero or more orbs as a JSON array. Return [] if this is filler.`,
        },
      ],
      { temperature: 0.3, maxTokens: 700 },
    );

    const valid = items
      .filter(
        (it) =>
          it.content &&
          it.content.trim().length > 0 &&
          (it.confidence ?? 0) >= 0.5 &&
          (!it.type || (ORB_TYPES as readonly string[]).includes(it.type)),
      )
      .map((it) => ({
        type: (it.type as any) ?? "idea",
        content: it.content!.trim().slice(0, 400),
        keywords: (it.keywords ?? []).slice(0, 8).map((k) => k.toLowerCase()),
        speakerLabel: args.speakerLabel,
        confidence: it.confidence ?? 0.6,
      }));

    if (valid.length === 0) return { inserted: 0 };

    // Dedupe against very recent orbs (last 2 minutes).
    const recent = (await ctx.runQuery(internal.ai.extraction.recentOrbs, {
      boardId: args.boardId,
    })) as Array<{ content: string; keywords: string[] }>;
    const fresh = valid.filter((c) => !isDuplicate(c, recent));
    if (fresh.length === 0) return { inserted: 0 };

    const ids = (await ctx.runMutation(internal.orbs.addMany, {
      boardId: args.boardId,
      sessionId: args.sessionId,
      orbs: fresh,
    })) as Id<"orbs">[];

    await ctx.runMutation(internal.boards.recomputeOrbCount, { boardId: args.boardId });
    await ctx
      .runAction(internal.ai.embeddings.embedBatch, { boardId: args.boardId, orbIds: ids })
      .catch(() => undefined);

    return { inserted: ids.length, ids };
  },
});
