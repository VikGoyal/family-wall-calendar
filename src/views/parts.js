// Small templates shared by several views.
import { html, nothing } from 'lit';
import { weatherIcon } from '../icons.js';
import { isPast, whenShort } from '../events.js';
import { avatar } from '../avatars.js';

/** Click handler that doesn't bubble to the day behind it. */
export const stop = (fn) => (ev) => { ev.stopPropagation(); fn(); };

/** "☁ 42°/32°" for a forecast entry, or nothing. */
export const weatherSmall = (f) => (f ? html`<span class="wx">${weatherIcon(f.c)}${f.hi}°${f.lo != null
  ? html`<span class="lo">/${f.lo}°</span>` : nothing}</span>` : nothing);

/**
 * Colors for an event: the person's when it's about exactly one person
 * (so each child stands out), otherwise its calendar's.
 */
export function colorsFor(e, ctx) {
  const who = ctx.who(e);
  return who.length === 1 ? ctx.people[who[0]] : ctx.cals[e.ci];
}

/** Avatars of the people an event is about, or nothing. */
export function avatarsFor(e, ctx, cls = '') {
  const who = ctx.who(e);
  return who.length ? html`<span class="avs ${cls}">${who.map((i) => avatar(ctx.people[i]))}</span>` : nothing;
}

/** Pastel event card used by week view, day view and the day dialog. */
export function eventCard(e, ctx, { dimPast = true } = {}) {
  const cal = ctx.cals[e.ci];
  const col = colorsFor(e, ctx);
  const past = dimPast && isPast(e, ctx.now);
  const who = ctx.who(e).length;
  return html`<div class="card ${past ? 'past' : ''} ${who ? `has-who who-${Math.min(who, 3)}` : ''}" style="background:${e.allDay ? col.bg : col.soft}"
      @click=${stop(() => ctx.on.openEvent(e.id))}>
    ${who ? avatarsFor(e, ctx, 'who') : html`<i class="badge" style="background:${cal.ink}">${cal.name[0]}</i>`}
    <div class="ct">${e.summary}</div>
    <div class="cm">${whenShort(e)}</div>
    ${e.location ? html`<div class="cl">${e.location.split(',')[0]}</div>` : nothing}
  </div>`;
}
