// Quick add: read a typed sentence like "Maya pediatrician Tue 10am" into form
// fields. Plain rules, no network. What isn't recognised stays in the title.
//
//   dates     today, tonight, tomorrow, (next|this) Tue, Dec 5, 5th Dec, 12/5, the 5th, in 3 days
//   times     10am, 10:30, at 3, noon, 3-4pm, 9:15 to 10, all day
//   length    for 2 hours, for 45 min, for an hour
//   repeats   every week, weekly, every other week, every 2 weeks, monthly, every Tue
//   place     "... at Town Field" (after the other parts are taken out)
//   calendar  #kids (any calendar name, prefix is enough)
import { addDays, fromMinutes, sod, weekStart, ymd } from './dates.js';

const WEEKDAYS = [
  ['sunday', 'sun'], ['monday', 'mon'], ['tuesday', 'tues', 'tue'], ['wednesday', 'weds', 'wed'],
  ['thursday', 'thurs', 'thur', 'thu'], ['friday', 'fri'], ['saturday', 'sat'],
];
const WD_RE = WEEKDAYS.flat().join('|');
const MONTH_RE = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const MONTHS3 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const ORD = '(?:st|nd|rd|th)?';
const AMPM = '(a\\.?m\\.?|p\\.?m\\.?|a|p)';
const B = '(?<![\\p{L}\\d])'; // word start (works for words next to punctuation)
const E = '(?![\\p{L}\\d])'; // word end

const wdIndex = (w) => WEEKDAYS.findIndex((names) => names.includes(w.toLowerCase()));
const monthIndex = (m) => MONTHS3.indexOf(m.toLowerCase().slice(0, 3));

/** Hour + minutes + am/pm -> minutes after midnight. Bare 1–6 means afternoon (nobody books 3 AM). */
function clock(h, m, mer) {
  let hour = Number(h);
  const min = Number(m || 0);
  if (hour > 23 || min > 59) return null;
  const p = mer ? mer[0].toLowerCase() : null;
  if (p === 'p' && hour < 12) hour += 12;
  else if (p === 'a' && hour === 12) hour = 0;
  else if (!p && hour >= 1 && hour <= 6) hour += 12;
  return hour * 60 + min;
}

/** The next date with this month/day on or after today (or in `year`). */
function monthDay(mi, day, year, today) {
  if (day < 1 || day > 31) return null;
  let d = new Date(year || today.getFullYear(), mi, day);
  if (d.getMonth() !== mi) return null; // Feb 30
  if (!year && d < today) d = new Date(today.getFullYear() + 1, mi, day);
  return d;
}

/**
 * @param {string} text   what was typed
 * @param {Date} now
 * @param {{calendars?: {i:number,name:string}[], firstDay?: number}} opts
 * @returns {{title: string, fields: object}}  fields only holds what was recognised:
 *   date ('YYYY-MM-DD'), allDay, start/end ('HH:MM'), dur (minutes), rep (rrule), loc, ci
 */
export function parseQuick(text, now, { calendars = [], firstDay = 1 } = {}) {
  const today = sod(now);
  const fields = {};
  let s = ` ${String(text || '')} `;
  // Remove a match (first one only) and hand its groups to `fn`.
  const take = (re, fn) => {
    const m = new RegExp(re, 'iu').exec(s);
    if (!m) return false;
    if (fn(m) === false) return false;
    s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`;
    return true;
  };

  // Calendar tag: #kids
  take(`${B}#([\\p{L}\\d]+)`, (m) => {
    const t = m[1].toLowerCase();
    const cal = calendars.find((c) => c.name.toLowerCase().startsWith(t));
    if (!cal) return false;
    fields.ci = cal.i;
  });

  // Repeats (before weekdays, so "every Tue" also sets the day).
  take(`${B}(?:every\\s+(?:other|2(?:nd)?)\\s+weeks?|every\\s+two\\s+weeks|biweekly|fortnightly)${E}`, () => { fields.rep = 'FREQ=WEEKLY;INTERVAL=2'; });
  if (!fields.rep) take(`${B}(?:every\\s+week|weekly)${E}`, () => { fields.rep = 'FREQ=WEEKLY'; });
  if (!fields.rep) take(`${B}(?:every\\s+month|monthly)${E}`, () => { fields.rep = 'FREQ=MONTHLY'; });
  if (!fields.rep) {
    take(`${B}every\\s+(${WD_RE})s?${E}`, (m) => {
      fields.rep = 'FREQ=WEEKLY';
      s = s.replace(m[0], ` ${m[1]} `); // leave the weekday for the date rules
      return false;
    });
  }

  // All day
  take(`${B}all[\\s-]?day${E}`, () => { fields.allDay = true; });

  // Time range: 3-4pm, 9:15 to 10, from 2 until 5:30pm
  take(`${B}(?:from\\s+|at\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*${AMPM}?\\s*(?:-|–|to|until|till)\\s*(\\d{1,2})(?::(\\d{2}))?\\s*${AMPM}?${E}`, (m) => {
    const [, h1, m1, a1, h2, m2, a2] = m;
    if (!a1 && !a2 && !m1 && !m2 && !/^\s*(from|at)/i.test(m[0])) return false; // "3-4 kids" isn't a time
    let end = clock(h2, m2, a2);
    let start = clock(h1, m1, a1 || a2);
    if (start == null || end == null) return false;
    if (!a1 && a2 && start > end) start = clock(h1, m1, a2[0].toLowerCase() === 'p' ? 'a' : 'p'); // 11-1pm
    if (end <= start && !a2) end += 12 * 60;
    if (end <= start || end > 24 * 60) return false;
    Object.assign(fields, { start: fromMinutes(start), end: fromMinutes(Math.min(end, 23 * 60 + 55)), dur: end - start });
  });

  // Single time: 10am, 10:30, at 3, noon
  if (!fields.start) {
    take(`${B}(?:at\\s+|@\\s*)?(noon|midday)${E}`, () => { fields.start = '12:00'; });
  }
  if (!fields.start) {
    take(`${B}(?:at\\s+|@\\s*)?(\\d{1,2})(?::(\\d{2}))?\\s*${AMPM}${E}`, (m) => {
      const t = clock(m[1], m[2], m[3]);
      if (t == null) return false;
      fields.start = fromMinutes(t);
    });
  }
  if (!fields.start) {
    take(`${B}(?:(?:at|@)\\s*(\\d{1,2})(?::(\\d{2}))?|(\\d{1,2}):(\\d{2}))${E}`, (m) => {
      const t = m[1] ? clock(m[1], m[2]) : clock(m[3], m[4]);
      if (t == null) return false;
      fields.start = fromMinutes(t);
    });
  }

  // Length: for 2 hours, for 45 min, for an hour, for 1.5h
  take(`${B}for\\s+(an?|half\\s+an|\\d+(?:\\.\\d+)?)\\s*(hours?|hrs?|h|minutes?|mins?|m)${E}`, (m) => {
    const n = /^an?$/i.test(m[1]) ? 1 : /^half/i.test(m[1]) ? 0.5 : Number(m[1]);
    const mins = Math.round(/^h/i.test(m[2]) ? n * 60 : n);
    if (!(mins > 0 && mins <= 24 * 60)) return false;
    fields.dur = mins;
  });

  // Dates
  const setDate = (d) => { if (!d) return false; fields.date = ymd(d); return true; };
  take(`${B}(?:on\\s+)?(today|tonight|tomorrow|tmrw|tmr)${E}`, (m) => {
    const w = m[1].toLowerCase();
    if (w === 'tonight' && !fields.start) fields.start = '19:00';
    return setDate(w === 'today' || w === 'tonight' ? today : addDays(today, 1));
  })
  || take(`${B}in\\s+(\\d{1,3}|a|an|one|two|three)\\s+(days?|weeks?)${E}`, (m) => {
    const n = { a: 1, an: 1, one: 1, two: 2, three: 3 }[m[1].toLowerCase()] || Number(m[1]);
    return setDate(addDays(today, /^w/i.test(m[2]) ? n * 7 : n));
  })
  || take(`${B}(?:on\\s+)?(${MONTH_RE})\\.?\\s+(\\d{1,2})${ORD}(?:,?\\s+(\\d{4}))?${E}`, (m) => setDate(monthDay(monthIndex(m[1]), Number(m[2]), m[3] && Number(m[3]), today)))
  || take(`${B}(?:on\\s+)?(?:the\\s+)?(\\d{1,2})${ORD}\\s+(?:of\\s+)?(${MONTH_RE})(?:,?\\s+(\\d{4}))?${E}`, (m) => setDate(monthDay(monthIndex(m[2]), Number(m[1]), m[3] && Number(m[3]), today)))
  || take(`${B}(?:on\\s+)?(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{2,4}))?${E}`, (m) => {
    const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : null;
    return setDate(monthDay(Number(m[1]) - 1, Number(m[2]), y, today));
  })
  || take(`${B}(?:on\\s+)?(next|this)?\\s*(${WD_RE})${E}`, (m) => {
    const target = wdIndex(m[2]);
    let d;
    if (m[1] && m[1].toLowerCase() === 'next') {
      d = addDays(weekStart(today, firstDay), 7 + ((target - firstDay + 7) % 7));
    } else {
      d = addDays(today, (target - today.getDay() + 7) % 7);
    }
    return setDate(d);
  })
  || take(`${B}on\\s+the\\s+(\\d{1,2})${ORD}${E}`, (m) => {
    const day = Number(m[1]);
    let d = monthDay(today.getMonth(), day, today.getFullYear(), today);
    if (!d || d < today) d = monthDay((today.getMonth() + 1) % 12, day, today.getMonth() === 11 ? today.getFullYear() + 1 : today.getFullYear(), today);
    return setDate(d);
  });

  // Fill in the end of a single time.
  if (fields.start && !fields.end) {
    const dur = fields.dur || 60;
    fields.end = fromMinutes(Math.min(23 * 60 + 55, Number(fields.start.slice(0, 2)) * 60 + Number(fields.start.slice(3)) + dur));
    fields.dur = dur;
  }
  if (fields.start) fields.allDay = false;

  // Place: whatever follows " at " once dates and times are gone.
  take(`\\s(?:at|@)\\s+(\\p{L}[^]*?)\\s*$`, (m) => { fields.loc = m[1].replace(/[\s,]+$/, ''); });

  let title = s.replace(/\s{2,}/g, ' ').trim()
    .replace(/^(?:on|at|from|for|[,–-])\s+/i, '')
    .replace(/[\s,–-]+(?:on|at|from|for)?$/i, '')
    .replace(/\s+([,.!?])/g, '$1')
    .trim();
  if (title) title = title[0].toUpperCase() + title.slice(1);
  return { title, fields };
}
