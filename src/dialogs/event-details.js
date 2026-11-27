// Dialog showing one event, with delete (and a confirm step).
import { html, nothing } from 'lit';
import { plainText, whenLong } from '../events.js';
import { ICON } from '../icons.js';
import { avatar } from '../avatars.js';
import { colorsFor } from '../views/parts.js';

/**
 * @param modal {type:'event', id, fromDay?, stage: 'view'|'confirm'|'busy'|'error', error?}
 */
export function renderEventDetails(ctx, e, modal) {
  const cal = ctx.cals[e.ci];
  const desc = plainText(e.description);
  return html`
    <div class="band" style="background:${colorsFor(e, ctx).bg}"></div>
    <div class="sh">
      ${modal.fromDay ? html`<button class="x" aria-label="Back" @click=${() => ctx.on.openDay(modal.fromDay)}>${ICON.back}</button>` : nothing}
      <h2 class="serif">${e.summary}</h2>
      <button class="x" aria-label="Close" @click=${ctx.on.closeModal}>${ICON.close}</button>
    </div>
    <div class="chiprow"><span class="calchip" style="background:${cal.bg}"><i style="background:${cal.ink}"></i>${cal.name}</span>
      ${ctx.who(e).map((i) => html`<span class="calchip person-chip" style="background:${ctx.people[i].bg}">${avatar(ctx.people[i])}${ctx.people[i].name}</span>`)}</div>
    <div class="info">${ICON.clock}<div>${whenLong(e)}</div></div>
    ${e.repeating ? html`<div class="info">${ICON.repeat}<div>Repeating event</div></div>` : nothing}
    ${e.location ? html`<div class="info">${ICON.pin}<div>${e.location}</div></div>` : nothing}
    ${desc ? html`<div class="info">${ICON.note}<div class="desc">${desc}</div></div>` : nothing}
    <div class="actions">${renderActions(ctx, e, modal)}</div>`;
}

function renderActions(ctx, e, modal) {
  const onlyThis = e.rid ? ' this one' : '';
  switch (modal.stage) {
    case 'confirm':
      return html`<div class="confirm">Delete “${e.summary}”${e.rid ? ' (just this date)' : ''}?</div>
        <button class="btn" @click=${() => ctx.on.deleteStage('view')}>Keep</button>
        <button class="btn danger solid" @click=${() => ctx.on.deleteEvent(e)}>Delete</button>`;
    case 'busy':
      return html`<div class="confirm busy">Deleting…</div>`;
    case 'error':
      return html`<div class="confirm">Couldn't delete: ${modal.error}</div>
        <button class="btn" @click=${ctx.on.closeModal}>Close</button>`;
    default:
      return html`${ctx.canDelete(e) ? html`<button class="btn danger" @click=${() => ctx.on.deleteStage('confirm')}>Delete${onlyThis}</button>` : nothing}
        <div class="sp"></div>
        ${ctx.canEdit(e) ? html`<button class="btn" @click=${() => ctx.on.editEvent(e)}>${ICON.edit}Edit${onlyThis}</button>` : nothing}
        <button class="btn" @click=${ctx.on.closeModal}>Done</button>`;
  }
}
