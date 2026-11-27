// Night screen: dark, low-contrast clock with a short preview of the next day.
import { html, nothing } from 'lit';
import { fmtTime, longDate } from '../dates.js';
import { eventsOn } from '../events.js';
import { weatherIcon } from '../icons.js';
import { avatarsFor, colorsFor } from './parts.js';

const MAX_EVENTS = 4;

/**
 * @param ctx      card context (now, weather, cals, people, who)
 * @param preview  {date, label, events}
 * @param onWake   tap handler
 */
export function renderNight(ctx, preview, onWake) {
  const [clock, meridiem] = fmtTime(ctx.now).split(' ');
  const evs = eventsOn(preview.events, preview.date);
  const w = ctx.weather;
  return html`<div class="night" @click=${onWake} role="button" aria-label="Tap to wake the calendar">
    <div class="n-time">${clock}<small>${meridiem}</small></div>
    <div class="n-date serif">${longDate(ctx.now)}</div>
    ${w ? html`<div class="n-wx">${weatherIcon(w.state)}${Math.round(w.attributes.temperature)}°</div>` : nothing}
    <div class="n-tom">
      <div class="n-lbl">${preview.label}</div>
      ${evs.length ? evs.slice(0, MAX_EVENTS).map((e) => html`<div class="n-ev">
          <span class="tm">${e.allDay || e.first < preview.date ? 'All day' : fmtTime(e.start)}</span>
          ${ctx.who(e).length ? avatarsFor(e, ctx) : html`<i class="dot" style="background:${colorsFor(e, ctx).ink}"></i>`}
          <span class="t">${e.summary}</span></div>`) : html`<div class="n-ev empty">Nothing planned</div>`}
      ${evs.length > MAX_EVENTS ? html`<div class="n-more">+${evs.length - MAX_EVENTS} more</div>` : nothing}
    </div>
    <div class="n-hint">Tap to wake</div>
  </div>`;
}
