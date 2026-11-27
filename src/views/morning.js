// Morning briefing: one calm screen with what the family needs before leaving
// the house. Shown in the morning window when nobody is using the tablet.
import { html, nothing } from 'lit';
import { fmtTime, longDate, ymd } from '../dates.js';
import { eventsOn } from '../events.js';
import { weatherIcon, ICON } from '../icons.js';
import { avatar } from '../avatars.js';
import { avatarsFor, colorsFor } from './parts.js';

const MAX_EVENTS = 7;
const MAX_CHORES = 4;

function greeting(now) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** @param onDismiss  tap anywhere: open the calendar */
export function renderMorning(ctx, onDismiss) {
  const today = ctx.today;
  const evs = eventsOn(ctx.dayEvents(today), today);
  const allDay = evs.filter((e) => e.allDay || e.first < today);
  const timed = evs.filter((e) => !(e.allDay || e.first < today));
  const upcoming = timed.filter((e) => e.end > ctx.now);
  const shown = upcoming.length ? upcoming : timed;
  const w = ctx.weather;
  const f = ctx.forecast[ymd(today)];
  const dinner = ctx.meals ? ctx.meals.byDate.get(ymd(today)) || [] : [];
  return html`<div class="mo" @click=${onDismiss} role="button" aria-label="Open the calendar">
    <section class="mo-hero">
      <div class="mo-hi serif">${greeting(ctx.now)}</div>
      <div class="mo-date">${longDate(ctx.now)}</div>
      <div class="mo-time">${fmtTime(ctx.now)}</div>
      ${w ? html`<div class="mo-wx">${weatherIcon(w.state)}<div><b>${Math.round(w.attributes.temperature)}°</b>
          ${f ? html`<span>High ${f.hi}°${f.lo != null ? ` · Low ${f.lo}°` : ''}</span>` : nothing}</div></div>` : nothing}
      ${ctx.meals ? html`<div class="mo-card">
          <div class="mo-lbl">Dinner tonight</div>
          <div class="mo-dinner">${dinner.length ? dinner.map((m) => m.dish).join(' · ') : html`<span class="muted">Not planned yet</span>`}</div>
        </div>` : nothing}
    </section>
    <section class="mo-col">
      <div class="mo-lbl">Today</div>
      ${allDay.length ? html`<div class="mo-tags">${allDay.map((e) => {
    const c = colorsFor(e, ctx);
    return html`<span class="mo-tag" style="background:${c.bg};color:${c.ink}">${e.summary}</span>`;
  })}</div>` : nothing}
      ${shown.length ? shown.slice(0, MAX_EVENTS).map((e) => html`<div class="mo-ev ${e.end <= ctx.now ? 'past' : ''}">
          <span class="tm">${fmtTime(e.start)}</span>
          ${ctx.who(e).length ? avatarsFor(e, ctx) : html`<i class="dot" style="background:${colorsFor(e, ctx).ink}"></i>`}
          <span class="t">${e.summary}${e.location ? html`<small>${e.location.split(',')[0]}</small>` : nothing}</span>
        </div>`) : html`<div class="mo-empty">${allDay.length ? 'No timed plans today' : 'Nothing planned — enjoy the day'}</div>`}
      ${shown.length > MAX_EVENTS ? html`<div class="mo-more">+${shown.length - MAX_EVENTS} more</div>` : nothing}
    </section>
    ${ctx.cfg.chores.length ? html`<section class="mo-col">
      <div class="mo-lbl">Chores today</div>
      ${ctx.cfg.chores.filter((l) => !l.pool).map((list) => renderChoreList(ctx, list))}
      ${ctx.cfg.chores.filter((l) => l.pool).map((list) => renderChoreList(ctx, list))}
    </section>` : nothing}
    <div class="mo-tap">${ICON.right}Tap anywhere to open the calendar</div>
  </div>`;
}

function renderChoreList(ctx, list) {
  const chores = ctx.choresFor(list.i);
  if (!chores) return nothing;
  const due = chores.filter((c) => c.state === 'overdue' || c.state === 'today');
  const done = chores.filter((c) => c.state === 'done').length;
  if (list.pool) {
    return due.length ? html`<div class="mo-pool" style="--ink:${list.ink}">${avatar(list)}<span><b>${due.length}</b> up for grabs</span></div>` : nothing;
  }
  return html`<div class="mo-ch" style="--ink:${list.ink};--soft:${list.soft}">
    <div class="mo-chh">${avatar(list)}<b>${list.name}</b><span class="cnt">${due.length ? `${due.length} to do` : done ? 'All done' : 'Nothing today'}</span></div>
    ${due.slice(0, MAX_CHORES).map((c) => html`<div class="mo-chi ${c.state}"><i></i>${c.summary}</div>`)}
    ${due.length > MAX_CHORES ? html`<div class="mo-more">+${due.length - MAX_CHORES} more</div>` : nothing}
  </div>`;
}
