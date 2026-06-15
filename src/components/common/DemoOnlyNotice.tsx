import Link from "next/link";
import { ReactNode } from "react";
import { CenterStage } from "./CenterStage";

interface Props {
  /** What the user came here to do. */
  intent: string;
  /** A line of reassurance. */
  detail?: string;
  /** Optional extra slot (e.g. a sign-in button once Clerk is live). */
  action?: ReactNode;
}

/**
 * Standalone page shown for routes that need a live account (dashboard,
 * onboarding, upgrade) when the app is running in demo mode. Rather than an
 * apology, this frames demo mode as a deliberate "feel the magic first" state
 * and routes the visitor to the living board.
 */
export function DemoOnlyNotice({ intent, detail, action }: Props) {
  return (
    <CenterStage narrow>
      <div className="mb-5 flex justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-3xl">
          ✦
        </span>
      </div>
      <h1 className="text-3xl font-semibold text-white">{intent}</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/55">
        {detail ??
          "You're exploring Lumen in demo mode. Feel the living board first — when you're ready to make it yours, your boards, listening, and patterns live here."}
      </p>
      <div className="mt-7 flex flex-col items-center gap-3">
        <Link
          href="/b/demo"
          className="rounded-full bg-fuchsia-500/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500"
        >
          Enter the living demo →
        </Link>
        {action}
        <Link
          href="/"
          className="text-xs text-white/40 transition hover:text-white/70"
        >
          Back to home
        </Link>
      </div>
    </CenterStage>
  );
}
