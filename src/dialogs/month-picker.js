// <gfc-month-picker>: popover under the period title. Year arrows, a 4×3 month
// grid, and a box to type a month or date ("March 2027", "3/14", "next month").
import { css, html, LitElement, nothing } from 'lit';
import { MONTHS, short3 } from '../dates.js';
import { anchorForPick, describePick, parsePeriod } from '../datepick.js';
import { ICON } from '../icons.js';
import { shared } from '../styles.js';

export class GfcMonthPicker extends LitElement {
  static properties = {
    /** Date being viewed (its month is highlighted). */
    anchor: { attribute: false },
    /** (date: Date) => void — where to go. */
    onPick: { attribute: false },
    onClose: { attribute: false },
    _year: { state: true },
    _text: { state: true },
  };

  static styles = [shared, css`
    :host { display: block; width: 21em; }
    .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: .7em; }
    .yr { font-size: 1.7em; }
    .months { display: grid; grid-template-columns: repeat(4, 1fr); gap: .4em; }
    .mo { height: 2.7em; border-radius: 12px; border: 1.5px solid transparent; background: #F6F7F9; font-weight: 800;
      color: #3A3D47; position: relative; }
    .mo:active { transform: scale(.96); }
    .mo.now { color: var(--accent); }
    .mo.now::after { content: ''; position: absolute; left: 50%; bottom: .35em; width: .32em; height: .32em; margin-left: -.16em;
      border-radius: 50%; background: var(--accent); }
    .mo.sel { background: var(--accent); color: #fff; }
    .mo.sel::after { background: #fff; }
    .type { margin-top: 1em; }
    .in { width: 100%; font: inherit; font-weight: 700; border: 1.5px solid var(--border); border-radius: .75em; padding: .6em .8em;
      outline: none; color: var(--ink); background: #fff; }
    .in:focus { border-color: var(--accent); }
    .in::placeholder { color: #B3B6BE; font-weight: 600; }
    .res { min-height: 2.6em; display: flex; align-items: center; margin-top: .45em; }
    .go { width: 100%; justify-content: flex-start; }
    .foot { display: flex; justify-content: space-between; align-items: center; margin-top: .3em; }
    .x.sm { width: 2.3em; height: 2.3em; }
  `];

  willUpdate() {
    if (this._year == null && this.anchor) this._year = this.anchor.getFullYear();
    if (this._text == null) this._text = '';
  }

  _go(date) { this.onPick(date); }

  _pickMonth(i) {
    this._go(anchorForPick({ date: new Date(this._year, i, 1), precision: 'month' }, new Date()));
  }

  _submitText() {
    const pick = parsePeriod(this._text, new Date());
    if (pick) this._go(anchorForPick(pick, new Date()));
  }

  render() {
    if (!this.anchor) return nothing;
    const now = new Date();
    const pick = parsePeriod(this._text, now);
    const selMonth = this.anchor.getFullYear() === this._year ? this.anchor.getMonth() : -1;
    const nowMonth = now.getFullYear() === this._year ? now.getMonth() : -1;
    return html`
      <div class="head">
        <button class="x sm" aria-label="Previous year" @click=${() => { this._year -= 1; }}>${ICON.left}</button>
        <div class="yr serif">${this._year}</div>
        <button class="x sm" aria-label="Next year" @click=${() => { this._year += 1; }}>${ICON.right}</button>
      </div>
      <div class="months">${MONTHS.map((m, i) => html`<button class="mo ${i === selMonth ? 'sel' : ''} ${i === nowMonth ? 'now' : ''}"
          aria-label="${m} ${this._year}" @click=${() => this._pickMonth(i)}>${short3(m)}</button>`)}</div>
      <div class="type">
        <input class="in" placeholder="Or type: March 2027, 3/14, next month" autocomplete="off" enterkeyhint="go"
          .value=${this._text} @input=${(e) => { this._text = e.target.value; }}
          @keydown=${(e) => { if (e.key === 'Enter') this._submitText(); if (e.key === 'Escape') this.onClose(); }}>
        <div class="res">${pick
    ? html`<button class="btn primary go" @click=${() => this._submitText()}>${ICON.right}Go to ${describePick(pick)}</button>`
    : this._text.trim() ? html`<span class="hint">Try “March 2027”, “dec 25” or “3/14/27”</span>` : nothing}</div>
      </div>
      <div class="foot">
        <button class="btn" @click=${() => this._go(new Date(now.getFullYear(), now.getMonth(), now.getDate()))}>This month</button>
        <button class="btn" @click=${this.onClose}>Close</button>
      </div>`;
  }
}

if (!customElements.get('gfc-month-picker')) customElements.define('gfc-month-picker', GfcMonthPicker);
