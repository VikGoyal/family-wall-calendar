// Month-grid layout: how many event rows fit in a week, and which row
// ("lane") each event goes in. Pure functions; no DOM.
import { addDays, dayDiff } from './dates.js';
import { isSpan } from './events.js';

/**
 * Sizes of one week row, in em. The CSS (styles.js) is generated from these,
 * so the layout math and the drawn grid can't drift apart.
 */
export const MONTH_METRICS = { dayHeader: 1.9, item: 1.3, gap: 0.16 };

/** How many event rows fit in a week row of `rowPx` pixels at font size `fontPx`. */
export function slotsFor(rowPx, fontPx) {
  const { dayHeader, item, gap } = MONTH_METRICS;
  // rows: header, N items, filler — with a row gap between each.
  // +1e-6 so a row that fits exactly N items isn't rounded down to N-1 by float error.
  const n = Math.floor((rowPx - (dayHeader + gap) * fontPx - 1) / ((item + gap) * fontPx) + 1e-6);
  return Math.max(1, Math.min(12, n));
}

/**
 * Lay out one week of the month grid.
 *
 * Every event gets a lane (row). Bars (all-day / multi-day) are placed first,
 * longest first, so they line up across days; timed events fill the gaps.
 * A day whose events don't fit shows `slots - 1` lanes plus "+N more".
 *
 * @param {Array} events   visible events (any range; filtered here)
 * @param {Date} ws        first day of the week
 * @param {number} slots   event rows available per day
 * @returns {{shown: Array<{e, c0, c1, lane, span, contLeft, contRight}>, hidden: number[]}}
 *          c0/c1 = first/last column (0–6); hidden[c] = events not shown on day c
 */
export function layoutWeek(events, ws, slots) {
  const we = addDays(ws, 6);
  const items = events
    .filter((e) => e.first <= we && e.last >= ws)
    .map((e) => ({
      e,
      c0: Math.max(0, dayDiff(ws, e.first)),
      c1: Math.min(6, dayDiff(ws, e.last)),
      span: isSpan(e),
      contLeft: e.first < ws,
      contRight: e.last > we,
    }))
    .sort((a, b) => (b.span - a.span) || (a.c0 - b.c0) || ((b.c1 - b.c0) - (a.c1 - a.c0))
      || (a.e.start - b.e.start) || a.e.summary.localeCompare(b.e.summary));

  const occupied = []; // occupied[lane][col]
  for (const it of items) {
    let lane = 0;
    for (; ; lane++) {
      occupied[lane] = occupied[lane] || Array(7).fill(false);
      let free = true;
      for (let c = it.c0; c <= it.c1 && free; c++) free = !occupied[lane][c];
      if (free) break;
    }
    for (let c = it.c0; c <= it.c1; c++) occupied[lane][c] = true;
    it.lane = lane;
  }

  // Per day: if it needs more lanes than fit, keep the last lane for "+N more".
  const need = Array(7).fill(0);
  for (const it of items) for (let c = it.c0; c <= it.c1; c++) need[c] = Math.max(need[c], it.lane + 1);
  const limit = need.map((n) => (n > slots ? slots - 1 : slots));

  const shown = [];
  const hidden = Array(7).fill(0);
  for (const it of items) {
    let max = slots;
    for (let c = it.c0; c <= it.c1; c++) max = Math.min(max, limit[c]);
    if (it.lane < max) shown.push(it);
    else for (let c = it.c0; c <= it.c1; c++) hidden[c]++;
  }
  return { shown, hidden };
}
