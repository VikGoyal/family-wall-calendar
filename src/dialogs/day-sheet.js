// Dialog listing everything on one day, with an "Add event" button.
import { html } from 'lit';
import { longDate, medDate, parseYmd } from '../dates.js';
import { eventsOn } from '../events.js';
import { ICON } from '../icons.js';
import { eventCard } from '../views/parts.js';

export function renderDaySheet(ctx, date) {
  const d = parseYmd(date);
  const evs = eventsOn(ctx.dayEvents(d), d);
  return html`
    <div class="sh"><h2 class="serif">${longDate(d)}</h2>
      <button class="x" aria-label="Close" @click=${ctx.on.closeModal}>${ICON.close}</button></div>
    <div class="dlist">${evs.length
    ? evs.map((e) => eventCard(e, { ...ctx, on: { ...ctx.on, openEvent: (id) => ctx.on.openEvent(id, date) } }, { dimPast: false }))
    : html`<div class="hint">Nothing on the calendar yet.</div>`}</div>
    <div class="actions"><button class="btn primary" @click=${() => ctx.on.add(date)}>${ICON.plus}Add event on ${medDate(d)}</button></div>`;
}
