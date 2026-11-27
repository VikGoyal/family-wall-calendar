// <gfc-meal-form>: plan dinner for a day, keep its ingredients, and send the
// missing ones to the shopping list in one tap.
import { html, LitElement } from 'lit';
import { DAYS, medDate, parseYmd } from '../dates.js';
import { mealPayload, splitIngredients, storeWith } from '../meals.js';
import { ICON } from '../icons.js';
import { formStyles, shared } from '../styles.js';

export class GfcMealForm extends LitElement {
  static properties = {
    date: { attribute: false }, // 'YYYY-MM-DD'
    meal: { attribute: false }, // existing meal (meals.toMeal) or null
    recent: { attribute: false }, // meals.recentDishes
    stores: { attribute: false }, // shopping lists [{entity, name, items}] (live); empty hides shopping
    store: { attribute: false }, // entity to send to first (last used)
    onStore: { attribute: false }, // (entity) => void, remember the choice
    onSave: { attribute: false }, // async (data) => void
    onDelete: { attribute: false },
    onShop: { attribute: false }, // async (entity, names[]) => void
    onClose: { attribute: false },
    _f: { state: true },
    _busy: { state: true },
    _err: { state: true },
    _draft: { state: true },
    _adding: { state: true },
    _store: { state: true },
  };

  static styles = [shared, formStyles];

  get dirty() { return !!(this._f && this._f.dish.trim() && !this.meal); }

  willUpdate() {
    if (this._f) return;
    const m = this.meal;
    this._f = m ? { dish: m.dish, date: m.date, ingredients: m.ingredients, notes: m.notes }
      : { dish: '', date: this.date, ingredients: [], notes: '' };
    this._draft = '';
    const stores = this.stores || [];
    this._store = stores.some((s) => s.entity === this.store) ? this.store : stores[0] && stores[0].entity;
  }

  firstUpdated() {
    if (!this.meal) setTimeout(() => this.renderRoot.querySelector('.f-title')?.focus(), 60);
  }

  _set(p) { this._f = { ...this._f, ...p }; this._err = ''; }

  /** Commit what's in the ingredient box (Enter, comma, or the + button). */
  _addDraft() {
    const add = splitIngredients(this._draft);
    if (!add.length) return;
    this._set({ ingredients: splitIngredients([...this._f.ingredients, ...add].join(',')) });
    this._draft = '';
  }

  _onDraftKey(e) {
    if (e.key === 'Enter') { e.preventDefault(); this._addDraft(); }
  }

  _onDraftInput(e) {
    this._draft = e.target.value;
    if (/[,;]/.test(this._draft)) this._addDraft();
  }

  _useRecent(m) {
    this._set({ dish: m.dish, ingredients: [...m.ingredients], notes: this._f.notes || m.notes });
  }

  _ingredientsWithDraft() {
    return splitIngredients([...this._f.ingredients, this._draft].join(','));
  }

  async _shop(names) {
    if (!names.length) return;
    this._adding = true;
    try { await this.onShop(this._store, names); } catch (e) { this._err = `Couldn't add to the list: ${(e && (e.message || e.code)) || e}`; }
    this._adding = false;
  }

  async _submit() {
    const r = mealPayload({ ...this._f, ingredients: this._ingredientsWithDraft() });
    if (r.error) { this._err = r.error; return; }
    this._busy = true;
    try { await this.onSave(r.data); } catch (e) { this._err = `Couldn't save it: ${(e && (e.message || e.code)) || e}`; this._busy = false; }
  }

  async _delete() {
    this._busy = true;
    try { await this.onDelete(); } catch (e) { this._err = `Couldn't remove it: ${(e && (e.message || e.code)) || e}`; this._busy = false; }
  }

  render() {
    const f = this._f;
    if (!f) return html``;
    const d = parseYmd(f.date);
    const ings = f.ingredients;
    const stores = this.stores || [];
    const where = (x) => storeWith(stores, x);
    const onList = (x) => !!where(x);
    const store = stores.find((s) => s.entity === this._store);
    const missing = ings.filter((x) => !onList(x));
    const recent = (this.recent || []).filter((m) => m.dish.trim().toLowerCase() !== f.dish.trim().toLowerCase()).slice(0, 8);
    return html`
      <div class="sh"><h2 class="serif">Dinner · ${DAYS[d.getDay()]}, ${medDate(d)}</h2>
        <button class="x" aria-label="Close" @click=${this.onClose}>${ICON.close}</button></div>
      <input class="f-title" placeholder="What's for dinner?" maxlength="120" autocomplete="off" enterkeyhint="done"
        .value=${f.dish} @input=${(e) => this._set({ dish: e.target.value })}>
      ${recent.length ? html`<div class="lbl">Make again</div>
        <div class="chips">${recent.map((m) => html`<button class="chip" @click=${() => this._useRecent(m)}>${m.dish}</button>`)}</div>` : ''}
      <div class="lbl">Day</div>
      <div class="chips"><input class="in" type="date" .value=${f.date} @change=${(e) => e.target.value && this._set({ date: e.target.value })}></div>
      <div class="lbl">Ingredients <small>(optional)</small></div>
      <div class="ings">
        ${ings.map((x) => {
    const on = onList(x);
    return html`<span class="ing ${on ? 'on' : ''}" title=${on ? `On ${where(x)}` : ''}>
            ${on ? html`<span class="cart">${ICON.check}</span>` : ''}${x}
            <button aria-label="Remove ${x}" @click=${() => this._set({ ingredients: ings.filter((y) => y !== x) })}>${ICON.close}</button></span>`;
  })}
        <span class="ing-add"><input class="in" placeholder=${ings.length ? 'Add another' : 'e.g. tortillas, beans, avocado'} autocomplete="off"
          enterkeyhint="enter" .value=${this._draft} @input=${this._onDraftInput} @keydown=${this._onDraftKey} @blur=${this._addDraft}>
          <button class="chip" aria-label="Add ingredient" @click=${this._addDraft}>${ICON.plus}</button></span>
      </div>
      ${ings.length && store ? html`<div class="shop">
          ${missing.length ? html`
            ${stores.length > 1 ? html`<div class="chips stores">${stores.map((s) => html`<button class="chip ${s.entity === this._store ? 'on' : ''}"
                @click=${() => { this._store = s.entity; if (this.onStore) this.onStore(s.entity); }}>${s.name}</button>`)}</div>` : ''}
            <button class="btn shopbtn" ?disabled=${this._adding} @click=${() => this._shop(missing)}>${ICON.plus}
              ${this._adding ? 'Adding…' : `Add ${missing.length === ings.length ? (missing.length === 1 ? 'it' : `all ${missing.length}`) : `the ${missing.length} missing`} to ${store.name}`}</button>`
    : html`<span class="shopok">${ICON.check}Everything is on a shopping list</span>`}
        </div>` : ''}
      <div class="lbl">Notes <small>(optional)</small></div>
      <textarea class="in wide" rows="2" placeholder="Recipe link, who's cooking…" .value=${f.notes} @input=${(e) => this._set({ notes: e.target.value })}></textarea>
      ${this._err ? html`<div class="err">${this._err}</div>` : ''}
      <div class="actions">
        ${this.meal ? html`<button class="btn danger" ?disabled=${this._busy} @click=${this._delete}>Remove</button><div class="sp"></div>` : ''}
        <button class="btn" @click=${this.onClose}>Cancel</button>
        <button class="btn primary" ?disabled=${this._busy} @click=${this._submit}>${this._busy ? 'Saving…' : (this.meal ? 'Save' : 'Plan it')}</button>
      </div>`;
  }
}

if (!customElements.get('gfc-meal-form')) customElements.define('gfc-meal-form', GfcMealForm);
