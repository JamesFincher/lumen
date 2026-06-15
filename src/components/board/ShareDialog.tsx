"use client";

import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";

interface Props {
  boardId: string;
  open: boolean;
  onClose: () => void;
}

/** Create a shareable board link (FR-2.4 / FR-8.6). Viewer = read-only guest. */
export function ShareDialog({ boardId, open, onClose }: Props) {
  const createToken = useMutation(api.sharing.createToken);
  const [role, setRole] = useState<"viewer" | "participant">("viewer");
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setUrl(null);
      setCopied(false);
    }
  }, [open]);

  if (!open) return null;

  const generate = async () => {
    setLoading(true);
    try {
      const { token } = await createToken({ boardId: boardId as any, role });
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setUrl(`${origin}/s/${token}`);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="glass animate-spawnIn relative w-full max-w-md rounded-3xl p-6">
        <h2 className="text-lg font-semibold text-white">Share this board</h2>
        <p className="mt-1 text-sm text-white/55">
          Anyone with the link can {role === "viewer" ? "explore the constellation (read-only, no signup)" : "interact with orbs"}.
        </p>

        <div className="mt-4 flex gap-2">
          <RoleBtn active={role === "viewer"} onClick={() => setRole("viewer")}>
            👁️ View only
          </RoleBtn>
          <RoleBtn active={role === "participant"} onClick={() => setRole("participant")}>
            ✋ Participate
          </RoleBtn>
        </div>

        {!url ? (
          <button
            onClick={generate}
            disabled={loading}
            className="mt-5 w-full rounded-xl bg-fuchsia-500/90 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500 disabled:opacity-50"
          >
            {loading ? "Creating link…" : "Create share link"}
          </button>
        ) : (
          <div className="mt-5">
            <div className="flex items-center gap-2 rounded-xl bg-white/5 p-2">
              <input
                readOnly
                value={url}
                className="min-w-0 flex-1 bg-transparent px-2 text-sm text-white/80 outline-none"
              />
              <button
                onClick={copy}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-white/35">
              No signup required to view. They can upgrade to make their own.
            </p>
          </div>
        )}

        <button
          onClick={onClose}
          className="mt-4 w-full py-1.5 text-xs text-white/45 hover:text-white/75"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function RoleBtn({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "flex-1 rounded-xl border py-2.5 text-sm transition " +
        (active
          ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-white"
          : "border-white/10 text-white/60 hover:bg-white/5")
      }
    >
      {children}
    </button>
  );
}
