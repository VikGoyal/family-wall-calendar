// Feedback from the wall: a problem or an idea, saved as an item on a Home
// Assistant to-do list (config `feedback.todo`). Nothing leaves the house; the
// list is an inbox that someone later turns into issues and plans.
//
// The item's notes end with a "---" block of `Key: value` lines (kind, who,
// screen, version, display, time), so whoever reads the list can reproduce it.

export const KINDS = [['problem', 'Problem'], ['idea', 'Idea']];
const LABEL = Object.fromEntries(KINDS);
export const MAX_TEXT = 2000;
const SUMMARY_LEN = 70;

/** First line of the text, shortened on a word boundary. */
function headline(text) {
  const line = text.split('\n').map((s) => s.trim()).find(Boolean) || '';
  if (line.length <= SUMMARY_LEN) return line;
  const cut = line.slice(0, SUMMARY_LEN);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > 40 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * The to-do item for a feedback form, or {error}.
 * @param {{kind: string, from?: string, text: string}} f
 * @param {{screen: string, version: string, display: string, now: Date}} ctx
 * @returns {{item: string, description: string} | {error: string}}
 */
export function feedbackItem(f, ctx) {
  const text = String(f.text || '').trim();
  if (!LABEL[f.kind]) return { error: 'Pick Problem or Idea' };
  if (text.length < 3) return { error: f.kind === 'idea' ? 'Describe the idea first' : 'Describe what went wrong first' };
  if (text.length > MAX_TEXT) return { error: `Keep it under ${MAX_TEXT} characters` };
  const meta = [
    ['Kind', LABEL[f.kind]],
    ['From', f.from || ''],
    ['Screen', ctx.screen],
    ['Version', ctx.version],
    ['Display', ctx.display],
    ['Sent', stamp(ctx.now)],
  ].filter(([, v]) => v);
  return {
    item: `${LABEL[f.kind]}: ${headline(text)}`,
    description: `${text}\n\n---\n${meta.map(([k, v]) => `${k}: ${v}`).join('\n')}`,
  };
}

/** Read an item back: {kind, from, text, meta}. Inverse of feedbackItem (for tools and tests). */
export function parseFeedback(description) {
  const s = String(description || '');
  const at = s.lastIndexOf('\n---\n');
  const text = (at < 0 ? s : s.slice(0, at)).trim();
  const meta = {};
  if (at >= 0) {
    for (const line of s.slice(at + 5).split('\n')) {
      const m = line.match(/^([A-Za-z]+): (.*)$/);
      if (m) meta[m[1].toLowerCase()] = m[2];
    }
  }
  const kind = Object.keys(LABEL).find((k) => LABEL[k] === meta.kind) || null;
  return { kind, from: meta.from || null, text, meta };
}
