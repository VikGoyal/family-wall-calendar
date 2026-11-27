// <gfc-chore-form>: add or edit a chore (see chores.js for how repeats are stored).
import { html, LitElement } from 'lit';
import { addDays, DAYS, sod, ymd } from '../dates.js';
import { chorePayload, MAX_TIMES } from '../chores.js';
import { avatar } from '../avatars.js';
import { ICON } from '../icons.js';
import { formStyles, shared } from '../styles.js';

const PRESETS = [['once', 'One time', null], ['daily', 'Every day', [0, 1, 2, 3, 4, 5, 6]],
  ['weekdays', 'Weekdays', [1, 2, 3, 4, 5]], ['weekends', 'Weekends', [0, 6]], ['custom', 'Pick days', null]];

const ENDS = [['never', 'Never'], ['on', 'On a date'], ['after', 'After']];

/** Form fields for a chore's end (see chores.parseDescription). */
const endFields = (ends, start) => ({
  endMode: !ends ? 'never' : ends.on ? 'on' : 'after',
  endOn: ends && ends.on ? ends.on : ymd(addDays(start, 27)),
  times: ends && ends.times ? ends.times : 10,
  count: ends && ends.times ? ends.count : 0,
});

const modeOf = (repeat) => {
  if (!repeat) return 'once';
  const p = PRESETS.find(([, , days]) => days && days.join() === repeat.join());
  return p ? p[0] : 'custom';
};

export class GfcChoreForm extends LitElement {
  static properties = {
    lists: { attribute: false }, // config.chores
    listIndex: { attribute: false },
    chore: { attribute: false }, // existing chore (chores.toChore) or null
    firstDay: { attribute: false },
    onSave: { attribute: false }, // async (listIndex, data) => void
    onDelete: { attribute: false }, // async () => void
    onClose: { attribute: false },
    _f: { state: true },
    _busy: { state: true },
    _err: { state: true },
    _confirm: { state: true },
  };

  static styles = [shared, formStyles];

  get dirty() { return !!(this._f && this._f.title.trim() && !this.chore); }

  willUpdate() {
    if (this._f) return;
    const c = this.chore;
    this._f = c
      ? { title: c.summary, li: this.listIndex, repeat: c.repeat, mode: modeOf(c.repeat), start: ymd(c.due || new Date()), notes: c.notes, done: c.done,
        ...endFields(c.ends, c.due || new Date()) }
      : { title: '', li: this.listIndex, repeat: null, mode: 'once', start: ymd(new Date()), notes: '', done: null, ...endFields(null, new Date()) };
  }

  firstUpdated() {
    if (!this.chore) setTimeout(() => this.renderRoot.querySelector('.f-title')?.focus(), 60);
  }

  _set(p) { this._f = { ...this._f, ...p }; this._err = ''; }

  _setMode(mode) {
    const preset = PRESETS.find(([m]) => m === mode);
    const repeat = mode === 'custom' ? (this._f.repeat && this._f.repeat.length ? this._f.repeat : [new Date().getDay()]) : preset[2];
    this._set({ mode, repeat });
  }

  _toggleDay(d) {
    const cur = this._f.repeat || [];
    const repeat = (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]).sort((a, b) => a - b);
    this._set({ repeat });
  }

  async _submit() {
    const r = chorePayload(this._f, this.firstDay);
    if (r.error) { this._err = r.error; return; }
    this._busy = true;
    try {
      await this.onSave(this._f.li, r.data);
    } catch (e) {
      this._err = `Couldn't save it: ${(e && (e.message || e.code)) || e}`;
      this._busy = false;
    }
  }

  async _delete() {
    this._busy = true;
    try { await this.onDelete(); } catch (e) { this._err = `Couldn't delete it: ${(e && (e.message || e.code)) || e}`; this._busy = false; }
  }

  _renderEnds(f) {
    const n = Number(f.times) || 1;
    const step = (by) => this._set({ times: Math.min(MAX_TIMES, Math.max(1, n + by)) });
    return html`<div class="lbl">Ends</div>
      <div class="chips">
        ${ENDS.map(([m, label]) => html`<button class="chip ${f.endMode === m ? 'on' : ''}" @click=${() => this._set({ endMode: m })}>${label}</button>`)}
        ${f.endMode === 'on' ? html`<input class="in" type="date" aria-label="End date" min=${f.start} .value=${f.endOn}
            @change=${(e) => e.target.value && this._set({ endOn: e.target.value })}>` : ''}
        ${f.endMode === 'after' ? html`<span class="stepper">
            <button class="chip" aria-label="Fewer" ?disabled=${n <= 1} @click=${() => step(-1)}>−</button>
            <input class="in num" type="number" inputmode="numeric" min="1" max=${MAX_TIMES} aria-label="Number of times" .value=${String(f.times)}
              @input=${(e) => this._set({ times: e.target.value === '' ? '' : Math.round(Number(e.target.value)) })}>
            <button class="chip" aria-label="More" ?disabled=${n >= MAX_TIMES} @click=${() => step(1)}>+</button>
            <span class="unit">${n === 1 ? 'time' : 'times'}</span></span>` : ''}
      </div>
      ${f.endMode === 'after' && f.count ? html`<div class="hint">${f.count} done so far</div>` : ''}`;
  }

  render() {
    const f = this._f;
    if (!f) return html``;
    const today = sod(new Date());
    const week = [...Array(7)].map((_, i) => (this.firstDay + i) % 7);
    const once = f.mode === 'once';
    return html`
      <div class="sh"><h2 class="serif">${this.chore ? 'Edit chore' : 'New chore'}</h2>
        <button class="x" aria-label="Close" @click=${this.onClose}>${ICON.close}</button></div>
      <input class="f-title" placeholder="What needs doing?" maxlength="120" autocomplete="off" enterkeyhint="done"
        .value=${f.title} @input=${(e) => this._set({ title: e.target.value })}>
      <div class="lbl">For</div>
      <div class="chips">${this.lists.map((l) => html`<button class="chip who" aria-pressed=${f.li === l.i}
          style="background:${f.li === l.i ? l.bg : '#fff'};border-color:${f.li === l.i ? l.ink : 'var(--border)'}"
          @click=${() => this._set({ li: l.i })}>${avatar(l)}${l.name}</button>`)}</div>
      <div class="lbl">Repeats</div>
      <div class="chips">${PRESETS.map(([m, label]) => html`<button class="chip ${f.mode === m ? 'on' : ''}" @click=${() => this._setMode(m)}>${label}</button>`)}</div>
      ${f.mode === 'custom' ? html`<div class="chips mt">${week.map((d) => html`<button class="chip day ${(f.repeat || []).includes(d) ? 'on' : ''}"
          @click=${() => this._toggleDay(d)}>${DAYS[d].slice(0, 3)}</button>`)}</div>` : ''}
      <div class="lbl">${once ? 'Due' : 'Starting'}</div>
      <div class="chips">
        ${[[0, 'Today'], [1, 'Tomorrow']].map(([n, label]) => html`<button class="chip ${f.start === ymd(addDays(today, n)) ? 'on' : ''}"
            @click=${() => this._set({ start: ymd(addDays(today, n)) })}>${label}</button>`)}
        <input class="in" type="date" .value=${f.start} @change=${(e) => e.target.value && this._set({ start: e.target.value })}>
      </div>
      ${once ? '' : this._renderEnds(f)}
      <div class="lbl">Notes <small>(optional)</small></div>
      <textarea class="in wide" rows="2" placeholder="Anything to remember" .value=${f.notes} @input=${(e) => this._set({ notes: e.target.value })}></textarea>
      ${this._err ? html`<div class="err">${this._err}</div>` : ''}
      <div class="actions">
        ${this.chore ? (this._confirm
    ? html`<span class="confirm">Delete this chore?</span><button class="btn" @click=${() => { this._confirm = false; }}>Keep</button>
          <button class="btn danger solid" ?disabled=${this._busy} @click=${this._delete}>Delete</button>`
    : html`<button class="btn danger" @click=${() => { this._confirm = true; }}>Delete</button><div class="sp"></div>`) : ''}
        ${this._confirm ? '' : html`<button class="btn" @click=${this.onClose}>Cancel</button>
        <button class="btn primary" ?disabled=${this._busy} @click=${this._submit}>${this._busy ? 'Saving…' : (this.chore ? 'Save changes' : 'Add chore')}</button>`}
      </div>`;
  }
}

if (!customElements.get('gfc-chore-form')) customElements.define('gfc-chore-form', GfcChoreForm);
