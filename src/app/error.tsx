"use client";

import { useEffect } from "react";
import { CenterStage } from "@/components/common/CenterStage";

/**
 * Route-level error boundary. Catches render errors inside the app shell
 * (layout still renders). Offers a retry without a full reload.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("lumen route error", error);
  }, [error]);

  return (
    <CenterStage>
      <div className="mb-5 flex justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-3xl">
          ✦
        </span>
      </div>
      <h1 className="text-2xl font-semibold text-white">
        Something shifted out of view
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/55">
        The board hit an unexpected error. Your orbs are safe — try again, and
        if it persists, reload the page.
      </p>
      {error.digest && (
        <p className="mt-3 font-mono text-[11px] text-white/30">
          ref {error.digest}
        </p>
      )}
      <div className="mt-7 flex items-center justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-full bg-fuchsia-500/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500"
        >
          Try again
        </button>
        <a
          href="/"
          className="rounded-full px-5 py-3 text-sm text-white/60 transition hover:text-white"
        >
          Home
        </a>
      </div>
    </CenterStage>
  );
}
