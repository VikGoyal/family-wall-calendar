// <gfc-add-event>: the "New event" / "Edit event" form. All form state lives
// in `this._f` (see form.js); inputs are bound to it, so there is one source of truth.
import { html, LitElement } from 'lit';
import { ICON } from '../icons.js';
import { shared, formStyles } from '../styles.js';
import {
  buildCreatePayload, buildEditPayload, dayOffset, DURATIONS, formFromEvent, initialForm, REPEATS, sameForm, updateForm,
} from '../form.js';
import { plainText } from '../events.js';
import { peopleMatcher, setPeopleInTitle } from '../people.js';
import { avatar } from '../avatars.js';
import { parseQuick } from '../quickadd.js';
import './place-input.js';
import { fmtTime, medDate, parseYmd, DAYS } from '../dates.js';

/** Form fields quick add can fill (see quickadd.js). */
const QUICK_KEYS = ['ci', 'date', 'allDay', 'start', 'end', 'dur', 'rep', 'loc'];
const REPEAT_WORDS = { 'FREQ=WEEKLY': 'every week', 'FREQ=WEEKLY;INTERVAL=2': 'every 2 weeks', 'FREQ=MONTHLY': 'every month' };
const at = (hhmm) => { const d = new Date(2000, 0, 1, Number(hhmm.slice(0, 2)), Number(hhmm.slice(3))); return fmtTime(d); };

export class GfcAddEvent extends LitElement {
  static properties = {
    /** Writable calendars from the card config. */
    calendars: { attribute: false },
    /** 'YYYY-MM-DD' the form starts on. */
    date: { attribute: false },
    /** Index of the calendar to pre-select. */
    calendarIndex: { attribute: false },
    /** async (ci, event, firstDay) => void; throws to show an error. */
    onSave: { attribute: false },
    onClose: { attribute: false },
    /** Existing event to edit (events.normalize shape); omit for a new event. */
    event: { attribute: false },
    /** Family members for the Who chips (config.people); empty hides the row. */
    people: { attribute: false },
    /** 0 = Sunday; for "next Tue" in quick add. */
    firstDay: { attribute: false },
    /** config.places (address suggestions) or null; `near` = {lat, lon} of home. */
    places: { attribute: false },
    near: { attribute: false },
    /** Shown under the buttons when editing (e.g. what re-creating loses). */
    editNote: { attribute: false },
    _f: { state: true },
    _busy: { state: true },
    _err: { state: true },
  };

  static styles = [shared, formStyles];

  /** True once something has been typed; the card won't idle-close a dirty form. */
  get dirty() {
    if (!this._f) return false;
    if (this.event) return !sameForm(this._f, this._initial);
    return !!(this._f.title.trim() || this._f.loc.trim() || this._f.notes.trim());
  }

  willUpdate() {
    if (this._f) return;
    if (this.event) {
      this._notesText = plainText(this.event.description);
      this._f = formFromEvent(this.event, this._notesText);
      this._initial = this._f;
    } else if (this.date) {
      this._f = initialForm(this.date, this.calendarIndex, new Date());
      this._base = this._f; // quick add falls back to these when a typed part is deleted
      this._quick = { title: '', fields: {} };
      this._quickWho = [];
    }
  }

  firstUpdated() {
    // A new event opens straight into the title (brings up the tablet keyboard);
    // editing doesn't, so the keyboard doesn't cover the form.
    if (!this.event) setTimeout(() => this.renderRoot.querySelector('.f-title')?.focus(), 60);
  }

  _set(patch) { this._f = updateForm(this._f, patch); this._err = ''; }

  /**
   * New events read the title as a sentence ("Maya swim Tue 4pm"): each part that
   * changes since the last keystroke updates its field; untouched fields keep any
   * manual edits. Naming a child moves the event to their calendar, like the Who chips.
   */
  _typeTitle(text) {
    if (this.event) { this._set({ title: text }); return; }
    const writable = this.calendars;
    const next = parseQuick(text, new Date(), { calendars: writable, firstDay: this.firstDay ?? 1 });
    const prev = this._quick.fields;
    const patch = { title: text };
    for (const k of QUICK_KEYS) {
      if (prev[k] !== next.fields[k]) patch[k] = k in next.fields ? next.fields[k] : this._base[k];
    }
    if (this.people && this.people.length && !('ci' in next.fields)) {
      this._matcher = this._matcher || peopleMatcher(this.people);
      const who = this._matcher(text);
      const added = who.find((i) => !this._quickWho.includes(i));
      const target = added != null ? this.people[added].ci : null;
      if (target != null && writable.some((c) => c.i === target)) patch.ci = target;
      this._quickWho = who;
    }
    this._quick = next;
    this._set(patch);
  }

  /** A quick-add example using the family's own first name. */
  _example() {
    return `${(this.people && this.people[0] && this.people[0].name) || 'Maya'} swim Tue 4pm`;
  }

  /** "Will add “Maya swim” · Tue, Dec 1 · 4:00 PM – 5:00 PM · every week" while typing. */
  _renderQuick() {
    if (this.event || !this._quick) return '';
    const { title, fields } = this._quick;
    if (!Object.keys(fields).length) return html`<div class="qhint">Tip: type it like <b>${this._example()}</b> or <b>Dinner at Nonna's Friday 7–9pm</b></div>`;
    const f = this._f;
    const d = parseYmd(f.date);
    const bits = [`${DAYS[d.getDay()].slice(0, 3)}, ${medDate(d)}`, f.allDay ? 'all day' : `${at(f.start)} – ${at(f.end)}`];
    if (f.rep) bits.push(REPEAT_WORDS[f.rep] || 'repeats');
    if (f.loc) bits.push(`at ${f.loc}`);
    const cal = this.calendars.find((c) => c.i === f.ci);
    return html`<div class="qprev">${ICON.check}<span>Will add <b>“${title || '…'}”</b> · ${bits.join(' · ')}${cal ? html` · <i style="background:${cal.ink}"></i>${cal.name}` : ''}</span></div>`;
  }

  /** Who chips: the title is the record, so toggling a person rewrites the title. */
  _toggleWho(i, current) {
    const adding = !current.includes(i);
    const selected = adding ? [...current, i] : current.filter((x) => x !== i);
    const patch = { title: setPeopleInTitle(this._f.title, this.people, selected) };
    // Picking a child moves the event to their calendar (e.g. Kids), if it's one we can write to.
    const target = this.people[i].ci;
    if (adding && target != null && this.calendars.some((c) => c.i === target)) patch.ci = target;
    this._set(patch);
    if (!this.event && this._quick) {
      this._quick = parseQuick(this._f.title, new Date(), { calendars: this.calendars, firstDay: this.firstDay ?? 1 });
      this._quickWho = selected;
    }
  }

  _renderWho() {
    const people = this.people || [];
    if (!people.length) return '';
    this._matcher = this._matcher || peopleMatcher(people);
    const current = this._matcher(this._f.title);
    return html`<div class="lbl">Who</div>
      <div class="chips">${people.map((p) => {
    const on = current.includes(p.i);
    return html`<button class="chip who" aria-pressed=${on}
          style="background:${on ? p.bg : '#fff'};border-color:${on ? p.ink : 'var(--border)'}"
          @click=${() => this._toggleWho(p.i, current)}>${avatar(p)}${p.name}</button>`;
  })}</div>`;
  }

  async _submit() {
    if (this.event && sameForm(this._f, this._initial)) { this.onClose(); return; }
    const r = this.event ? buildEditPayload(this._f, this.event, this._notesText)
      : buildCreatePayload({ ...this._f, title: this._quick && this._quick.title ? this._quick.title : this._f.title });
    if (r.error) { this._err = r.error; return; }
    this._busy = true;
    try {
      await this.onSave(this._f.ci, r.event, r.firstDay);
    } catch (err) {
      this._err = `Couldn't ${this.event ? 'save' : 'add'} it: ${(err && (err.message || err.code)) || err}`;
      this._busy = false;
    }
  }

  render() {
    const f = this._f;
    if (!f) return html``;
    const now = new Date();
    const val = (ev) => ev.target.value;
    const editing = !!this.event;
    const instance = editing && this.event.repeating;
    return html`
      <div class="sh"><h2 class="serif">${editing ? 'Edit event' : 'New event'}</h2>
        <button class="x" aria-label="Close" @click=${this.onClose}>${ICON.close}</button></div>
      <input class="f-title" placeholder=${editing ? "What's happening?" : `What's happening? Try “${this._example()}”`} maxlength="160"
        autocomplete="off" enterkeyhint="done" .value=${f.title} @input=${(e) => this._typeTitle(val(e))}>
      ${this._renderQuick()}
      <div class="fgrid">
        <div>
          <div class="lbl">Calendar</div>
          <div class="chips">${this.calendars.map((c) => html`<button class="chip"
              style="background:${f.ci === c.i ? c.bg : '#fff'};border-color:${f.ci === c.i ? c.ink : 'var(--border)'}"
              aria-pressed=${f.ci === c.i} @click=${() => this._set({ ci: c.i })}><i style="background:${c.ink}"></i>${c.name}</button>`)}</div>
          <div class="lbl">Day</div>
          <div class="chips">
            ${[[0, 'Today'], [1, 'Tomorrow']].map(([n, label]) => html`<button class="chip ${f.date === dayOffset(now, n) ? 'on' : ''}"
                @click=${() => this._set({ date: dayOffset(now, n) })}>${label}</button>`)}
            <input class="in" type="date" .value=${f.date} @change=${(e) => val(e) && this._set({ date: val(e) })}>
          </div>
          <div class="lbl">Time</div>
          <button class="sw ${f.allDay ? 'on' : ''}" aria-pressed=${f.allDay} @click=${() => this._set({ allDay: !f.allDay })}>
            <span class="tr"></span>All day</button>
          ${f.allDay ? html`
            <div class="times"><span>Last day</span>
              <input class="in" type="date" .value=${f.endDate} @change=${(e) => val(e) && this._set({ endDate: val(e) })}></div>` : html`
            <div class="times">
              <input class="in" type="time" step="300" .value=${f.start} @change=${(e) => this._set({ start: val(e) })}><span>to</span>
              <input class="in" type="time" step="300" .value=${f.end} @change=${(e) => this._set({ end: val(e) })}>
            </div>
            <div class="chips mt">${DURATIONS.map(([m, label]) => html`<button class="chip ${f.dur === m ? 'on' : ''}"
                @click=${() => this._set({ dur: m })}>${label}</button>`)}</div>`}
        </div>
        <div>
          ${this._renderWho()}
          <div class="lbl">Repeats</div>
          ${instance ? html`<div class="hint">This is one date of a repeating event. Changes apply to this date only;
              change the whole series in Google Calendar.</div>` : html`
          <div class="chips">${REPEATS.map(([r, label]) => html`<button class="chip ${f.rep === r ? 'on' : ''}"
              @click=${() => this._set({ rep: r })}>${label}</button>`)}</div>`}
          <div class="lbl">Where <small>(optional)</small></div>
          <gfc-place-input .value=${f.loc} .places=${this.places} .near=${this.near} .onChange=${(v) => this._set({ loc: v })}></gfc-place-input>
          <div class="lbl">Notes <small>(optional)</small></div>
          <textarea class="in wide" rows="3" placeholder="Anything to remember" .value=${f.notes}
            @input=${(e) => this._set({ notes: val(e) })}></textarea>
        </div>
      </div>
      ${this._err ? html`<div class="err">${this._err}</div>` : ''}
      <div class="actions">
        ${editing && this.editNote ? html`<div class="hint note">${this.editNote}</div>` : ''}
        <button class="btn" @click=${this.onClose}>Cancel</button>
        <button class="btn primary" ?disabled=${this._busy} @click=${this._submit}>${this._busy
    ? (editing ? 'Saving…' : 'Adding…') : (editing ? 'Save changes' : 'Add to calendar')}</button>
      </div>`;
  }
}

if (!customElements.get('gfc-add-event')) customElements.define('gfc-add-event', GfcAddEvent);
