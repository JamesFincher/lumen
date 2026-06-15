import Link from "next/link";
import { BackgroundField } from "@/components/canvas/BackgroundField";
import { ALL_ORB_TYPES, ORB_META } from "@/lib/orbTypes";
import { isLive } from "@/lib/runtime";

/**
 * Lumen landing. Dark, dreamy, minimal — the visual IS the product, so the
 * landing leans on the same aesthetic. The primary CTA drops you straight into
 * the living demo board (no signup) so you feel the magic before committing.
 */
export default function Landing() {
  return (
    <main className="relative min-h-[100dvh] overflow-hidden">
      <BackgroundField />

      {/* Wordmark / minimal nav */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2">
          <Logo />
          <span className="text-sm font-semibold tracking-tight text-white/90">
            Lumen
          </span>
        </div>
        <nav className="flex items-center gap-2 sm:gap-5">
          <a
            href="#how"
            className="hidden text-sm text-white/50 transition hover:text-white/80 sm:block"
          >
            How it works
          </a>
          <Link
            href="/b/demo"
            className="text-sm text-white/50 transition hover:text-white/80"
          >
            Demo
          </Link>
          <Link
            href={isLive ? "/dashboard" : "/b/demo"}
            className="glass-soft rounded-full px-4 py-1.5 text-sm font-medium text-white/85 transition hover:bg-white/10"
          >
            {isLive ? "Sign in" : "Enter"}
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-3xl flex-col items-center justify-center px-6 pt-20 text-center">
        <div className="glass-soft mb-6 flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-white/60">
          <span className="inline-block h-1.5 w-1.5 animate-pulseGlow rounded-full bg-fuchsia-400" />
          a living board for your conversations
        </div>

        <h1 className="text-6xl font-semibold tracking-tight sm:text-8xl">
          <span className="text-aurora">Lumen</span>
        </h1>
        <p className="mt-6 text-balance text-2xl text-white/80 sm:text-3xl">
          Your conversations, <span className="font-semibold text-white">alive</span>.
        </p>
        <p className="mt-5 max-w-xl text-balance text-sm leading-relaxed text-white/50 sm:text-base">
          Lumen listens to your meetings, brainstorms, and voice notes — and
          visualizes the ideas, questions, and patterns as a growing constellation
          of glowing orbs. It never resets. It accumulates. And overnight, it
          finds the connections you missed.
        </p>

        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/b/demo"
            className="glass group flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Enter the living demo
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </Link>
          <Link
            href={isLive ? "/dashboard" : "/b/demo"}
            className="rounded-full px-5 py-3 text-sm text-white/50 transition hover:text-white/80"
          >
            {isLive ? "My boards" : "Open the board"}
          </Link>
        </div>

        {/* Orb legend */}
        <div className="mt-16 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {ALL_ORB_TYPES.map((t) => (
            <span key={t} className="flex items-center gap-1.5 text-xs text-white/45">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: ORB_META[t].color,
                  boxShadow: `0 0 10px ${ORB_META[t].color}`,
                }}
              />
              {ORB_META[t].label}
            </span>
          ))}
        </div>
      </div>

      {/* How it works — a quiet trio beneath the fold */}
      <section
        id="how"
        className="relative z-10 mx-auto max-w-4xl px-6 pb-24"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Step
            n="01"
            title="Listen"
            body="Hit Listen and talk. Lumen transcribes in real time and extracts the signal — no audio is ever stored."
          />
          <Step
            n="02"
            title="See it grow"
            body="Ideas, questions, and decisions bloom as glowing orbs on a living canvas. Save what matters, dismiss the rest."
          />
          <Step
            n="03"
            title="Find connections"
            body="Overnight, Lumen finds the patterns you missed — the threads between conversations you didn't notice."
          />
        </div>
        <p className="mt-14 text-center text-[11px] leading-relaxed text-white/30">
          A digital Pensieve. A mycelial network for your ideas.{" "}
          <Link href="/b/demo" className="underline-offset-2 hover:text-white/50 hover:underline">
            Open the demo and tap an orb.
          </Link>
        </p>
      </section>
    </main>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="glass rounded-3xl p-6">
      <span className="font-mono text-xs text-fuchsia-300/70">{n}</span>
      <h3 className="mt-2 text-base font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-white/50">{body}</p>
    </div>
  );
}

function Logo() {
  return (
    <span className="relative flex h-7 w-7 items-center justify-center">
      <span className="absolute inline-flex h-full w-full rounded-full bg-fuchsia-500/30 blur-[6px]" />
      <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-gradient-to-br from-indigo-300 via-fuchsia-400 to-purple-500" />
    </span>
  );
}
