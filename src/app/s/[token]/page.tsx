import { GuestBoard } from "@/components/board/GuestBoard";

export const dynamic = "force-dynamic";

/** Guest viewer route — explore a shared board with no signup (FR-8.6). */
export default function SharePage({ params }: { params: { token: string } }) {
  return <GuestBoard token={params.token} />;
}
