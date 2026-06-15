import type { Orb } from "./types";
import { seeded } from "./utils";

/**
 * The demo board — ~40 orbs from a fictional startup's conversations across
 * several weeks. Themed (pricing, onboarding, growth, product, competition) so
 * the force-directed clustering has real structure to reveal. This is the data
 * behind the Phase 1 "prove the magic" canvas and the onboarding demo board.
 *
 * Positions are seeded so the initial layout is stable across reloads; the
 * force simulation refines them from there.
 */

const NOW = Date.now();
const DAY = 86_400_000;

function orb(
  i: number,
  type: Orb["type"],
  content: string,
  keywords: string[],
  weeksAgo: number,
  speaker = "Jordan",
  extra: Partial<Orb> = {},
): Orb {
  const angle = seeded(i) * Math.PI * 2;
  const radius = 180 + seeded(i + 700) * 360;
  return {
    _id: `demo-${i}`,
    type,
    content,
    keywords,
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
    vx: 0,
    vy: 0,
    status: "active",
    connectedOrbIds: [],
    createdAt: NOW - weeksAgo * 7 * DAY - Math.floor(seeded(i + 99) * 6 * DAY),
    speakerLabel: speaker,
    confidence: 0.6 + seeded(i + 3) * 0.39,
    source: "voice",
    ...extra,
  };
}

export const DUMMY_ORBS: Orb[] = [
  // --- Pricing theme ---
  orb(1, "idea", "What if we offered a freemium model with usage limits instead of a free trial?", ["pricing", "freemium", "conversion"], 8),
  orb(2, "question", "Why is our trial-to-paid conversion only 23%?", ["pricing", "conversion", "metrics"], 8, "Sam"),
  orb(3, "decision", "We're going with freemium — trial expiry friction kills conversion.", ["pricing", "freemium", "conversion"], 7),
  orb(4, "inspiration", "The paywall should feel like a velvet rope, not a brick wall.", ["pricing", "ux", "conversion"], 6, "Riley"),
  orb(5, "actionable", "Jordan to research competitor pricing by Friday.", ["pricing", "competition", "research"], 8),
  orb(6, "idea", "Maybe a team plan at $29.99 with 25 seats unlocks a whole new segment.", ["pricing", "team", "packaging"], 5),

  // --- Onboarding theme ---
  orb(7, "inspiration", "The onboarding flow should feel like unwrapping a gift.", ["onboarding", "ux", "delight"], 6, "Riley"),
  orb(8, "question", "Where are users dropping off in the first session?", ["onboarding", "funnel", "metrics"], 6, "Sam"),
  orb(9, "actionable", "Add a 60-second 'aha' moment target to onboarding analytics.", ["onboarding", "metrics", "aha"], 4),
  orb(10, "idea", "Interactive demo beats a video walkthrough — let them touch it.", ["onboarding", "demo", "ux"], 5),
  orb(11, "decision", "Cut onboarding from 9 steps to 3 — ship the lean version.", ["onboarding", "ux", "ship"], 3),
  orb(12, "question", "Should the first orb appear before or after they name their board?", ["onboarding", "ux", "first-run"], 4),

  // --- Growth / marketing theme ---
  orb(13, "idea", "Post the board snapshots on Twitter — the visual is the ad.", ["growth", "marketing", "social"], 7),
  orb(14, "actionable", "Riley to script a 'board growing in real-time' TikTok.", ["growth", "marketing", "content"], 6, "Riley"),
  orb(15, "question", "Which subreddits would actually love this?", ["growth", "marketing", "community"], 5),
  orb(16, "inspiration", "Frame it as 'your conversations, alive' — not a tool, a space.", ["growth", "positioning", "brand"], 6),
  orb(17, "decision", "Launch on Product Hunt timed with the demo content push.", ["growth", "launch", "marketing"], 4),
  orb(18, "idea", "Each board invite is a user acquisition — design invites to convert.", ["growth", "virality", "invites"], 3),

  // --- Product / canvas theme ---
  orb(19, "inspiration", "The board should feel like staring into a nebula.", ["product", "design", "aesthetic"], 9, "Riley"),
  orb(20, "idea", "Orbs spawn from the edge and drift in — arrival should feel magical.", ["product", "animation", "delight"], 8),
  orb(21, "question", "Can d3-force handle 500 orbs smoothly on mobile?", ["product", "performance", "canvas"], 7, "Sam"),
  orb(22, "actionable", "Benchmark force sim at 100/250/500 nodes on a mid-range phone.", ["product", "performance", "research"], 7),
  orb(23, "decision", "Cap visible orbs at 100 most recent, archive the rest.", ["product", "performance", "canvas"], 5),
  orb(24, "idea", "The board grows while you sleep — overnight patterns are the compulsion loop.", ["product", "retention", "patterns"], 6),
  orb(25, "inspiration", "It's a digital Pensieve — deposit thoughts, see connections later.", ["product", "metaphor", "positioning"], 8),

  // --- Competition theme ---
  orb(26, "idea", "Otter produces text we never re-read. We produce a space you revisit.", ["competition", "positioning"], 6),
  orb(27, "question", "What stops Miro from adding ambient listening?", ["competition", "moat", "risk"], 5, "Sam"),
  orb(28, "decision", "Our moat: ambient + visual + pattern-finding + multiplayer + dreamy.", ["competition", "moat", "positioning"], 4),
  orb(29, "actionable", "Sam to map competitor feature gaps into a comparison grid.", ["competition", "research", "moat"], 6, "Sam"),

  // --- Retention / data theme ---
  orb(30, "idea", "Accumulated board data is the switching cost — it deepens over time.", ["retention", "moat", "data"], 5),
  orb(31, "question", "How do we make opening the board a daily habit?", ["retention", "habit", "engagement"], 4),
  orb(32, "inspiration", "'What did the board find overnight?' is the morning ritual.", ["retention", "patterns", "habit"], 3, "Riley"),
  orb(33, "actionable", "Wire the weekly pattern email for Sunday evening delivery.", ["retention", "patterns", "email"], 2),

  // --- Recent / this week ---
  orb(34, "idea", "Let users manually connect two orbs — sometimes the AI misses the link.", ["product", "connections", "ux"], 1),
  orb(35, "question", "Should pattern orbs be purple, or pulse a different way?", ["product", "design", "patterns"], 1, "Riley"),
  orb(36, "decision", "Purple pattern orbs, brighter pulse, animated connection lines.", ["product", "design", "patterns"], 1),
  orb(37, "actionable", "Ship the snapshot export with a subtle watermark + board URL.", ["product", "sharing", "growth"], 2),
  orb(38, "inspiration", "A weekly 'constellation report' is a shareable artifact.", ["retention", "sharing", "growth"], 2),
  orb(39, "idea", "Voice journaling alone could be the wedge — solo thinkers first.", ["positioning", "wedge", "growth"], 2),
  orb(40, "question", "Free 3 hrs/week enough to feel the magic but want more?", ["pricing", "free-tier", "conversion"], 1, "Sam"),
];

/**
 * A few seeded pattern connections so the canvas shows glowing lines + a
 * purple pattern orb on first load — demonstrating the "overnight patterns"
 * moment immediately.
 */
export const DUMMY_PATTERNS = [
  {
    orbIds: ["demo-1", "demo-2", "demo-3", "demo-6"],
    insightText:
      "You've circled 'freemium vs. free trial' across 4 conversations spanning 8 weeks — and the decision keeps reopening. The trial-to-paid number (23%) is the real thread connecting all of them.",
    patternType: "recurring_theme" as const,
  },
  {
    orbIds: ["demo-13", "demo-14", "demo-16", "demo-18"],
    insightText:
      "Your growth instinct keeps returning to the same idea in different costumes: the visual itself is the marketing. Tweets, TikToks, and invites all lean on 'show, don't tell.'",
    patternType: "cross_session" as const,
  },
  {
    orbIds: ["demo-7", "demo-10", "demo-24", "demo-32"],
    insightText:
      "'Magic' is the word that connects onboarding, the canvas, and retention — you keep designing for the feeling of delight, not just the feature.",
    patternType: "recurring_theme" as const,
  },
];
