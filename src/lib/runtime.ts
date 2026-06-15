/**
 * Runtime capability detection.
 *
 * Lumen runs in two modes:
 *  - DEMO / LOCAL: no Convex URL and/or no Clerk key configured. The living
 *    canvas runs on dummy data with zero external dependencies. This is the
 *    Phase 1 "prove the magic" gate — `npm run dev` works immediately.
 *  - LIVE: Convex + Clerk configured. Real boards, real-time multiplayer,
 *    auth, and the AI pipeline are active.
 *
 * Keeping this centralized lets every component degrade gracefully instead of
 * crashing when a service isn't wired up yet.
 */

export const hasConvex = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);
export const hasClerk = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
);
export const isLive = hasConvex && hasClerk;
export const isDemo = !isLive;

/** Provider string for the AI pipeline (LLM extraction + patterns). */
export const llmProvider = process.env.LLM_PROVIDER ?? "groq";
/** Provider string for speech-to-text. */
export const sttProvider = process.env.STT_PROVIDER ?? "webspeech";
/** Provider string for embeddings. */
export const embeddingProvider = process.env.EMBEDDING_PROVIDER ?? "local";
