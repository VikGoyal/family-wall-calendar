// <gfc-place-input>: the "Where" box with address suggestions as you type.
// Picking one fills in the full street address. Plain typing still works, and
// the box falls back to a normal input if the lookup service can't be reached.
import { css, html, LitElement } from 'lit';
import { ICON } from '../icons.js';
import { shared, formStyles } from '../styles.js';
import { MIN_CHARS, sessionToken, suggestPlaces } from '../places.js';

const WAIT_MS = 280;

export class GfcPlaceInput extends LitElement {
  static properties = {
    value: { attribute: false },
    /** {google_key?} from config.places, or null to turn suggestions off. */
    places: { attribute: false },
    /** {lat, lon} to look near (home). */
    near: { attribute: false },
    /** (text) => void, on every change (typing or picking). */
    onChange: { attribute: false },
    _items: { state: true },
    _hi: { state: true },
    _source: { state: true },
  };

  static styles = [shared, formStyles, css`
    :host { display: block; }
    /* In the flow (not floating): dialogs scroll and would clip a pop-up. */
    .pl { margin-top: .35em; background: #fff; border: 1.5px solid var(--border); border-radius: .9em;
      box-shadow: 0 .4em 1.2em rgba(40, 30, 20, .10); overflow: hidden; }
    .pi { display: flex; gap: .6em; align-items: flex-start; width: 100%; text-align: left; padding: .62em .8em;
      background: none; border: 0; font: inherit; cursor: pointer; color: var(--ink); }
    .pi + .pi { border-top: 1px solid var(--border); }
    .pi.hi { background: var(--soft-accent, #F4EFE7); }
    .pi svg { width: 1.1em; height: 1.1em; flex: none; margin-top: .15em; color: var(--muted); }
    .pi b { display: block; font-weight: 800; }
    .pi small { display: block; color: var(--muted); font-weight: 600; font-size: .85em; margin-top: .1em; }
    .by { padding: .35em .8em .45em; font-size: .72em; color: var(--muted); text-align: right; border-top: 1px solid var(--border); }
  `];

  constructor() {
    super();
    this._items = [];
    this._hi = -1;
    this._session = sessionToken();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._timer);
    if (this._abort) this._abort.abort();
  }

  _onInput(e) {
    const v = e.target.value;
    if (this.onChange) this.onChange(v);
    this._lookup(v);
  }

  _lookup(v) {
    clearTimeout(this._timer);
    if (this._abort) this._abort.abort();
    if (!this.places || v.trim().length < MIN_CHARS) { this._close(); return; }
    this._timer = setTimeout(async () => {
      const ctrl = new AbortController();
      this._abort = ctrl;
      try {
        const r = await suggestPlaces(v, { key: this.places.google_key, near: this.near, session: this._session, signal: ctrl.signal });
        if (ctrl.signal.aborted) return;
        // Nothing new to offer if the only match is what's already typed.
        const items = r.items.filter((s) => s.value.toLowerCase() !== v.trim().toLowerCase());
        this._items = items;
        this._source = r.source;
        this._hi = -1;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('gfc place lookup failed', err); // eslint-disable-line no-console
        this._close();
      }
    }, WAIT_MS);
  }

  _close() { this._items = []; this._hi = -1; }

  _pick(s) {
    clearTimeout(this._timer);
    if (this._abort) this._abort.abort();
    if (this.onChange) this.onChange(s.value);
    this._close();
    this._session = sessionToken(); // a pick ends the billing session
  }

  _onKey(e) {
    const n = this._items.length;
    if (!n) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this._hi = e.key === 'ArrowDown' ? (this._hi + 1) % n : this._hi <= 0 ? n - 1 : this._hi - 1;
    } else if (e.key === 'Enter' && this._hi >= 0) {
      e.preventDefault();
      this._pick(this._items[this._hi]);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      this._close();
    }
  }

  render() {
    const items = this._items;
    return html`<input class="in wide" placeholder="Add a place or street address" autocomplete="off" enterkeyhint="done"
        role="combobox" aria-expanded=${items.length > 0} aria-autocomplete="list"
        .value=${this.value || ''} @input=${this._onInput} @keydown=${this._onKey} @blur=${() => setTimeout(() => this._close(), 150)}>
      ${items.length ? html`<div class="pl" role="listbox">
        ${items.map((s, i) => html`<button class="pi ${i === this._hi ? 'hi' : ''}" role="option" aria-selected=${i === this._hi}
            @pointerdown=${(e) => e.preventDefault()} @click=${() => this._pick(s)}>${ICON.pin}
            <span><b>${s.main}</b>${s.secondary ? html`<small>${s.secondary}</small>` : ''}</span></button>`)}
        <div class="by">${this._source === 'google' ? 'Suggestions by Google' : 'Suggestions © OpenStreetMap contributors'}</div>
      </div>` : ''}`;
  }
}

if (!customElements.get('gfc-place-input')) customElements.define('gfc-place-input', GfcPlaceInput);
