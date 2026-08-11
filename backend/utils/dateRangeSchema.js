import { z } from 'zod';

/**
 * A "to" date in a date-range filter almost always comes from an
 * `<input type="date">` picker sending a date-only string (e.g. "2026-08-11"),
 * which parses to midnight UTC on that day. Used naively as `$lte`, that
 * silently excludes everything that happened later that same day — not what
 * a user picking an end date expects. This bumps it to the last instant of
 * that day so "to Aug 11" actually includes all of Aug 11.
 */
export const endOfDayDateTo = z.coerce
  .date()
  .optional()
  .transform((date) => {
    if (!date) return date;
    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);
    return endOfDay;
  });
