import Link from "next/link";
import { CenterStage } from "@/components/common/CenterStage";

/**
 * 404 — a board or page that drifted out of the constellation.
 */
export default function NotFound() {
  return (
    <CenterStage>
      <div className="mb-5 flex justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-3xl">
          ✦
        </span>
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/40">
        404
      </p>
      <h1 className="mt-2 text-3xl font-semibold text-white">
        This orb hasn&apos;t formed yet
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/55">
        The page you&apos;re looking for isn&apos;t here — maybe it was dismissed,
        maybe it never existed. The living board is still glowing.
      </p>
      <div className="mt-7 flex items-center justify-center gap-3">
        <Link
          href="/b/demo"
          className="rounded-full bg-fuchsia-500/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500"
        >
          Enter the demo
        </Link>
        <Link
          href="/"
          className="rounded-full px-5 py-3 text-sm text-white/60 transition hover:text-white"
        >
          Home
        </Link>
      </div>
    </CenterStage>
  );
}
