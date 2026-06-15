# Product Requirements Document: Lumen

**Version:** 1.0
**Date:** 2026-06-13
**Author:** Shadow Board v3 (Gengar synthesis)
**Status:** Approved for Build
**Stack:** Next.js 14 + Convex + Clerk + Deepgram + GPT-4o-mini + Canvas

---

## 1. Introduction / Overview

### The Problem

Conversations are the richest source of ideas, insights, and decisions — and they vanish. Meeting notes capture action items but lose the texture: the half-formed ideas, the recurring themes, the questions nobody answered, the connections between last week's brainstorm and today's problem.

Current tools are broken:
- **Otter/Granola/Fireflies**: Produce text transcripts and summaries. Linear, static, not visual. You never re-read them.
- **Miro/FigJam**: Visual boards but entirely manual. You place every sticky note. No ambient capture.
- **Google Mixboard**: AI visual brainstorming but session-based. Doesn't listen. Doesn't grow over time.
- **Notion/Obsidian**: Knowledge stores but require active input. Don't capture what was SAID.
- **Digital gardens**: Beautiful concept but manual curation. No AI. No ambient listening.

**Nobody captures the living intelligence of real conversations and visualizes it as a growing, evolving organism.**

### The Solution

**Lumen** is a living board that listens to your conversations — meetings, brainstorming sessions, voice journaling, pair discussions — and visualizes the extracted ideas, questions, actionables, and patterns as floating orbs on a dreamy, dark canvas.

The board never resets. It accumulates. Each conversation adds new orbs. Over time, the AI finds connections between orbs from different sessions and surfaces patterns: "You've discussed 'user onboarding' in 4 different conversations but never connected it to the 'friction in signup' problem from March."

The board grows while you sleep. You open it in the morning and new purple pattern orbs have appeared, linking ideas you forgot you had. That's the compulsion loop — "what did the board find overnight?"

### Core Metaphor

Lumen is a **digital Pensieve** (from Harry Potter) — a basin where you deposit thoughts and revisit them later, seeing connections that weren't visible in the moment. Or a **mycelial network** — the underground living system that connects trees in a forest, sharing nutrients and information invisibly. Lumen makes the invisible intelligence of your conversations visible and tangible.

---

## 2. Goals

1. **Prove the canvas magic in Phase 1** — build the visual experience with dummy data first. If it doesn't feel alive, nothing else matters.
2. **Launch MVP in 3 build sessions** with Claude Code
3. **Achieve 1,000 active boards within 60 days** (multi-participant virality)
4. **30-day retention > 40%** (higher than typical consumer apps because accumulated data is lock-in)
5. **15% free-to-paid conversion** within 60 days of signup
6. **$3,000 MRR within 90 days** of launch

---

## 3. User Stories

### Solo Thinker / Voice Journaler

**As a solo user, I want to:**
- Open Lumen, hit "Start Session," and talk out loud about whatever I'm thinking
- Watch my thoughts appear as floating orbs in real-time — ideas (blue), questions (yellow), actionables (green)
- Pause the session and interact with the orbs: expand, save, dismiss, connect
- Come back the next day and see if the board found any overnight patterns
- Browse my board history — zoom out to see the full constellation of my thinking over weeks/months
- Search my accumulated intelligence: "What ideas have I had about marketing?"
- Export a weekly "constellation report" summarizing my biggest themes

### Team / Collaborative Group

**As a team member, I want to:**
- Create a shared board and invite teammates via link
- Have the board listen during our meetings/brainstorming sessions
- All participants see the same living canvas — when someone focuses an orb, everyone sees it highlight
- Each participant can save, dismiss, or connect orbs
- The board accumulates across ALL our conversations — building a collective intelligence map
- Receive a notification: "Lumen found a new pattern connecting your Q1 discussion with yesterday's meeting"
- Share a beautiful snapshot of our board on social media or with stakeholders

### Board Viewer / Stakeholder (Invited Guest)

**As someone invited to VIEW a board, I want to:**
- Open a shared board link (no signup required) and explore the constellation
- See the accumulated intelligence without having been in the conversations
- Understand the team's thinking patterns at a glance
- Upgrade to create my own board (conversion path)

---

## 4. Functional Requirements

### 4.1 Authentication & Identity (Clerk)

| # | Requirement | Priority |
|---|-------------|----------|
| FR-1.1 | Users sign up via Google, Apple, or email (Clerk social auth) | P0 |
| FR-1.2 | Board viewers can access via shared link WITHOUT signup (read-only guest mode) | P0 |
| FR-1.3 | Board creators can invite participants as: full participants (can interact) or viewers (read-only) | P0 |
| FR-1.4 | User profile: display name, avatar, boards created, boards participating in | P1 |

### 4.2 Board Management

| # | Requirement | Priority |
|---|-------------|----------|
| FR-2.1 | User can create a board with a name and optional description | P0 |
| FR-2.2 | Board has a unique shareable URL | P0 |
| FR-2.3 | User can create multiple boards (free: 1, Pro: unlimited) | P0 |
| FR-2.4 | Board owner can invite participants via link, email, or share sheet | P0 |
| FR-2.5 | Board participants can be removed by the owner | P1 |
| FR-2.6 | Board has settings: listening sensitivity, bubble retention, color theme | P1 |

### 4.3 Ambient Listening & Multi-Input Capture

| # | Requirement | Priority |
|---|-------------|----------|
| FR-3.1 | Board has a "Start Listening" button that activates device microphone | P0 |
| FR-3.2 | Clear visual indicator when listening is active (pulsing aura around board edge, NOT a subtle dot) | P0 |
| FR-3.3 | Audio streams to Deepgram Nova-2 for real-time transcription | P0 |
| FR-3.4 | Audio is NEVER stored — only the transcript text, and only extracted insights are persisted | P0 |
| FR-3.5 | Transcript is processed in 30-60 second chunks, sent to GPT-4o-mini for idea extraction | P0 |
| FR-3.6 | All participants must consent before listening starts (visible "Listening Active" banner for all) | P0 |
| FR-3.7 | "Pause Listening" button is always visible and accessible | P0 |
| FR-3.8 | User can also manually add input: type a thought, paste a link, drop an image | P0 |
| FR-3.9 | Manual inputs are processed the same way as voice (extracted into typed orbs) | P0 |
| FR-3.10 | Speaker diarization (Deepgram): identify different speakers, attribute orbs to speakers | P1 |
| FR-3.11 | Free tier: max 3 hours of listening/week per board | P0 |
| FR-3.12 | Session timer shows elapsed listening time | P1 |

### 4.4 AI Extraction Pipeline

| # | Requirement | Priority |
|---|-------------|----------|
| FR-4.1 | Each transcript chunk is sent to GPT-4o-mini with a structured prompt | P0 |
| FR-4.2 | LLM returns structured JSON array of extracted items: `{ type, content, confidence, keywords }` | P0 |
| FR-4.3 | Item types: `idea` (blue), `actionable` (green), `question` (yellow), `inspiration` (gold), `decision` (orange) | P0 |
| FR-4.4 | Extracted items become "orbs" on the board within 5 seconds of being spoken | P0 |
| FR-4.5 | System filters low-quality extractions (confidence < 0.5 discarded) | P0 |
| FR-4.6 | Keywords/tags are extracted for each orb for clustering | P0 |
| FR-4.7 | Orbs accumulate across sessions on the same board — no reset between sessions | P0 |

### 4.5 Pattern Analysis Engine

| # | Requirement | Priority |
|---|-------------|----------|
| FR-5.1 | System generates embeddings (text-embedding-3-small) for each orb's content | P0 |
| FR-5.2 | Orbs with high semantic similarity cluster together visually on the canvas | P0 |
| FR-5.3 | Weekly background job analyzes all orbs on boards with > 20 orbs | P0 |
| FR-5.4 | Pattern job identifies: recurring themes, cross-session connections, unactioned ideas, thematic shifts | P0 |
| FR-5.5 | Detected patterns become special purple "pattern orbs" that visually link connected orbs with glowing lines | P0 |
| FR-5.6 | Pattern orbs include a human-readable insight: "You've discussed 'pricing strategy' in 4 conversations spanning 6 weeks, but the 'competitor analysis' orb from March connects directly to your 'value perception' discussion yesterday" | P1 |
| FR-5.7 | Pattern analysis is Pro-only feature (free users see orbs but no patterns) | P0 |
| FR-5.8 | Users receive notification when new patterns are detected: "Lumen found 2 new connections on your board" | P1 |

### 4.6 The Living Canvas (Core Visual Experience)

| # | Requirement | Priority |
|---|-------------|----------|
| FR-6.1 | Board renders on an HTML5 Canvas with a deep gradient background (indigo → violet → near-black) | P0 |
| FR-6.2 | Subtle animated particle field in the background (slow-drifting points of light) | P1 |
| FR-6.3 | Orbs render as translucent circles with a soft glow, color-coded by type | P0 |
| FR-6.4 | Orbs contain truncated text (first 6-8 words), full text on expand | P0 |
| FR-6.5 | Orbs are positioned using a force-directed layout (d3-force or react-force-graph) — related orbs attract, unrelated repel | P0 |
| FR-6.6 | New orbs spawn from the edge of the screen and drift into position with smooth animation | P0 |
| FR-6.7 | Orbs gently pulse/breathe (subtle scale animation) to feel alive | P1 |
| FR-6.8 | Connected orbs (patterns) are linked by thin, slowly-pulsing lines | P1 |
| FR-6.9 | Canvas supports pan and zoom (scroll/pinch to zoom, drag to pan) | P0 |
| FR-6.10 | Canvas is mobile-responsive (touch gestures for all interactions) | P0 |
| FR-6.11 | Background gradient shifts based on conversation sentiment (warmer colors for positive, cooler for analytical) | P2 |

### 4.7 Orb Interactions

| # | Requirement | Priority |
|---|-------------|----------|
| FR-7.1 | TAP an orb: expands to full card showing complete text, type, timestamp, speaker, related orbs, keywords | P0 |
| FR-7.2 | FOCUS: user can pin an orb to center, dimming all others (all participants see the focus) | P0 |
| FR-7.3 | SAVE: orb moves to a "Saved Constellation" — a protected region that never expires | P0 |
| FR-7.4 | DISMISS: orb fades and dissolves (removed from board, stored in trash for 7 days) | P0 |
| FR-7.5 | CONNECT: user can manually drag a line between two orbs to create a custom connection | P1 |
| FR-7.6 | TAG: user can add custom tags to an orb for manual categorization | P2 |
| FR-7.7 | Multi-participant interactions are synced in real-time (Convex live queries) — when anyone focuses/saves/dismisses, all see it | P0 |

### 4.8 Board Snapshot & Sharing

| # | Requirement | Priority |
|---|-------------|----------|
| FR-8.1 | User can capture a high-quality PNG snapshot of the board (full constellation view) | P0 |
| FR-8.2 | Snapshot includes subtle "Made with Lumen" watermark + board URL | P0 |
| FR-8.3 | Snapshot is optimized for social sharing (landscape 1920x1080 and square 1080x1080) | P0 |
| FR-8.4 | User can generate a time-lapse video of board growth (V2 — requires frame capture infrastructure) | P2 |
| FR-8.5 | Share directly to social media or copy link | P0 |
| FR-8.6 | Read-only guest links: anyone with link can view/explore board without signup | P0 |

### 4.9 Weekly Constellation Report

| # | Requirement | Priority |
|---|-------------|----------|
| FR-9.1 | Every Sunday, system generates a "Constellation Report" for boards with > 10 orbs | P1 |
| FR-9.2 | Report includes: top 3 themes this week, new patterns found, most saved orbs, unactioned actionables count, board growth stats (N new orbs this week) | P1 |
| FR-9.3 | Report delivered via email + in-app notification | P1 |
| FR-9.4 | Report is visually formatted as a beautiful card (shareable) | P2 |
| FR-9.5 | Report is Pro-only feature | P1 |

### 4.10 Search & Intelligence Retrieval

| # | Requirement | Priority |
|---|-------------|----------|
| FR-10.1 | User can search board content by keyword: returns matching orbs highlighted on canvas | P1 |
| FR-10.2 | User can filter by orb type (show only actionables, only ideas, etc.) | P1 |
| FR-10.3 | User can filter by date range (show only orbs from last week, last month) | P2 |
| FR-10.4 | User can ask natural language questions: "What ideas have we had about pricing?" → AI returns relevant orbs | P2 |
| FR-10.5 | "Unactioned actionables" view: shows all green orbs that haven't been completed | P2 |

### 4.11 Monetization

| # | Requirement | Priority |
|---|-------------|----------|
| FR-11.1 | FREE: 1 board, 3 participants, 3 hrs listening/week, 7-day orb retention, no patterns, no reports | P0 |
| FR-11.2 | PRO ($12.99/mo): Unlimited boards, 10 participants each, unlimited listening, unlimited retention, pattern analysis, weekly reports, board export, no watermark | P0 |
| FR-11.3 | TEAM ($29.99/mo per board): 25 participants, API access, integrations (Slack, Notion), advanced pattern reports, priority processing | P2 |
| FR-11.4 | Payment via Stripe (subscription management) | P0 |
| FR-11.5 | Annual billing: 2 months free (17% discount) | P1 |

---

## 5. Non-Goals (Out of Scope for MVP)

1. **Native mobile app** — Mobile-web PWA first. React Native if it hits traction.
2. **Time-lapse video generation** — Requires frame-capture infrastructure. V2.
3. **Custom WebGL physics engine** — Use d3-force for MVP. Custom physics in V2 if the visual needs demand it.
4. **Real-time speaker video/avatar display** — Audio only for MVP.
5. **Integration with external tools (Slack, Notion, Jira)** — V2. Team tier feature.
6. **Multi-board merging** — Can't combine two boards into one for MVP.
7. **Public board discovery/feed** — Boards are private or shared-by-link only. No public browse.
8. **AI agent that takes actions** — Lumen observes and visualizes. It doesn't send emails, create tasks, or modify external systems. V3.
9. **Phone-as-mic multi-device** — Single device captures audio for MVP. Multi-device in V2.
10. **Custom orb types** — Fixed 5 types for MVP. Custom types in V2.

---

## 6. Design Considerations

### Visual Identity — THE Product

The visual experience IS the product. If the canvas doesn't feel alive and dreamy, nothing else matters. This section is the most critical part of the PRD.

### Aesthetic Principles
- **Dark, dreamy, cosmic**: The board should feel like staring into a nebula — deep indigo backgrounds with soft, glowing orbs
- **Alive**: Everything moves subtly. Orbs breathe. Background particles drift. New orbs float in. Nothing is static.
- **Premium**: Glassmorphism, soft shadows, smooth transitions. Not a dashboard. Not a tool. A SPACE.
- **Minimal chrome**: No toolbars, no sidebars, no menus visible by default. The canvas IS the interface. Controls appear contextually.

### Color Palette
```
Background:     #0a0a1a → #1a0a2e → #0a0a1a (deep gradient)
Orb types:
  Idea:         #4a9eff (blue glow)
  Actionable:   #22c55e (green glow)
  Question:     #eab308 (yellow glow)
  Inspiration:  #f59e0b (gold glow)
  Decision:     #f97316 (orange glow)
  Pattern:      #a855f7 (purple glow, special)
Connection lines: rgba(168, 85, 247, 0.3) (faint purple)
Text on orbs:   rgba(255, 255, 255, 0.9)
Background particles: rgba(255, 255, 255, 0.05-0.15) (varying opacity)
```

### Orb Design
```
┌─────────────────┐
│  ╭───────────╮  │   ← Soft glow ring (color by type)
│  │           │  │
│  │  "Maybe   │  │   ← Truncated text (6-8 words)
│  │  we should│  │
│  │  try..."  │  │
│  │           │  │
│  ╰───────────╯  │
│                 │
│  ●  3:42 PM     │   ← Small dot + timestamp
└─────────────────┘
```

### Expanded Orb Card (on tap)
```
┌──────────────────────────────────────┐
│  💡 IDEA                              │
│                                      │
│  "Maybe we should try a freemium     │
│  model with usage limits instead     │
│  of a free trial. The friction of    │
│  trial expiry kills conversion."     │
│                                      │
│  ────────────────────────────────    │
│  Speaker: Jordan  •  3:42 PM         │
│  Session: "Pricing Discussion"       │
│  Tags: pricing, freemium, conversion │
│                                      │
│  Related:                            │
│  ◦ "Trial-to-paid at 23%" (Mar 12)   │
│  ◦ "Competitor X uses freemium"      │
│                                      │
│  [Focus]  [Save]  [Connect]  [Dismiss]│
└──────────────────────────────────────┘
```

### The "Board Grew Overnight" Moment
When a user opens a board and new patterns have been detected:
1. Subtle notification toast: "Lumen found 2 new connections while you were away"
2. New purple pattern orbs pulse brighter than existing orbs (drawing the eye)
3. Connection lines slowly draw themselves (animated) between the linked orbs
4. User can tap the pattern orb to read the insight
5. This is the DAILY COMPELLING REASON TO OPEN THE APP

### Mobile-First UX
- Full-screen canvas (no browser chrome — PWA with `display: standalone`)
- Pinch to zoom, drag to pan
- Tap orb to expand, swipe left to dismiss, swipe right to save
- Floating "Listen" button (bottom center, pulsing when active)
- Minimal UI — everything is gesture-based

### Onboarding Flow
1. **Welcome screen**: dark canvas with particles, "Lumen" title, "Your conversations, alive"
2. **Demo Board**: pre-populated with 30-40 sample orbs from a fake startup conversation. User can interact immediately (tap, save, dismiss, zoom). FEEL THE MAGIC before committing.
3. **"Create your first board"**: Name it, optional topic
4. **"Start listening"**: First real session. Prompt: "Try talking for 60 seconds about anything — a project, an idea, a problem you're solving"
5. **Watch the orbs appear**: Real-time spawning as they talk. This is the "aha" moment.
6. **Invite participants** (optional): "Want to think together? Invite your team."

Target: from signup to first orb appearing in < 2 minutes.

---

## 7. Technical Considerations

### Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Frontend | Next.js 14+ (App Router, PWA) | SSR, mobile-web, API routes for streaming |
| Backend / Database | Convex | Real-time board state (live queries), orb storage, session data, pattern storage, cron jobs, presence |
| Auth | Clerk | Social auth, guest tokens for board viewers, participant management |
| Speech-to-Text | Deepgram Nova-2 | Real-time streaming, diarization, $0.0043/min, low latency |
| LLM Extraction | GPT-4o-mini | Fast, cheap, structured JSON output, ~$0.0001/extraction |
| Pattern Analysis | GPT-4o-mini | Weekly batch analysis with full board context |
| Embeddings | OpenAI text-embedding-3-small | Semantic similarity for orb clustering |
| Canvas Rendering | HTML5 Canvas + d3-force | Force-directed layout, performant on mobile, proven library |
| Background Animation | Canvas requestAnimationFrame | Drifting particles, gradient shifts |
| Payments | Stripe | Subscription management |
| Hosting | Vercel + Convex Cloud | Global edge, auto-scaling |

### Architecture Overview

```
┌───────────────────────────────────────────────────────────┐
│                    LUMEN APP (PWA)                         │
│                (Next.js, mobile-first, full-screen)        │
│                                                           │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              THE LIVING CANVAS                       │  │
│  │         (HTML5 Canvas + d3-force layout)             │  │
│  │                                                     │  │
│  │   •  •     •    •                                    │  │
│  │     ●        ●                                      │  │
│  │   ╱ ╲      ╱   ╲       ● (pattern orb)              │  │
│  │  ●   ●────●     ●      ╱                            │  │
│  │   ╲ ╱      ╲   ╱     ●                              │  │
│  │     ●        ●────●                                 │  │
│  │   •    •  •     •      (background particles)       │  │
│  │                                                     │  │
│  │  [Contextual controls appear on orb tap]             │  │
│  └──────────────────────┬──────────────────────────────┘  │
│                         │                                 │
│  ┌──────────┐  ┌───────┴──────┐  ┌──────────────────┐    │
│  │ Listen   │  │ Orb Interact │  │ Search / Filter   │    │
│  │ Button   │  │ Focus/Save/  │  │                   │    │
│  │          │  │ Dismiss/     │  │                   │    │
│  │ (pulsing │  │ Connect      │  │                   │    │
│  │  when    │  │              │  │                   │    │
│  │  active) │  │              │  │                   │    │
│  └────┬─────┘  └──────┬───────┘  └────────┬─────────┘    │
│       │               │                   │               │
└───────┼───────────────┼───────────────────┼───────────────┘
        │               │                   │
        ▼               ▼                   ▼
┌───────────────────────────────────────────────────────────┐
│                 CONVEX BACKEND                             │
│                                                           │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────────────┐ │
│  │ Mutations│  │ Queries  │  │ Cron Jobs               │ │
│  │          │  │ (live)   │  │                         │ │
│  │ addOrb   │  │ board    │  │ Weekly pattern analysis │ │
│  │ saveOrb  │  │ state    │  │ Weekly constellation    │ │
│  │ dismiss  │  │ orbs     │  │   report generation     │ │
│  │ connect  │  │ patterns │  │ Orb retention cleanup   │ │
│  │ focusOrb │  │ presence │  │                         │ │
│  └────┬─────┘  └────▲─────┘  └──────────┬──────────────┘ │
│       │             │                    │                 │
│       ▼             │                    ▼                 │
│  ┌──────────┐       │           ┌──────────────────┐      │
│  │ Schema   │       │           │ AI Pipeline      │      │
│  │          │       │           │                  │      │
│  │ boards   │       │           │ Deepgram (STT)   │      │
│  │ orbs     │───────┘           │ GPT-4o-mini      │      │
│  │ sessions │                   │   (extraction)   │      │
│  │ patterns │                   │ Embeddings       │      │
│  │ users    │                   │   (clustering)   │      │
│  │ presence │                   │ GPT-4o-mini      │      │
│  │ savedOrbs│                   │   (pattern find) │      │
│  └──────────┘                   └──────────────────┘      │
└───────────────────────────────────────────────────────────┘
        │                                              ▲
        ▼                                              │
┌──────────────────┐                          ┌─────────┘
│  CLERK AUTH      │                          │  STRIPE
│  (social login,  │                          │  (subscriptions)
│   guest tokens,  │                          │
│   participants)  │                          │
└──────────────────┘                          └────────────┘

┌───────────────────────────────────────────────────────────┐
│              REAL-TIME AUDIO PIPELINE                      │
│                                                           │
│  Mic → MediaRecorder → Deepgram WebSocket → Transcript    │
│    → Chunked (30-60s) → GPT-4o-mini → Structured JSON     │
│    → Convex mutation → Orb spawns on canvas               │
│                                                           │
│  Audio is NEVER stored. Transcript is temporary.          │
│  Only extracted orbs (structured data) are persisted.     │
└───────────────────────────────────────────────────────────┘
```

### Convex Schema (Draft)

```typescript
// boards
{
  _id, ownerId, name, description, theme,
  participantIds: [], viewerTokenIds: [],
  orbCount, sessionCount, totalListeningMinutes,
  plan: "free" | "pro" | "team",
  createdAt
}

// orbs
{
  _id, boardId, sessionId, type: "idea"|"actionable"|"question"|"inspiration"|"decision"|"pattern",
  content, keywords: [], embedding: [...],
  speakerLabel, confidence,
  x, y, // position on canvas (managed by force layout, but persisted for initial load)
  vx, vy, // velocity (for smooth animation on load)
  status: "active" | "saved" | "dismissed",
  connectedOrbIds: [], // pattern connections
  createdAt
}
// Indexes: by boardId + status + createdAt, by boardId + type

// sessions
{
  _id, boardId, startedBy, startedAt, endedAt,
  durationSeconds, orbCount, participantIds: [],
  transcriptExcerptCount // for debugging, not raw transcript storage
}

// patterns
{
  _id, boardId, orbIds: [], insightText,
  patternType: "recurring_theme" | "cross_session" | "unactioned" | "thematic_shift",
  confidence, createdAt
}

// presence
{
  _id, boardId, userId, cursor: {x, y}, focusedOrbId,
  lastActiveAt
}

// savedConstellations
{
  _id, boardId, userId, orbIds: [], name, createdAt
}

// weeklyReports
{
  _id, boardId, weekStart, themeSummary, topOrbs: [],
  patternCount, newOrbCount, actionableCount, unactionedCount
}
```

### GPT-4o-mini Extraction Prompt (Draft)

```
You are Lumen, an ambient intelligence extractor. You receive 
chunks of transcribed conversation and extract structured insights.

Your job: find the SIGNAL in the noise. Not every sentence contains 
an idea. Only extract genuine, meaningful items.

EXTRACTION RULES:
- Extract: ideas, actionable tasks, important questions, moments 
  of inspiration, and explicit decisions
- DO NOT extract: small talk, filler, acknowledgments, or vague 
  statements without substance
- Be specific: "try freemium model" not "discussed pricing"
- Keep content concise: 1-2 sentences max per orb
- If nothing meaningful was said in this chunk, return empty array

OUTPUT FORMAT (JSON array):
[
  {
    "type": "idea|actionable|question|inspiration|decision",
    "content": "The extracted insight in 1-2 sentences",
    "keywords": ["relevant", "tags"],
    "confidence": 0.0-1.0
  }
]

SCORING:
- 0.9+: Clear, specific, actionable insight
- 0.7-0.8: Good idea but needs refinement
- 0.5-0.6: Vague but potentially useful
- <0.5: Don't extract (filter out)
```

### Pattern Analysis Prompt (Draft)

```
You are Lumen's pattern engine. You receive all orbs from a board 
accumulated over time. Your job: find CONNECTIONS that humans missed.

Look for:
1. RECURRING THEMES: topics that appear across multiple sessions
2. CROSS-SESSION CONNECTIONS: an idea from Session A that relates 
   to an idea from Session B, even if they seem unrelated on the surface
3. UNACTIONED IDEAS: actionables that have been discussed repeatedly 
   but never marked as completed
4. THEMATIC SHIFTS: how the conversation focus has changed over time

For each pattern found, output:
{
  "orbIds": ["id1", "id2", ...],
  "insightText": "A specific, human-readable insight explaining the 
    connection. 2-3 sentences. Make it feel like a revelation.",
  "patternType": "recurring_theme|cross_session|unactioned|thematic_shift",
  "confidence": 0.0-1.0
}

Only output patterns with confidence > 0.6. Quality over quantity.
The insight text should make the user think "oh shit, I didn't 
realize that connection."
```

### Cost Analysis

| Component | Cost | Per Board/Month |
|-----------|------|-----------------|
| Deepgram Nova-2 (real-time STT) | $0.0043/min | $0.26/hour of conversation |
| GPT-4o-mini (extraction) | ~$0.0001/chunk | ~$0.005/hour of conversation |
| Embeddings (3-small) | $0.02/1M tokens | ~$0.001/orb |
| GPT-4o-mini (weekly patterns) | ~$0.02/analysis | ~$0.08/month |
| Convex Cloud | Pro tier $25/mo | Amortized across boards |
| Clerk | Free up to 10K MAU | $0.02/MAU after |
| **Total per active board (3hr/week)** | | **~$3.50/month** |
| **Pro revenue** | $12.99/month | **73% gross margin** |
| **Team revenue** | $29.99/month | **88% gross margin** |

---

## 8. Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| "Magic moment" rate | > 80% of users see first orb within 2 min of signup | Session timing data |
| 7-day retention | > 50% | Returning user cohorts |
| 30-day retention | > 40% | Returning user cohorts |
| Multi-participant boards | > 40% of boards have 2+ participants | Board participant data |
| Pattern notification open rate | > 60% | Notification analytics |
| Orb save rate | > 20% of orbs are saved (not dismissed) | Orb status data |
| Board snapshot shares | > 15% of active boards shared monthly | Share tracking |
| Free → Pro conversion | > 15% within 60 days | Stripe conversion |
| MRR at 90 days | $3,000+ | Stripe |
| Average orbs per board (30 days) | > 50 | Orb count data |

---

## 9. Open Questions

1. **Canvas performance**: Can d3-force handle 500+ orbs smoothly on mobile? Need to benchmark. If not, may need spatial partitioning or WebGL. Alternative: cap visible orbs at 100 most recent, archive older ones.
2. **Audio consent UX**: How do we make consent feel natural, not like a legal waiver? Recommend: friendly modal on first "Start Listening" — "Lumen will listen to your conversation and extract ideas. Audio is never stored. [Got it]"
3. **Orb positioning persistence**: Should orb positions be stored in Convex (so reopening a board looks the same) or recalculated each time (force layout re-runs)? Recommend: store positions, recalculate only when new orbs are added.
4. **PWA limitations**: iOS Safari has quirks with audio recording in PWA mode. May need to prompt users to use Chrome or provide a native wrapper. Need testing.
5. **Privacy compliance**: GDPR/CCPA implications of conversation processing. We don't store audio or transcripts (only extracted insights), which helps, but we need a clear privacy policy and data deletion capabilities.
6. **Deepgram vs Whisper**: Deepgram is real-time (better UX) but costs more at scale. Whisper is batch (cheaper but delayed). Recommend Deepgram for the real-time magic, optimize costs later.

---

## 10. Competitive Landscape

| Competitor | What They Do | Why We Win |
|-----------|-------------|------------|
| Otter.ai / Granola / Fireflies | Meeting transcription + summaries | Text-only. Not visual. Not cumulative. Not pattern-finding. Not dreamy. |
| Miro / FigJam | Collaborative visual boards | Manual placement. No AI extraction. No ambient listening. No pattern finding. |
| Google Mixboard | AI visual brainstorming | Session-based (not ambient). Doesn't listen. Doesn't grow over time. No pattern finding. |
| Obsidian / Roam / Logseq | Knowledge graphs / second brain | Manual entry only. No ambient capture. Not real-time. Not multi-participant listening. |
| Notion AI | Docs + AI features | Document-first. Not visual/spatial. No ambient listening. |
| Ambient.us | Org "shared brain" | Enterprise/text-based. Not visual/dreamy. Not consumer. |
| Digital gardens (concept) | Growing knowledge bases | Manual curation. No AI. Not real-time. Not multi-participant. |

**Our moat**: Ambient listening + living visual canvas + long-term pattern finding + multi-participant + dreamy UI. Nobody combines all five. The accumulated board data (switching cost) deepens the moat over time.

---

## 11. Go-To-Market Strategy (Organic, Zero Paid)

### Phase 1: Seed (Week 1-2)
- Build a DEMO BOARD and share snapshots on Twitter/X: "What if your conversations became a living constellation?"
- Post the demo board link so people can interact with it immediately
- Target: startup founders, creative teams, design studios — people who have lots of conversations and value ideas
- Post in r/productivity, r/SecondBrain, r/Notion, r/ObsidianMD

### Phase 2: Story-Driven Growth (Week 2-4)
- Create TikTok/Reels content showing the board growing in real-time during a conversation
- "We let an AI listen to our startup brainstorm for 60 days. Here's what it found."
- Show the "overnight patterns" moment — open the board, see new connections
- Share beautiful board snapshots on Twitter: "Our team's collective intelligence after 30 days of conversations"

### Phase 3: Organic Multi-Participant Growth (Week 4+)
- Each board invite = user acquisition
- Team boards create natural virality (5 people on one board = 5 users)
- Board snapshots shared on social media create curiosity
- Constellation reports (weekly) are shareable artifacts
- Product Hunt launch (timed with Phase 2 content push)

### Content Strategy
The product generates viral content organically:
- Board snapshots (visual, mysterious, beautiful)
- Pattern discoveries ("Lumen connected two ideas I forgot about")
- Time-lapse growth (V2 feature, but story-driven)
- "What our team's brain looks like" (team showcasing)

---

## 12. Build Plan for AI Agent (Claude Code)

### Phase 1: Prove the Canvas Magic (Session 1)
**CRITICAL: Build this FIRST with DUMMY DATA before any AI pipeline.**

1. Initialize Next.js 14 + Convex + Clerk project
2. Build the Canvas component:
   - Deep gradient background with drifting particles
   - d3-force simulation with 40 dummy orbs (pre-generated)
   - Orb rendering: translucent circles, color-coded, glow effect, truncated text
   - Orb physics: attraction/repulsion, gentle breathing animation
   - Pan/zoom (touch + mouse)
   - Orb spawn animation (drift in from edge)
3. Orb interactions: tap to expand card, focus, save, dismiss
4. Mobile-responsive PWA shell
5. **GATE CHECK**: Does this feel alive and dreamy? If not, iterate until it does. NOTHING ELSE MATTERS until the canvas is magical.

### Phase 2: AI Pipeline (Session 2)
1. Convex schema (boards, orbs, sessions, patterns, presence)
2. Deepgram WebSocket integration (audio capture → real-time transcription)
3. Next.js API route: transcript chunk → GPT-4o-mini → structured JSON → Convex mutation
4. Real-time orb spawning: new orbs appear on canvas as conversation happens
5. "Start Listening" / "Pause Listening" UI with consent modal
6. Session management (start, end, duration tracking)
7. Embeddings generation on orb creation
8. Free tier limits enforcement (3 hrs/week, 7-day retention)

### Phase 3: Multi-Participant + Patterns (Session 3)
1. Board sharing: invite links, participant roles, guest viewer mode
2. Real-time presence (Convex live queries): cursors, focused orb sync
3. Pattern analysis cron job (weekly, GPT-4o-mini)
4. Pattern orb visualization (purple orbs with connection lines)
5. "Board grew overnight" notification system
6. Board snapshot generation (server-side PNG)
7. Weekly constellation report
8. Search and filter
9. Stripe integration (Pro + Team tiers)
10. Landing page + deploy

---

## Appendix A: Orb Type Reference

| Type | Color | Icon | Description | Example |
|------|-------|------|-------------|---------|
| Idea | Blue | 💡 | A concept or proposal worth exploring | "What if we offered a team plan at $29.99?" |
| Actionable | Green | ✅ | A specific task someone should do | "Jordan to research competitor pricing by Friday" |
| Question | Yellow | ❓ | An important question that needs answering | "Why is our trial-to-paid conversion only 23%?" |
| Inspiration | Gold | ✨ | A spark of creative thinking | "The onboarding flow should feel like unwrapping a gift" |
| Decision | Orange | 🎯 | A choice that was made | "We're going with the freemium model" |
| Pattern | Purple | 🔮 | AI-detected connection between ideas | "Your 'pricing' discussions from 4 sessions connect to the 'competitor analysis' from March" |

---

## Appendix B: Pricing Detail

| Tier | Price | Boards | Participants | Listening | Retention | Patterns | Reports |
|------|-------|--------|-------------|-----------|-----------|----------|---------|
| Free | $0 | 1 | 3 | 3 hrs/week | 7 days | ❌ | ❌ |
| Pro | $12.99/mo | Unlimited | 10/board | Unlimited | Unlimited | ✅ | ✅ |
| Team | $29.99/mo/board | 1/team | 25/board | Unlimited | Unlimited | ✅ Advanced | ✅ |

**Annual billing**: 2 months free (17% discount).

---

*PRD generated by Shadow Board Meeting v3 — 2026-06-13. The Living Board edition. Gengar. Shadow. Loyal. ::]*
