// Month view: whole weeks, big day squares, lane-packed event bars.
import { html, nothing } from 'lit';
import { addDays, DAYS, fmtTimeShort, monthGrid, MONTHS, short3, ymd } from '../dates.js';
import { isPast } from '../events.js';
import { layoutWeek } from '../layout.js';
import { avatarsFor, colorsFor, stop, weatherSmall } from './parts.js';

/**
 * ctx.slots is null until the card has measured the grid; until then the
 * empty grid is drawn (so it can be measured) without events.
 */
export function renderMonth(ctx) {
  const { cfg, anchor, today, slots } = ctx;
  const grid = monthGrid(anchor, cfg.first_day);
  const weekdays = [...Array(7)].map((_, i) => short3(DAYS[(cfg.first_day + i) % 7]));
  const weeks = [...Array(grid.weeks)].map((_, w) => addDays(grid.start, w * 7));
  return html`
    <div class="wdays">${weekdays.map((d) => html`<div>${d}</div>`)}</div>
    <div class="mgrid" data-weeks=${grid.weeks}>${weeks.map((ws) => renderWeekRow(ctx, ws, anchor.getMonth(), today, slots))}</div>`;
}

function renderWeekRow(ctx, ws, month, today, slots) {
  const days = [...Array(7)].map((_, c) => addDays(ws, c));
  const cls = (d) => [d.getMonth() !== month ? 'out' : '', +d === +today ? 'today' : '', d < today ? 'past' : ''].join(' ');
  const layout = slots ? layoutWeek(ctx.events, ws, slots) : { shown: [], hidden: Array(7).fill(0) };
  return html`<div class="week" style="--slots:${slots || 1}">
    ${days.map((d, c) => html`<div class="cell c${c} ${cls(d)}" style="grid-column:${c + 1}" @click=${() => ctx.on.openDay(ymd(d))}></div>`)}
    ${days.map((d, c) => html`<div class="dn ${cls(d)}" style="grid-column:${c + 1}">
      <span class="num">${d.getDate() === 1 ? `${short3(MONTHS[d.getMonth()])} ` : ''}${d.getDate()}</span>
      ${weatherSmall(ctx.forecast[ymd(d)])}</div>`)}
    ${layout.shown.map((it) => renderChip(ctx, it))}
    ${layout.hidden.map((n, c) => (n ? html`<div class="more" style="grid-column:${c + 1};grid-row:${slots + 1}"
        @click=${stop(() => ctx.on.openDay(ymd(days[c])))}>+${n} more</div>` : nothing))}
  </div>`;
}

function renderChip(ctx, it) {
  const { e } = it;
  const cal = colorsFor(e, ctx);
  const cls = ['ev', it.contLeft ? 'cl' : '', it.contRight ? 'cr' : '', isPast(e, ctx.now) ? 'past' : ''].join(' ');
  const style = `grid-column:${it.c0 + 1}/span ${it.c1 - it.c0 + 1};grid-row:${it.lane + 2};background:${it.span ? cal.bg : cal.soft}`;
  return html`<div class=${cls} style=${style} @click=${stop(() => ctx.on.openEvent(e.id))}>
    ${avatarsFor(e, ctx, 'mini')}
    ${it.span ? nothing : html`<span class="tm" style="color:${cal.ink}">${fmtTimeShort(e.start)}</span>`}
    <span class="t">${e.summary}</span>
  </div>`;
}
