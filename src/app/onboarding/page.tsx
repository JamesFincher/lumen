"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { BackgroundField } from "@/components/canvas/BackgroundField";
import { ALL_ORB_TYPES, ORB_META } from "@/lib/orbTypes";
import { isLive } from "@/lib/runtime";

export const dynamic = "force-dynamic";

/**
 * First-run onboarding (PRD §6). Feel the magic on the demo board first, then
 * create a real board to start listening. Hooks live in the inner component so
 * demo mode (no Convex provider) never trips them.
 */
export default function OnboardingPage() {
  if (!isLive) return <OnboardingDemoOnly />;
  return <OnboardingInner />;
}

function OnboardingInner() {
  const create = useMutation(api.boards.create);
  const ensure = useMutation(api.users.ensure);
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await ensure({});
      const id = await create({ name: name.trim() });
      router.push(`/b/${id}`);
    } catch {
      setBusy(false);
    }
  };

  return <OnboardingLayout createForm={
    <form onSubmit={start}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="What's this board about?"
        className="w-full rounded-xl bg-white/5 px-4 py-3 text-sm text-white/90 outline-none placeholder:text-white/30"
      />
      <button
        type="submit"
        disabled={busy || !name.trim()}
        className="mt-3 w-full rounded-xl border border-white/15 py-3 text-sm font-semibold text-white/85 transition hover:bg-white/10 disabled:opacity-50"
      >
        {busy ? "Creating…" : "Create & start listening"}
      </button>
    </form>
  } />;
}

function OnboardingDemoOnly() {
  return (
    <OnboardingLayout
      createForm={
        <div className="rounded-2xl border border-dashed border-white/15 p-5 text-center">
          <p className="text-sm text-white/55">
            You&apos;re in demo mode. Create boards once you sign in.
          </p>
          <Link href="/b/demo" className="mt-3 inline-block text-sm font-medium text-fuchsia-300 hover:underline">
            Explore the demo first →
          </Link>
        </div>
      }
    />
  );
}

function OnboardingLayout({ createForm }: { createForm: React.ReactNode }) {
  return (
    <main className="relative min-h-[100dvh]">
      <BackgroundField />
      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-2xl flex-col justify-center px-6 py-16">
        <h1 className="text-center text-5xl font-semibold">
          <span className="text-aurora">Your conversations, alive</span>
        </h1>
        <p className="mt-4 text-center text-white/55">
          Two ways to begin. We recommend touching the demo first — the magic has to be felt.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="glass rounded-3xl p-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-white/40">
              Step 1 · Feel it
            </span>
            <h2 className="mt-2 text-lg font-semibold text-white">Explore the demo board</h2>
            <p className="mt-1 text-sm text-white/50">
              40 orbs from a fictional startup. Tap, focus, save, dismiss, zoom.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {ALL_ORB_TYPES.map((t) => (
                <span key={t} className="flex items-center gap-1 text-[11px] text-white/45">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: ORB_META[t].color }}
                  />
                  {ORB_META[t].label}
                </span>
              ))}
            </div>
            <Link
              href="/b/demo"
              className="mt-5 block rounded-xl bg-fuchsia-500/90 py-3 text-center text-sm font-semibold text-white transition hover:bg-fuchsia-500"
            >
              Open the demo →
            </Link>
          </div>

          <div className="glass rounded-3xl p-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-white/40">
              Step 2 · Make it yours
            </span>
            <h2 className="mt-2 text-lg font-semibold text-white">Create your first board</h2>
            <p className="mt-1 text-sm text-white/50">
              Then hit Listen and talk for 60 seconds. Watch the orbs appear.
            </p>
            <div className="mt-4">{createForm}</div>
          </div>
        </div>
      </div>
    </main>
  );
}
