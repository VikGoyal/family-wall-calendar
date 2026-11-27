// Chores view: one column per to-do list (e.g. Sam, Priya), today's chores
// with big tick circles, then what's coming up.
import { html, nothing } from 'lit';
import { choreMeta } from '../chores.js';
import { avatar } from '../avatars.js';
import { ICON } from '../icons.js';
import { stop } from './parts.js';

const LATER_MAX = 6;

export function renderChores(ctx) {
  const d = ctx.drag;
  return html`<div class="chores ${d.key ? 'dragging' : ''}" @click=${d.clickGuard} @touchmove=${d.touchGuard}
      @contextmenu=${(e) => e.preventDefault()}>${ctx.cfg.chores.map((list) => renderList(ctx, list))}</div>`;
}

function renderList(ctx, list) {
  const chores = ctx.choresFor(list.i);
  const today = chores ? chores.filter((c) => c.state === 'overdue' || c.state === 'today' || c.state === 'done') : [];
  const later = chores ? chores.filter((c) => c.state === 'later') : [];
  const done = today.filter((c) => c.state === 'done').length;
  const pct = today.length ? Math.round((done / today.length) * 100) : 0;
  const drop = ctx.drag.key && ctx.drag.over === list.i && ctx.drag.key.li !== list.i;
  const waiting = chores ? chores.filter((c) => c.state !== 'done').length : 0;
  return html`<section class="clist ${list.pool ? 'pool' : ''} ${drop ? 'drop' : ''}" data-li=${list.i}
      style="--ink:${list.ink};--bg:${list.bg};--soft:${list.soft}">
    <header class="chead">
      ${avatar(list)}
      <div class="cname serif">${list.name}</div>
      <div class="sp"></div>
      <div class="cprog">${list.pool ? (waiting ? `${waiting} waiting` : '') : today.length ? `${done} of ${today.length} done` : ''}</div>
    </header>
    ${list.pool
    ? html`<div class="chint">Press and hold a chore, then drag it to someone</div>`
    : html`<div class="cbar"><i style="width:${pct}%"></i></div>`}
    ${drop ? html`<div class="cdrop">${list.pool ? 'Put it back up for grabs' : `Give it to ${list.name}`}</div>` : nothing}
    <div class="cbody">
      ${chores == null ? html`<div class="cempty">Loading…</div>` : nothing}
      ${chores && !today.length ? html`<div class="cempty">${later.length ? 'All clear for today' : 'No chores yet'}</div>` : nothing}
      ${today.map((c) => renderChore(ctx, list, c))}
      ${later.length ? html`<div class="clater">Coming up</div>
        ${later.slice(0, LATER_MAX).map((c) => renderChore(ctx, list, c))}
        ${later.length > LATER_MAX ? html`<div class="cmore">+${later.length - LATER_MAX} more</div>` : nothing}` : nothing}
    </div>
    <button class="btn cadd" @click=${() => ctx.on.addChore(list.i)}>${ICON.plus}Add chore</button>
  </section>`;
}

function renderChore(ctx, list, c) {
  const later = c.state === 'later';
  const done = c.state === 'done';
  const toggle = () => (later ? ctx.on.editChore(list.i, c) : ctx.on.toggleChore(list.i, c));
  const dragging = ctx.drag.key && ctx.drag.key.uid === c.uid;
  return html`<div class="chore ${c.state} ${dragging ? 'lifted' : ''}" @click=${toggle}
      @pointerdown=${(e) => ctx.drag.down(e, list.i, c)}>
    ${later ? html`<span class="tick later"></span>` : html`<button class="tick" aria-pressed=${done}
        aria-label=${done ? `Undo ${c.summary}` : `Done: ${c.summary}`} @click=${stop(toggle)}>${done ? ICON.check : nothing}</button>`}
    <div class="ctext"><div class="ct">${c.summary}</div><div class="cm">${choreMeta(c, ctx.now, ctx.cfg.first_day)}</div></div>
    <button class="cedit" aria-label="Edit ${c.summary}" @click=${stop(() => ctx.on.editChore(list.i, c))}>${ICON.edit}</button>
  </div>`;
}
