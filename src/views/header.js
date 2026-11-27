// Top bar: title, clock, current weather, calendar toggles, navigation.
import { html, nothing } from 'lit';
import { ICON, weatherIcon } from '../icons.js';
import { avatar } from '../avatars.js';
import { fmtTime, longDate as fmtLong, periodLabel } from '../dates.js';

const VIEW_LABELS = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['chores', 'Chores']];

export function renderHeader(ctx) {
  const { cfg, view, anchor, hidden, errors, weather, on } = ctx;
  const chores = view === 'chores';
  const views = VIEW_LABELS.filter(([v]) => v !== 'chores' || cfg.chores.length);
  return html`<div class="hdr">
    <div class="r">
      <div class="title serif" @pointerdown=${on.holdStart} @pointerup=${on.holdEnd} @pointercancel=${on.holdEnd}
        @pointerleave=${on.holdEnd}>${cfg.title}</div>
      <span class="dot-sep"></span>
      <div class="clock">${fmtTime(ctx.now)}</div>
      ${weather ? html`<div class="now">${weatherIcon(weather.state)}${Math.round(weather.attributes.temperature)}°</div>` : nothing}
      <div class="sp"></div>
      ${errors.length ? html`<span class="warn" title="Couldn't load: ${errors.join(', ')}">${ICON.warn}${errors.join(', ')} not loading</span>` : nothing}
      <div class="pills">${ctx.cals.map((c) => html`<button class="pill ${hidden.has(c.i) ? 'off' : ''}" style="background:${c.bg}"
          aria-pressed=${!hidden.has(c.i)} @click=${() => on.toggle(c.i)}><i style="background:${c.ink}"></i>${c.name}</button>`)}</div>
    </div>
    <div class="r">
      ${chores ? html`<div class="period serif">Chores <span class="psub">${fmtLong(ctx.now)}</span></div>` : html`
      <button class="period serif ${ctx.pickerOpen ? 'open' : ''}" aria-expanded=${!!ctx.pickerOpen} aria-haspopup="dialog" aria-label="Choose month and year"
        @click=${on.openPicker}>${periodLabel(view, anchor, cfg.first_day)}<span class="chev">${ICON.down}</span></button>
      <button class="btn icon" aria-label="Previous" @click=${() => on.step(-1)}>${ICON.left}</button>
      <button class="btn" @click=${on.goToday}>Today</button>
      <button class="btn icon" aria-label="Next" @click=${() => on.step(1)}>${ICON.right}</button>`}
      <div class="sp"></div>
      ${ctx.people.length && !chores ? html`<div class="people">${ctx.people.map((p) => html`<button
          class="person ${ctx.focus === p.i ? 'on' : ''} ${ctx.focus != null && ctx.focus !== p.i ? 'dim' : ''}"
          style="--pbg:${p.bg};--pink:${p.ink}" aria-pressed=${ctx.focus === p.i}
          title=${ctx.focus === p.i ? 'Show everyone' : `Show only ${p.name}`}
          @click=${() => on.focusPerson(p.i)}>${avatar(p)}<span>${p.name}</span></button>`)}</div>` : nothing}
      <div class="seg">${views.map(([v, label]) => html`<button class=${view === v ? 'on' : ''}
          @click=${() => on.setView(v)}>${label}</button>`)}</div>
      ${cfg.feedback ? html`<button class="btn icon" aria-label="Send feedback" title="Report a problem or suggest an idea"
          @click=${on.openFeedback}>${ICON.feedback}</button>` : nothing}
      <button class="btn primary" @click=${() => on.add()}>${ICON.plus}Add event</button>
    </div>
  </div>`;
}

/** Thin warning strip under the header (offline, time-zone mismatch). */
export const renderBanners = (messages) => messages.map((m) => html`<div class="banner">${ICON.warn}${m}</div>`);
