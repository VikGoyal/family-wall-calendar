// Week view: seven Skylight-style columns.
import { html } from 'lit';
import { addDays, DAYS, short3, weekStart, ymd } from '../dates.js';
import { eventsOn } from '../events.js';
import { ICON } from '../icons.js';
import { eventCard, stop, weatherSmall } from './parts.js';

export function renderWeek(ctx) {
  const ws = weekStart(ctx.anchor, ctx.cfg.first_day);
  return html`<div class="wk">${[...Array(7)].map((_, c) => renderColumn(ctx, addDays(ws, c)))}</div>`;
}

/** Dinner strip under the day header: the plan, or a faint "+ Dinner". */
function renderMeal(ctx, key) {
  const meals = ctx.meals.byDate.get(key) || [];
  if (!meals.length) return html`<button class="meal add" @click=${stop(() => ctx.on.openMeal(key))}>${ICON.meal}Dinner</button>`;
  return html`<div class="meals">${meals.map((m) => html`<button class="meal" @click=${stop(() => ctx.on.openMeal(key, m.uid))}>${ICON.meal}<span>${m.dish}</span></button>`)}</div>`;
}

function renderColumn(ctx, d) {
  const evs = eventsOn(ctx.events, d);
  const key = ymd(d);
  return html`<div class="col ${+d === +ctx.today ? 'today' : ''}">
    <div class="colh">
      <div class="wd">${short3(DAYS[d.getDay()])}</div>
      <div class="n serif">${d.getDate()}</div>
      <div class="meta"><span class="cnt">${evs.length ? `${evs.length} event${evs.length > 1 ? 's' : ''}` : ''}</span>
        ${weatherSmall(ctx.forecast[key])}</div>
      <button class="plus" aria-label="Add event" @click=${stop(() => ctx.on.add(key))}>${ICON.plus}</button>
    </div>
    ${ctx.meals ? renderMeal(ctx, key) : ''}
    <div class="colb" @click=${() => ctx.on.openDay(key)}>
      ${evs.length ? evs.map((e) => eventCard(e, ctx)) : html`<div class="empty">—</div>`}
    </div>
  </div>`;
}
