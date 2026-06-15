import { BackgroundField } from "@/components/canvas/BackgroundField";

/**
 * Default route-level loading state. Shown by Next.js while a route segment
 * is streaming in. A single quiet glow — consistent with the cosmic aesthetic.
 */
export default function Loading() {
  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden">
      <BackgroundField />
      <div className="relative z-10 flex flex-col items-center gap-4">
        <div className="relative flex h-10 w-10">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-fuchsia-400 opacity-40" />
          <span className="relative inline-flex h-10 w-10 rounded-full bg-fuchsia-500/80" />
        </div>
        <p className="text-sm text-white/45">Forming the constellation…</p>
      </div>
    </main>
  );
}
