// Day view: big date panel on the left, the day's events on the right.
import { html, nothing } from 'lit';
import { DAYS, fmtTime, MONTHS, sod, ymd } from '../dates.js';
import { eventsOn } from '../events.js';
import { ICON, weatherIcon } from '../icons.js';
import { eventCard } from './parts.js';

function renderDinner(ctx, key) {
  const meals = ctx.meals.byDate.get(key) || [];
  return html`<div class="ddin"><div class="lbl2">Dinner</div>
    ${meals.map((m) => html`<button class="meal" @click=${() => ctx.on.openMeal(key, m.uid)}>${ICON.meal}<span>${m.dish}</span></button>`)}
    ${meals.length ? nothing : html`<button class="meal add" @click=${() => ctx.on.openMeal(key)}>${ICON.meal}Plan dinner</button>`}
  </div>`;
}

export function renderDay(ctx) {
  const d = sod(ctx.anchor);
  const evs = eventsOn(ctx.events, d);
  const f = ctx.forecast[ymd(d)];
  const isToday = +d === +ctx.today;
  return html`<div class="dv">
    <div class="dl">
      <div class="wd">${isToday ? 'Today · ' : ''}${DAYS[d.getDay()]}</div>
      <div class="big serif">${d.getDate()}</div>
      <div class="mon serif">${MONTHS[d.getMonth()]} ${d.getFullYear()}</div>
      ${f ? html`<div class="wxbig">${weatherIcon(f.c)}<span>${f.hi}°${f.lo != null ? html`<span class="lo"> / ${f.lo}°</span>` : nothing}</span></div>` : nothing}
      ${ctx.meals ? renderDinner(ctx, ymd(d)) : nothing}
      <button class="btn primary" @click=${() => ctx.on.add(ymd(d))}>${ICON.plus}Add event</button>
    </div>
    <div class="dr">${evs.length
    ? evs.map((e) => html`<div class="row-ev">
          <div class="tcol">${e.allDay || e.first < d ? 'All day' : fmtTime(e.start)}</div>${eventCard(e, ctx)}</div>`)
    : html`<div class="bigempty"><div class="serif">Nothing planned</div>Tap “Add event” to put something on the calendar.</div>`}
    </div>
  </div>`;
}
