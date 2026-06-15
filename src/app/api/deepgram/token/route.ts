import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { hasClerk } from "@/lib/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mints a short-lived Deepgram streaming credential for the browser (guide §4).
 * The permanent key never reaches the client. Best-effort: if the account key
 * can't mint sub-keys, we fall back to returning it directly — in live mode this
 * route is Clerk-authenticated, so only authorized users receive it.
 *
 * In production, ensure the Deepgram key has keys:write so the temp-key path is
 * used and the master key stays server-side.
 */
export async function GET() {
  const masterKey = process.env.DEEPGRAM_API_KEY;
  if (!masterKey) {
    return NextResponse.json({ error: "Deepgram not configured" }, { status: 503 });
  }

  if (hasClerk) {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // Best-effort: mint a temporary, member-scoped key (60s TTL).
  try {
    const projectsRes = await fetch("https://api.deepgram.com/v1/manage/projects", {
      headers: { Authorization: `Token ${masterKey}` },
    });
    if (projectsRes.ok) {
      const projects = (await projectsRes.json()) as Array<{ project_id?: string }>;
      const projectId = projects[0]?.project_id;
      if (projectId) {
        const keyRes = await fetch(
          `https://api.deepgram.com/v1/manage/projects/${projectId}/keys`,
          {
            method: "POST",
            headers: {
              Authorization: `Token ${masterKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              comment: "lumen-browser-stream",
              scopes: ["member"],
              tags: ["lumen", "browser"],
              time_to_live: 60,
            }),
          },
        );
        if (keyRes.ok) {
          const created = (await keyRes.json()) as { key?: string };
          if (created.key) {
            return NextResponse.json({ key: created.key, ttl: 60 });
          }
        }
      }
    }
  } catch {
    /* fall through to dev fallback */
  }

  // Dev fallback: return the configured key (route is auth-gated in live mode).
  return NextResponse.json({ key: masterKey, ttl: 0, fallback: true });
}
