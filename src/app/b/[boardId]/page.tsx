import { DemoBoard } from "@/components/board/DemoBoard";
import { LiveBoard } from "@/components/board/LiveBoard";
import { isLive } from "@/lib/runtime";

/**
 * The board route. In demo mode (no Convex/Clerk), every board id renders the
 * living demo board — zero config, instant magic. In live mode, the id is a
 * Convex board document id and we hydrate from real queries.
 *
 * Force this route dynamic; boards are per-user and must never be statically
 * rendered.
 */
export const dynamic = "force-dynamic";

export default function BoardPage({ params }: { params: { boardId: string } }) {
  if (isLive) {
    return <LiveBoard boardId={params.boardId} />;
  }
  return <DemoBoard />;
}
