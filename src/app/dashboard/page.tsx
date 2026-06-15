"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { BackgroundField } from "@/components/canvas/BackgroundField";
import { DemoOnlyNotice } from "@/components/common/DemoOnlyNotice";
import { isLive } from "@/lib/runtime";

export const dynamic = "force-dynamic";

/** The user's boards + create flow (FR-2.1–2.3). */
export default function DashboardPage() {
  if (!isLive) return <DemoOnlyNotice intent="Your boards" />;
  return <DashboardInner />;
}

function DashboardInner() {
  const boards = useQuery(api.boards.listMine, {});
  const ensure = useMutation(api.users.ensure);
  const create = useMutation(api.boards.create);
  const router = useRouter();
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ensure the user record exists (boards.create requires it).
  useEffect(() => {
    void ensure({});
  }, [ensure]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const id = await create({ name: name.trim(), topic: topic.trim() || undefined });
      router.push(`/b/${id}`);
    } catch (err) {
      setError(humanError(err));
      setCreating(false);
    }
  };

  return (
    <main className="relative min-h-[100dvh]">
      <BackgroundField />
      <div className="relative z-10 mx-auto max-w-3xl px-6 py-12">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Your boards</h1>
            <p className="text-sm text-white/45">Each board is a living constellation.</p>
          </div>
          <Link href="/b/demo" className="text-sm text-fuchsia-300 hover:underline">
            Try the demo
          </Link>
        </div>

        {/* Create */}
        <form onSubmit={onCreate} className="glass mt-8 rounded-2xl p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New board name…"
              className="flex-1 rounded-xl bg-white/5 px-4 py-3 text-sm text-white/90 outline-none placeholder:text-white/30 focus:bg-white/[0.07]"
            />
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="rounded-xl bg-fuchsia-500/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? "Creating…" : "Create board"}
            </button>
          </div>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Optional topic (e.g. Q3 product brainstorm)"
            className="mt-2 w-full rounded-xl bg-white/5 px-4 py-2 text-sm text-white/70 outline-none placeholder:text-white/25 focus:bg-white/[0.07]"
          />
          {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
        </form>

        {/* Board list */}
        <div className="mt-8 grid gap-3">
          {boards === undefined ? (
            <BoardRowSkeleton />
          ) : boards.length === 0 ? (
            <div className="glass rounded-2xl p-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-2xl">
                ✦
              </div>
              <p className="text-white/70">Your first board is a thought away</p>
              <p className="mt-1.5 text-sm text-white/40">
                Name it above, hit Create, then start a session and watch the orbs appear.
              </p>
            </div>
          ) : (
            boards.map((b: any) => (
              <Link
                key={b._id}
                href={`/b/${b._id}`}
                className="glass group flex items-center justify-between rounded-2xl p-4 transition hover:border-white/20 hover:bg-white/[0.07]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-white/90">{b.name}</p>
                  <p className="mt-0.5 text-xs text-white/40">
                    {b.orbCount} orb{b.orbCount === 1 ? "" : "s"} · {b.sessionCount} session{b.sessionCount === 1 ? "" : "s"}
                    {b.totalListeningSeconds > 0 && (
                      <> · {Math.round(b.totalListeningSeconds / 60)}m listened</>
                    )}
                  </p>
                </div>
                <span className="shrink-0 text-white/30 transition group-hover:translate-x-0.5 group-hover:text-white/60">
                  →
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </main>
  );
}

function BoardRowSkeleton() {
  return (
    <div className="glass flex items-center justify-between rounded-2xl p-4">
      <div className="space-y-2">
        <div className="h-4 w-40 animate-pulse rounded bg-white/10" />
        <div className="h-3 w-28 animate-pulse rounded bg-white/[0.06]" />
      </div>
    </div>
  );
}

function humanError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/unauthorized|auth/i.test(msg)) return "Sign in to create a board.";
  if (/limit|quota/i.test(msg)) return "You've hit the free-tier board limit. Upgrade to create more.";
  return "Couldn't create the board. Try again.";
}

