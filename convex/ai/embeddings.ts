import { action, internalQuery } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { localEmbedding } from "./llm";

const provider = process.env.EMBEDDING_PROVIDER ?? "local";
const apiKey = process.env.EMBEDDING_API_KEY ?? "";
const model = process.env.EMBEDDING_MODEL ?? "text-embedding-3-small";

const orbsForEmbed = internalQuery({
  args: { orbIds: v.array(v.id("orbs")) },
  handler: async (ctx, { orbIds }) => {
    const out = [];
    for (const id of orbIds) {
      const o = await ctx.db.get(id);
      if (o) out.push({ _id: o._id, content: `${o.content} ${o.keywords.join(" ")}` });
    }
    return out;
  },
});

/**
 * Compute + store embeddings for a batch of orbs.
 * Default provider=local — a free, deterministic keyword vector computed
 * in-process (no API, no key). Set EMBEDDING_PROVIDER=gemini|openai|jina for
 * higher-quality dense embeddings.
 */
export const embedBatch = action({
  args: { boardId: v.id("boards"), orbIds: v.array(v.id("orbs")) },
  handler: async (ctx, { boardId, orbIds }) => {
    if (orbIds.length === 0) return;
    const orbs = await ctx.runQuery(internal.ai.embeddings.orbsForEmbed, { orbIds });

    for (const o of orbs) {
      let vec: number[];
      if (provider === "local") {
        vec = localEmbedding(o.content);
      } else {
        try {
          vec = await apiEmbed(o.content);
        } catch {
          vec = localEmbedding(o.content);
        }
      }
      await ctx.runMutation(internal.orbs.setEmbedding, {
        orbId: o._id,
        embedding: vec,
        dims: vec.length,
      });
    }
  },
});

async function apiEmbed(text: string): Promise<number[]> {
  if (!apiKey) return localEmbedding(text);

  if (provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: { parts: [{ text }] } }),
    });
    const data = await res.json();
    return data?.embedding?.values ?? localEmbedding(text);
  }

  // OpenAI / Jina / OpenRouter-compatible embeddings endpoint.
  const base =
    provider === "jina"
      ? "https://api.jina.ai/v1"
      : "https://api.openai.com/v1";
  const res = await fetch(`${base}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, input: text.slice(0, 8000) }),
  });
  const data = await res.json();
  return data?.data?.[0]?.embedding ?? localEmbedding(text);
}
