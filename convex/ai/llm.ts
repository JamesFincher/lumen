/**
 * Provider-agnostic LLM + embedding client.
 *
 * Every provider here speaks the OpenAI Chat Completions wire format, so the
 * only thing that changes is BASE_URL + API_KEY + MODEL. Default is Groq
 * (generous free tier, ultra-fast). Swap to OpenAI/OpenRouter/Cerebras/Together
 * via env — no code changes.
 */

const BASE_URL = process.env.LLM_BASE_URL ?? "https://api.groq.com/openai/v1";
const API_KEY = process.env.LLM_API_KEY ?? "";
const DEFAULT_MODEL = process.env.LLM_MODEL ?? "llama-3.3-70b-versatile";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Raw chat completion (returns the assistant message string). */
export async function chat(
  messages: ChatMessage[],
  opts: { model?: string; temperature?: number; maxTokens?: number } = {},
): Promise<string> {
  if (!API_KEY) {
    throw new Error(
      "LLM_API_KEY is not set. Configure a provider in .env.local " +
        "(Groq is free — see .env.local.example).",
    );
  }
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: opts.model ?? DEFAULT_MODEL,
      messages,
      temperature: opts.temperature ?? 0.4,
      max_tokens: opts.maxTokens ?? 1200,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`LLM request failed (${res.status}): ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

/**
 * Chat call that MUST return a JSON array. Strips markdown fences and extracts
 * the outermost JSON array. Returns [] if the model produced nothing usable.
 */
export async function chatJsonArray<T = unknown>(
  messages: ChatMessage[],
  opts: { model?: string; temperature?: number; maxTokens?: number } = {},
): Promise<T[]> {
  const raw = await chat(messages, opts);
  return extractJsonArray<T>(raw);
}

export function extractJsonArray<T>(raw: string): T[] {
  if (!raw) return [];
  // Strip ``` fences if present.
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  // Find the outermost [...].
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];
  const slice = text.slice(start, end + 1);
  try {
    const parsed = JSON.parse(slice);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/** Strip a single JSON object out of a model response. */
export function extractJsonObject<T = unknown>(raw: string): T | null {
  if (!raw) return null;
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

/**
 * Local embedding — a cheap, deterministic TF keyword vector (provider=local,
 * the free default). Good enough for in-board clustering; deterministic so
 * positions are stable. For higher quality, set EMBEDDING_PROVIDER=gemini.
 */
const STOP = new Set(
  "the a an and or but if then else for to of in on at by with from as is are was were be been being this that these those it its i you we they he she them our your their my me us do does did done have has had will would can could should may might must not no yes so very just more most some any all".split(
    " ",
  ),
);

export function localEmbedding(text: string, dims = 64): number[] {
  const vec = new Array(dims).fill(0);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP.has(t));
  for (const t of tokens) {
    // Simple stable hash into the vector space.
    let h = 0;
    for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
    vec[h % dims] += 1;
    vec[(h >> 5) % dims] += 0.5;
  }
  // L2 normalize.
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

export function cosine(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) dot += a[i] * b[i];
  return dot;
}
