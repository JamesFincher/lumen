import type { OrbType } from "./types";

/**
 * Orb visual identity — color + icon + human label per type (PRD §4.4, Appendix A).
 * Colors are also exposed as CSS custom properties on each orb element via the
 * `--orb-color` var, which the glow/shadow utilities in globals.css consume.
 */
export const ORB_META: Record<
  OrbType,
  { color: string; icon: string; label: string; glow: string }
> = {
  idea: { color: "#4a9eff", icon: "💡", label: "Idea", glow: "74,158,255" },
  actionable: { color: "#22c55e", icon: "✅", label: "Action", glow: "34,197,94" },
  question: { color: "#eab308", icon: "❓", label: "Question", glow: "234,179,8" },
  inspiration: { color: "#f59e0b", icon: "✨", label: "Inspiration", glow: "245,158,11" },
  decision: { color: "#f97316", icon: "🎯", label: "Decision", glow: "249,115,22" },
  pattern: { color: "#a855f7", icon: "🔮", label: "Pattern", glow: "168,85,247" },
};

export const ALL_ORB_TYPES: OrbType[] = [
  "idea",
  "actionable",
  "question",
  "inspiration",
  "decision",
  "pattern",
];

/** Truncate to ~N words for the orb face (PRD §4.6, FR-6.4). */
export function truncate(text: string, words = 8): string {
  const parts = text.trim().split(/\s+/);
  if (parts.length <= words) return text.trim();
  return parts.slice(0, words).join(" ") + "…";
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatRelative(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" });
}
