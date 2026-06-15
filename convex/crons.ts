import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

/**
 * Lumen scheduled jobs:
 *  - presence reaped every minute (FR real-time presence cleanup)
 *  - free-tier retention sweep daily (FR-11.1)
 *  - usage counters rolled weekly
 *  - pattern analysis + constellation reports weekly (Sunday, the "board grew
 *    overnight" moment — FR-5.3 / FR-9.1)
 */
const crons = cronJobs();

crons.interval("presence-reap", { seconds: 60 }, internal.presence.reapStale);

crons.daily(
  "retention-cleanup",
  { hourUTC: 4, minuteUTC: 17 },
  internal.ai.sweeps.retentionSweep,
);

// Weekly cadence: Monday 00:13 UTC rolls usage; Sunday 03:07 UTC runs the
// pattern + report sweeps so boards feel "alive" when users open them Monday.
crons.weekly(
  "usage-reset",
  { dayOfWeek: "monday", hourUTC: 0, minuteUTC: 13 },
  internal.users.resetWeeklyUsage,
);

crons.weekly(
  "pattern-sweep",
  { dayOfWeek: "sunday", hourUTC: 3, minuteUTC: 7 },
  internal.ai.sweeps.patternSweep,
);

crons.weekly(
  "report-sweep",
  { dayOfWeek: "sunday", hourUTC: 3, minuteUTC: 23 },
  internal.ai.sweeps.reportSweep,
);

export default crons;
