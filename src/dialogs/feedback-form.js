// <gfc-feedback-form>: report a problem or suggest an idea (see feedback.js).
import { html, LitElement } from 'lit';
import { feedbackItem, KINDS, MAX_TEXT } from '../feedback.js';
import { ICON } from '../icons.js';
import { formStyles, shared } from '../styles.js';

export class GfcFeedbackForm extends LitElement {
  static properties = {
    from: { attribute: false }, // names to pick from (config.feedback.from)
    lastFrom: { attribute: false }, // remembered pick on this tablet
    context: { attribute: false }, // () => {screen, version, display, now}
    onSave: { attribute: false }, // async ({item, description}, from) => void
    onClose: { attribute: false },
    _f: { state: true },
    _busy: { state: true },
    _err: { state: true },
  };

  static styles = [shared, formStyles];

  get dirty() { return !!(this._f && this._f.text.trim()); }

  willUpdate() {
    if (this._f) return;
    const names = this.from || [];
    this._f = { kind: 'problem', from: names.includes(this.lastFrom) ? this.lastFrom : null, text: '' };
  }

  firstUpdated() {
    setTimeout(() => this.renderRoot.querySelector('textarea')?.focus(), 60);
  }

  _set(p) { this._f = { ...this._f, ...p }; this._err = ''; }

  async _submit() {
    const names = this.from || [];
    if (names.length && !this._f.from) { this._err = 'Pick who it’s from'; return; }
    const r = feedbackItem(this._f, this.context());
    if (r.error) { this._err = r.error; return; }
    this._busy = true;
    try {
      await this.onSave(r, this._f.from);
    } catch (e) {
      this._err = `Couldn't save it: ${(e && (e.message || e.code)) || e}`;
      this._busy = false;
    }
  }

  render() {
    const f = this._f;
    if (!f) return html``;
    const names = this.from || [];
    const idea = f.kind === 'idea';
    return html`
      <div class="sh"><h2 class="serif">Feedback</h2>
        <button class="x" aria-label="Close" @click=${this.onClose}>${ICON.close}</button></div>
      <div class="chips">${KINDS.map(([k, label]) => html`<button class="chip ${f.kind === k ? 'on' : ''}" aria-pressed=${f.kind === k}
          @click=${() => this._set({ kind: k })}>${label}</button>`)}</div>
      ${names.length ? html`<div class="lbl">From</div>
        <div class="chips">${names.map((n) => html`<button class="chip ${f.from === n ? 'on' : ''}" aria-pressed=${f.from === n}
            @click=${() => this._set({ from: n })}>${n}</button>`)}</div>` : ''}
      <div class="lbl">${idea ? 'What would you like it to do?' : 'What went wrong?'}</div>
      <textarea class="in wide" rows="5" maxlength=${MAX_TEXT} .value=${f.text} @input=${(e) => this._set({ text: e.target.value })}
        placeholder=${idea ? 'e.g. Show who’s home next to the clock' : 'e.g. Swim class shows on Tuesday but it’s on Wednesday'}></textarea>
      <div class="hint">Saved to a to-do list in Home Assistant, with the screen you were on, so it can be looked at later.</div>
      ${this._err ? html`<div class="err">${this._err}</div>` : ''}
      <div class="actions">
        <button class="btn" @click=${this.onClose}>Cancel</button>
        <button class="btn primary" ?disabled=${this._busy} @click=${this._submit}>${this._busy ? 'Saving…' : 'Send'}</button>
      </div>`;
  }
}

if (!customElements.get('gfc-feedback-form')) customElements.define('gfc-feedback-form', GfcFeedbackForm);
