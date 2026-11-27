/*
 * Family Wall Calendar — Skylight-style wall calendar card for Home Assistant.
 * Entry point: lifecycle, state, data loading and dialogs. Drawing lives in
 * views/ and dialogs/; pure logic in dates/events/layout/form/store.
 *
 * Source, docs and demos: https://github.com/VikGoyal/family-wall-calendar
 */
import { html, LitElement, nothing } from 'lit';
import { VERSION } from './version.js';
import { normalizeConfig } from './config.js';
import {
  addDays, monthsCovering, periodLabel, sod, stepAnchor, viewRange, ymd,
} from './dates.js';
import { forecastMap } from './forecast.js';
import { slotsFor } from './layout.js';
import { formCanEdit } from './form.js';
import { peopleMatcher } from './people.js';
import { isNight, previewDay } from './night.js';
import { renderNight } from './views/night.js';
import { renderChores } from './views/chores.js';
import './dialogs/chore-form.js';
import './dialogs/meal-form.js';
import { renderMorning } from './views/morning.js';
import { mealsByDate, recentDishes } from './meals.js';
import { choreOrder, movePayload, tickPatch, toChore, untickPatch } from './chores.js';
import { CalendarStore } from './store.js';
import { ACCENT, cardStyles, shared } from './styles.js';
import { ICON } from './icons.js';
import { renderBanners, renderHeader } from './views/header.js';
import { renderMonth } from './views/month.js';
import { renderWeek } from './views/week.js';
import { renderDay } from './views/day.js';
import { renderDaySheet } from './dialogs/day-sheet.js';
import { renderEventDetails } from './dialogs/event-details.js';
import './dialogs/add-event.js';
import './dialogs/month-picker.js';
import './dialogs/feedback-form.js';

const FEATURE_CREATE = 1;
const FEATURE_DELETE = 2;
const FEATURE_UPDATE = 4;
const TICK_MS = 15000;
const RETRY_SECONDS = [15, 30, 60, 120, 300];
const HOLD_TO_EXIT_MS = 1500;

class FamilyWallCalendar extends LitElement {
  static properties = {
    fs: { type: Boolean, reflect: true },
    _view: { state: true },
    _anchor: { state: true },
    _hidden: { state: true },
    _modal: { state: true },
    _slots: { state: true },
    _now: { state: true },
    _dataVersion: { state: true },
    _toast: { state: true },
    _connected: { state: true },
    _person: { state: true },
    _nightOn: { state: true },
    _choreItems: { state: true },
    _dragKey: { state: true },
    _morningOn: { state: true },
    _dragOver: { state: true },
  };

  static styles = [shared, cardStyles];

  constructor() {
    super();
    this._view = 'month';
    this._anchor = sod(new Date());
    this._now = new Date();
    this._modal = null;
    this._person = null;
    this._nightOn = false;
    this._morningOn = false;
    this._choreItems = {};
    this._choreSubs = null;
    this._drag = null;
    this._dragKey = null;
    this._dragOver = null;
    this._dragEndedAt = 0;
    // Lit listener objects (options must be fixed): swallow the click that ends a drag,
    // and stop the page scrolling while a chore is being dragged by touch.
    this._clickGuard = { capture: true, handleEvent: (e) => { if (Date.now() - this._dragEndedAt < 400) { e.stopPropagation(); e.preventDefault(); } } };
    this._touchGuard = { passive: false, handleEvent: (e) => { if (this._drag && this._drag.active) e.preventDefault(); } };
    this._slots = null;
    this._toast = null;
    this._connected = true;
    this._dataVersion = 0;
    this._retryIndex = 0;
    this._lastTouch = Date.now();
    this._hidden = new Set(this._load('hidden', []));
    this._fetchEvents = (entity, s, e) => this._hass.callApi('GET',
      `calendars/${entity}?start=${encodeURIComponent(s)}&end=${encodeURIComponent(e)}`);
    this._store = new CalendarStore(this._fetchEvents, { ttlMs: 5 * 60000 });
    this._onVisibility = () => (document.hidden ? this._pause() : this._resume());
    this._onActivity = () => { this._lastTouch = Date.now(); };
    this._resizeObserver = new ResizeObserver(() => this._measure());
  }

  // ---------------------------------------------------------------- HA API
  setConfig(config) {
    const cfg = normalizeConfig(config); // throws -> HA shows the message
    this._cfg = cfg;
    this._view = cfg.default_view;
    this.fs = cfg.fullscreen;
    this._store = new CalendarStore(this._fetchEvents, { ttlMs: cfg.refresh_minutes * 60000 });
    this._unsubscribeChores();
    this._choreItems = {};
    this._whoOf = peopleMatcher(cfg.people);
    this._whoCache = new Map();
    this._person = null;
    this._ensureFonts();
    if (this._hass) this._refresh(true);
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    const connected = hass.connected !== false;
    if (connected !== this._connected) {
      this._connected = connected;
      if (connected) this._refresh(true);
    }
    if (first) this._resume();
  }

  get hass() { return this._hass; }

  getCardSize() { return 12; }

  // ------------------------------------------------------------- lifecycle
  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('visibilitychange', this._onVisibility);
    this.addEventListener('pointerdown', this._onActivity);
    this.addEventListener('keydown', this._onActivity);
    this.updateComplete.then(() => {
      const body = this.renderRoot.querySelector('.body');
      if (body) this._resizeObserver.observe(body);
    });
    this._resume();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.removeEventListener('pointerdown', this._onActivity);
    this.removeEventListener('keydown', this._onActivity);
    this._resizeObserver.disconnect();
    this._pause();
    this._unsubscribeChores();
    this._dragStop();
    this._setBrightness(false);
  }

  /** Start ticking and polling. No-op while the page is hidden (screen off). */
  _resume() {
    if (!this._hass || !this._cfg || !this.isConnected || document.hidden) return;
    this._pause();
    this._tickTimer = setInterval(() => this._tick(), TICK_MS);
    this._pollTimer = setInterval(() => this._refresh(true), this._cfg.refresh_minutes * 60000);
    this._tick();
    this._refresh();
    this._subscribeChores();
  }

  _pause() {
    clearInterval(this._tickTimer);
    clearInterval(this._pollTimer);
    clearTimeout(this._retryTimer);
    clearTimeout(this._holdTimer);
  }

  updated() {
    this._measure();
  }

  // ------------------------------------------------------------------ data
  _range() { return viewRange(this._view, this._anchor, this._cfg.first_day); }

  _neededMonths() { const r = this._range(); return monthsCovering(r.start, r.end); }

  /** Months the previous/next screen needs, loaded quietly in the background. */
  _neighbourMonths() {
    const fd = this._cfg.first_day;
    const prev = viewRange(this._view, stepAnchor(this._view, this._anchor, -1), fd);
    const next = viewRange(this._view, stepAnchor(this._view, this._anchor, 1), fd);
    return monthsCovering(prev.start, next.end);
  }

  /** Load what the current screen needs (cached unless `force`), then pre-load neighbours. */
  async _refresh(force = false) {
    if (!this._hass || !this._cfg) return;
    const cals = this._cfg.calendars;
    const ok = await this._store.ensure(this._neededMonths(), cals, { force });
    this._dataVersion = this._store.version;
    clearTimeout(this._retryTimer);
    if (ok) {
      this._retryIndex = 0;
    } else if (this._connected) {
      const s = RETRY_SECONDS[Math.min(this._retryIndex++, RETRY_SECONDS.length - 1)];
      this._retryTimer = setTimeout(() => this._refresh(true), s * 1000);
    }
    await this._store.ensure(this._neighbourMonths(), cals);
    this._store.prune(this._anchor);
    this._dataVersion = this._store.version;
  }

  /** Visible events in [start, end): calendar not hidden, and about the focused person if one is chosen. */
  _eventsIn(start, end) {
    return this._store.eventsIn(start, end).filter((e) => !this._hidden.has(e.ci)
      && (this._person == null || this._who(e).includes(this._person)));
  }

  /** Indexes of the people named in an event's title (cached per event). */
  _who(e) {
    let w = this._whoCache.get(e.id);
    if (!w) {
      if (this._whoCache.size > 5000) this._whoCache.clear();
      w = this._whoOf(e.summary);
      this._whoCache.set(e.id, w);
    }
    return w;
  }

  _findEvent(id) {
    const { start, end } = this._range();
    return this._store.eventsIn(addDays(start, -40), addDays(end, 40)).find((e) => e.id === id);
  }

  _supports(ci, feature) {
    const st = this._hass && this._hass.states[this._cfg.calendars[ci].entity];
    return !!(st && (st.attributes.supported_features & feature));
  }

  // ----------------------------------------------------------------- ticks
  _tick() {
    const now = new Date();
    if (ymd(now) !== ymd(this._now)) this._anchor = sod(now); // midnight rollover
    this._now = now;
    const idleMs = this._cfg.idle_reset_minutes * 60000;
    if (now - this._lastTouch > idleMs && this._isAwayFromHome() && !this._addDialogDirty()) this._goHome();
    this._updateNight(now);
    this._updateMorning(now);
  }

  // ---------------------------------------------------------------- chores
  /** Live to-do items for each chore list (HA pushes every change). */
  _subscribeChores() {
    const meals = this._cfg.meals;
    const entities = [...new Set([...this._cfg.chores.map((l) => l.todo), ...(meals ? [meals.todo, ...meals.shopping] : [])])];
    if (this._choreSubs || !this._hass || !this._hass.connection || !entities.length) return;
    this._choreSubs = entities.map((entity) => this._hass.connection.subscribeMessage(
      (msg) => { this._choreItems = { ...this._choreItems, [entity]: msg.items || [] }; },
      { type: 'todo/item/subscribe', entity_id: entity },
    ).catch(() => { this._choreItems = { ...this._choreItems, [entity]: [] }; return null; }));
  }

  // ----------------------------------------------------------------- meals
  /** Meals by date (cached per pushed list). */
  _meals() {
    const items = this._cfg.meals && this._choreItems[this._cfg.meals.todo];
    if (!items) return null;
    if (this._mealCache && this._mealCache.items === items) return this._mealCache;
    this._mealCache = { items, byDate: mealsByDate(items) };
    return this._mealCache;
  }

  /** Shopping lists (e.g. Bring! stores) with their live items, for the dinner form. */
  _stores() {
    return this._cfg.meals.shopping.map((entity) => {
      const st = this._hass.states[entity];
      return { entity, name: (st && st.attributes.friendly_name) || entity.slice(5), items: this._choreItems[entity] || [] };
    });
  }

  _mealTodo(service, data) {
    return this._hass.callService('todo', service, data, { entity_id: this._cfg.meals.todo });
  }

  async _saveMeal(data, meal) {
    if (meal) await this._mealTodo('update_item', { item: meal.uid, rename: data.summary, due_date: data.due_date, description: data.description });
    else await this._mealTodo('add_item', { item: data.summary, due_date: data.due_date, ...(data.description ? { description: data.description } : {}) });
    this._modal = null;
    this._showToast(meal ? `Saved “${data.summary}”` : `Dinner planned: ${data.summary}`);
  }

  async _deleteMeal(meal) {
    await this._mealTodo('remove_item', { item: meal.uid });
    this._modal = null;
    this._showToast(`Removed “${meal.dish}”`);
  }

  /** Put ingredients on the shopping list (Bring!, HA Shopping List, any to-do list). */
  async _shop(entity, names) {
    for (const item of names) await this._hass.callService('todo', 'add_item', { item }, { entity_id: entity });
    const st = this._hass.states[entity];
    this._showToast(`Added ${names.length} to ${(st && st.attributes.friendly_name) || 'the list'}`);
  }

  // --------------------------------------------------------------- morning
  /** Morning window + nobody touching the screen: show the briefing. */
  _updateMorning(now) {
    const m = this._cfg.morning;
    const on = !!m && !this._nightOn && isNight(now, m.start, m.end) && Date.now() - this._lastTouch > m.idle_minutes * 60000;
    if (on === this._morningOn) return;
    if (on) {
      if (this._addDialogDirty()) return;
      this._goHome();
    }
    this._morningOn = on;
  }

  _unsubscribeChores() {
    for (const p of this._choreSubs || []) p.then((unsub) => unsub && unsub()).catch(() => {});
    this._choreSubs = null;
  }

  /** Chores of one list for today (null until loaded), in display order. */
  _choresFor(li) {
    const items = this._choreItems[this._cfg.chores[li].todo];
    if (!items) return null;
    return items.map((it) => toChore(it, this._now)).filter((c) => c.state !== 'hidden').sort(choreOrder);
  }

  _todo(service, li, data) {
    return this._hass.callService('todo', service, data, { entity_id: this._cfg.chores[li].todo });
  }

  async _toggleChore(li, c) {
    const patch = c.state === 'done' ? untickPatch(c, this._now, this._cfg.first_day) : tickPatch(c, this._now, this._cfg.first_day);
    try {
      await this._todo('update_item', li, { item: c.uid, ...patch });
    } catch (e) {
      this._showToast(`Couldn't update “${c.summary}”`);
    }
  }

  /** Add, edit, or move a chore between lists (add to the new list, then remove from the old). */
  async _saveChore(li, data, original, originalLi) {
    const fields = { due_date: data.due_date };
    if (data.description) fields.description = data.description;
    if (!original) {
      await this._todo('add_item', li, { item: data.summary, ...fields });
    } else if (li === originalLi) {
      const status = data.status && data.status !== (original.completed ? 'completed' : 'needs_action') ? { status: data.status } : {};
      await this._todo('update_item', li, { item: original.uid, rename: data.summary, due_date: data.due_date, description: data.description, ...status });
    } else {
      await this._todo('add_item', li, { item: data.summary, ...fields });
      await this._todo('remove_item', originalLi, { item: original.uid });
    }
    this._modal = null;
    this._showToast(original ? `Saved “${data.summary}”` : `Added “${data.summary}” for ${this._cfg.chores[li].name}`);
  }

  /** What was on screen when feedback was sent (the form closes over the view, so it's still current). */
  _feedbackContext() {
    const screen = this._view === 'chores' ? 'chores view' : `${this._view} view, ${periodLabel(this._view, this._anchor, this._cfg.first_day)}`;
    return {
      screen: this._person != null ? `${screen}, showing only ${this._cfg.people[this._person].name}` : screen,
      version: VERSION,
      display: `${window.innerWidth}×${window.innerHeight}`,
      now: new Date(),
    };
  }

  async _saveFeedback(r, from) {
    await this._hass.callService('todo', 'add_item', { item: r.item, description: r.description }, { entity_id: this._cfg.feedback.todo });
    if (from) this._save('feedbackFrom', from);
    this._modal = null;
    this._showToast('Thanks! Your feedback is saved');
  }

  /** Drag-and-drop between lists: add a copy to the new list, then remove the original. */
  async _moveChore(from, to, c) {
    const { add, complete } = movePayload(c);
    const dest = this._cfg.chores[to];
    try {
      await this._todo('add_item', to, add);
      if (complete) await this._todo('update_item', to, { item: c.summary, status: 'completed' });
      await this._todo('remove_item', from, { item: c.uid });
      this._showToast(dest.pool ? `“${c.summary}” is up for grabs again` : `${dest.name} took “${c.summary}”`);
    } catch (e) {
      this._showToast(`Couldn't move “${c.summary}”`);
    }
  }

  // Press and hold (touch) or just drag (mouse) a chore, drop it on another column.
  // A finger that moves before the hold completes is a scroll, not a drag.
  _dragDown(e, li, c) {
    if (e.button > 0 || this._drag || this._cfg.chores.length < 2) return;
    const touch = e.pointerType !== 'mouse';
    const d = { li, c, el: e.currentTarget, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch, active: false };
    const move = (ev) => this._dragMove(ev);
    const up = (ev) => ev.pointerId === d.id && this._dragStop(true);
    const cancel = (ev) => ev.pointerId === d.id && this._dragStop(false);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    d.cleanup = () => {
      clearTimeout(d.timer);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    if (touch) d.timer = setTimeout(() => this._dragBegin(), 380);
    this._drag = d;
  }

  _dragMove(ev) {
    const d = this._drag;
    if (!d || ev.pointerId !== d.id) return;
    d.x = ev.clientX; d.y = ev.clientY;
    const dist = Math.hypot(d.x - d.x0, d.y - d.y0);
    if (!d.active) {
      if (d.touch) { if (dist > 10) this._dragStop(false); return; }
      if (dist < 6) return;
      this._dragBegin();
    }
    d.ghost.style.left = `${d.x - d.dx}px`;
    d.ghost.style.top = `${d.y - d.dy}px`;
    const col = this.renderRoot.elementFromPoint(d.x, d.y)?.closest('.clist');
    this._dragOver = col ? Number(col.dataset.li) : null;
  }

  _dragBegin() {
    const d = this._drag;
    if (!d || d.active || !d.el.isConnected) return;
    d.active = true;
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* not allowed */ }
    const r = d.el.getBoundingClientRect();
    const cs = getComputedStyle(d.el);
    const ghost = d.el.cloneNode(true);
    ghost.classList.add('ghost');
    for (const v of ['--ink', '--bg', '--soft']) ghost.style.setProperty(v, cs.getPropertyValue(v));
    Object.assign(ghost.style, { width: `${r.width}px`, left: `${r.left}px`, top: `${r.top}px` });
    d.dx = d.x0 - r.left; d.dy = d.y0 - r.top;
    d.ghost = ghost;
    this.renderRoot.appendChild(ghost);
    this._dragKey = { li: d.li, uid: d.c.uid };
    this._dragOver = d.li;
  }

  /** End (or abandon) a drag; `drop` moves the chore if it's over another column. */
  _dragStop(drop) {
    const d = this._drag;
    if (!d) return;
    d.cleanup();
    this._drag = null;
    if (d.active) {
      this._dragEndedAt = Date.now();
      d.ghost.remove();
      const to = this._dragOver;
      if (drop && to != null && to !== d.li) this._moveChore(d.li, to, d.c);
    }
    this._dragKey = null;
    this._dragOver = null;
  }

  async _deleteChore(li, c) {
    await this._todo('remove_item', li, { item: c.uid });
    this._modal = null;
    this._showToast(`Deleted “${c.summary}”`);
  }

  // ----------------------------------------------------------------- night
  /** Go dark inside the night window once nobody has touched the screen for wake_minutes. */
  _updateNight(now) {
    const n = this._cfg.night;
    const on = !!n && isNight(now, n.start, n.end) && Date.now() - this._lastTouch > n.wake_minutes * 60000;
    if (on === this._nightOn) return;
    if (on) {
      if (this._addDialogDirty()) return; // never throw away a half-typed event
      this._goHome();
      const day = previewDay(now).date;
      this._store.ensure(monthsCovering(day, addDays(day, 1)), this._cfg.calendars)
        .then(() => { this._dataVersion = this._store.version; });
    }
    this._nightOn = on;
    this._setBrightness(on);
  }

  _wake() {
    this._lastTouch = Date.now();
    this._nightOn = false;
    this._setBrightness(false);
  }

  /**
   * Real backlight control when running in Fully Kiosk Browser with its
   * JavaScript Interface enabled (window.fully). Elsewhere it's a no-op and the
   * dark night screen is all there is.
   */
  _setBrightness(night) {
    const fully = window.fully;
    const level = this._cfg && this._cfg.night && this._cfg.night.brightness;
    if (!fully || level == null) return;
    try {
      if (night) {
        if (this._dayBrightness == null) this._dayBrightness = Number(fully.getScreenBrightness());
        fully.setScreenBrightness(level);
      } else if (this._dayBrightness != null) {
        fully.setScreenBrightness(this._dayBrightness);
        this._dayBrightness = null;
      }
    } catch (e) { /* older Fully versions: keep the dark screen only */ }
  }

  _isAwayFromHome() {
    if (this._modal || this._person != null) return true;
    if (this._view !== this._cfg.default_view) return true;
    const home = viewRange(this._view, new Date(), this._cfg.first_day);
    return +this._range().start !== +home.start;
  }

  _addDialogDirty() {
    const dlg = this.renderRoot.querySelector('gfc-add-event, gfc-chore-form, gfc-meal-form, gfc-feedback-form');
    return !!(dlg && dlg.dirty);
  }

  /** {lat, lon} of zone.home (biases address suggestions), cached while it doesn't move. */
  _home() {
    const z = this._hass && this._hass.states['zone.home'];
    const a = z && z.attributes;
    if (!a || typeof a.latitude !== 'number') return null;
    if (!this._homeLoc || this._homeLoc.lat !== a.latitude || this._homeLoc.lon !== a.longitude) this._homeLoc = { lat: a.latitude, lon: a.longitude };
    return this._homeLoc;
  }

  _goHome() {
    this._modal = null;
    this._person = null;
    this._view = this._cfg.default_view;
    this._anchor = sod(new Date());
    this._refresh();
  }

  // --------------------------------------------------------------- layout
  /** Work out how many event rows fit per week before events are placed. */
  _measure() {
    if (this._view !== 'month') return;
    const grid = this.renderRoot.querySelector('.mgrid');
    if (!grid) return;
    const weeks = Number(grid.dataset.weeks) || 5;
    const fontPx = parseFloat(getComputedStyle(grid).fontSize) || 16;
    const slots = slotsFor(grid.clientHeight / weeks, fontPx);
    if (slots !== this._slots) this._slots = slots;
  }

  // ------------------------------------------------------------- actions
  _setView(view) {
    this._view = view;
    // Week/day views open on today if today is in the month being browsed;
    // otherwise on the first day of that month.
    const now = new Date();
    const sameMonth = now.getMonth() === this._anchor.getMonth() && now.getFullYear() === this._anchor.getFullYear();
    if (view !== 'month') this._anchor = sameMonth ? sod(now) : new Date(this._anchor.getFullYear(), this._anchor.getMonth(), 1);
    this._refresh();
  }

  _step(dir) { this._anchor = stepAnchor(this._view, this._anchor, dir); this._refresh(); }

  _goToday() { this._anchor = sod(new Date()); this._refresh(); }

  _toggleCalendar(ci) {
    const hidden = new Set(this._hidden);
    if (hidden.has(ci)) hidden.delete(ci); else hidden.add(ci);
    this._hidden = hidden;
    this._save('hidden', [...hidden]);
  }

  /** Default day for "Add event": the tapped day, else today if visible, else the first visible day. */
  _defaultAddDate(date) {
    if (date) return date;
    const today = sod(new Date());
    const { start, end } = this._range();
    if (today >= start && today < end) return ymd(today);
    if (this._view === 'month') return ymd(new Date(this._anchor.getFullYear(), this._anchor.getMonth(), 1));
    return ymd(start);
  }

  _openAdd(date) {
    if (!this._writableCalendars().length) { this._showToast('No calendar here accepts new events'); return; }
    this._modal = { type: 'add', date: this._defaultAddDate(date) };
  }

  _writableCalendars() {
    return this._cfg.calendars.filter((c) => this._supports(c.i, FEATURE_CREATE));
  }

  async _createEvent(ci, event, firstDay) {
    const cal = this._cfg.calendars[ci];
    await this._hass.callWS({ type: 'calendar/event/create', entity_id: cal.entity, event });
    this._save('lastCal', ci);
    await this._afterWrite(ci, firstDay, `Added “${event.summary}” to ${cal.name}`);
  }

  /**
   * Save an edited event. Calendars that support updates are updated in place.
   * Others (Google: create + delete only) get the new version created first and
   * the original deleted second, so a failure can leave a duplicate but never
   * loses the event. One date of a repeating event is replaced on its own.
   */
  async _saveEdit(orig, ci, event, firstDay) {
    const src = this._cfg.calendars[orig.ci];
    const dst = this._cfg.calendars[ci];
    const target = (m) => (orig.rid ? { ...m, recurrence_id: orig.rid } : m);
    if (ci === orig.ci && this._supports(ci, FEATURE_UPDATE)) {
      await this._hass.callWS(target({ type: 'calendar/event/update', entity_id: src.entity, uid: orig.uid, event }));
    } else {
      await this._hass.callWS({ type: 'calendar/event/create', entity_id: dst.entity, event }); // throws: nothing changed
      try {
        await this._hass.callWS(target({ type: 'calendar/event/delete', entity_id: src.entity, uid: orig.uid }));
      } catch (err) {
        await this._afterWrite(ci, firstDay, 'Saved, but the old copy is still there. Open it and delete it.', 7000);
        return;
      }
    }
    await this._afterWrite(ci, firstDay, ci === orig.ci ? `Saved “${event.summary}”` : `Moved “${event.summary}” to ${dst.name}`);
  }

  /** After adding/editing: close, show the result, make sure it's visible, reload. */
  async _afterWrite(ci, firstDay, message, toastMs) {
    if (this._hidden.has(ci)) this._toggleCalendar(ci);
    this._modal = null;
    const { start, end } = this._range();
    if (firstDay < start || firstDay >= end) this._anchor = firstDay;
    this._store.invalidateAll();
    this._showToast(message, toastMs);
    await this._refresh(true);
  }

  _canEdit(e) {
    if (!e.uid || !formCanEdit(e)) return false;
    if (this._supports(e.ci, FEATURE_UPDATE)) return true;
    return this._supports(e.ci, FEATURE_DELETE) && this._writableCalendars().length > 0;
  }

  async _deleteEvent(e) {
    this._modal = { ...this._modal, stage: 'busy' };
    try {
      const msg = { type: 'calendar/event/delete', entity_id: this._cfg.calendars[e.ci].entity, uid: e.uid };
      if (e.rid) msg.recurrence_id = e.rid;
      await this._hass.callWS(msg);
    } catch (err) {
      this._modal = { ...this._modal, stage: 'error', error: (err && (err.message || err.code)) || String(err) };
      return;
    }
    this._modal = null;
    this._store.invalidateAll();
    this._showToast(`Deleted “${e.summary}”`);
    await this._refresh(true);
  }

  /** Open the month/year picker just under the period title. */
  _openPicker() {
    const btn = this.renderRoot.querySelector('.period');
    const r = btn ? btn.getBoundingClientRect() : { left: 24, bottom: 120 };
    this._modal = { type: 'picker', x: Math.max(8, r.left), y: r.bottom + 8 };
  }

  _pickDate(date) {
    this._modal = null;
    this._anchor = date;
    this._refresh();
  }

  _showToast(msg, ms = 3200) {
    this._toast = msg;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { this._toast = null; }, ms);
  }

  _holdStart() {
    clearTimeout(this._holdTimer);
    this._holdTimer = setTimeout(() => {
      this.fs = !this.fs;
      if (!this.fs) this._showToast('Full screen off until the page reloads');
    }, HOLD_TO_EXIT_MS);
  }

  // ------------------------------------------------------------- helpers
  _ensureFonts() {
    if (document.getElementById('gfc-fonts')) return;
    const b = this._cfg.fonts_base;
    const s = document.createElement('style');
    s.id = 'gfc-fonts';
    s.textContent = `@font-face{font-family:'GFC Nunito';src:url(${b}nunito.woff2) format('woff2');font-weight:200 1000;font-display:swap}
      @font-face{font-family:'GFC Ovo';src:url(${b}ovo.woff2) format('woff2');font-weight:400;font-display:swap}`;
    document.head.appendChild(s);
  }

  _load(key, fallback) {
    try { const v = localStorage.getItem(`gfc.${key}`); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }

  _save(key, value) {
    try { localStorage.setItem(`gfc.${key}`, JSON.stringify(value)); } catch (e) { /* private mode etc. */ }
  }

  _banners() {
    const out = [];
    if (!this._connected) out.push('Reconnecting to Home Assistant… showing the last events it loaded.');
    const haTz = this._hass && this._hass.config && this._hass.config.time_zone;
    const myTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (haTz && myTz && haTz !== myTz) out.push(`This screen's time zone (${myTz}) differs from Home Assistant's (${haTz}); times may be off.`);
    return out;
  }

  /** Everything the view templates need, in one object. */
  _context() {
    const { start, end } = this._range();
    return {
      cfg: this._cfg,
      cals: this._cfg.calendars,
      people: this._cfg.people,
      choresFor: (li) => this._choresFor(li),
      meals: this._cfg.meals ? (this._meals() || { byDate: new Map() }) : null,
      drag: {
        key: this._dragKey, over: this._dragOver, clickGuard: this._clickGuard, touchGuard: this._touchGuard,
        down: (e, li, c) => this._dragDown(e, li, c),
      },
      who: (e) => this._who(e),
      focus: this._person,
      view: this._view,
      anchor: this._anchor,
      now: this._now,
      today: sod(this._now),
      slots: this._slots,
      pickerOpen: !!(this._modal && this._modal.type === 'picker'),
      hidden: this._hidden,
      events: this._eventsIn(start, end),
      dayEvents: (d) => this._eventsIn(d, addDays(d, 1)),
      forecast: forecastMap(this._hass.states[this._cfg.forecast]),
      weather: this._hass.states[this._cfg.weather],
      errors: this._store.errorsFor(this._neededMonths()),
      canDelete: (e) => !!e.uid && this._supports(e.ci, FEATURE_DELETE),
      canEdit: (e) => this._canEdit(e),
      on: {
        toggle: (ci) => this._toggleCalendar(ci),
        setView: (v) => this._setView(v),
        step: (dir) => this._step(dir),
        goToday: () => this._goToday(),
        add: (date) => this._openAdd(date),
        openDay: (date) => { this._modal = { type: 'day', date }; },
        openEvent: (id, fromDay) => { this._modal = { type: 'event', id, fromDay, stage: 'view' }; },
        closeModal: () => { this._modal = null; },
        deleteStage: (stage) => { this._modal = { ...this._modal, stage }; },
        deleteEvent: (e) => this._deleteEvent(e),
        editEvent: (e) => { this._modal = { type: 'edit', id: e.id }; },
        openPicker: () => this._openPicker(),
        addChore: (li) => { this._modal = { type: 'chore', li }; },
        editChore: (li, c) => { this._modal = { type: 'chore', li, uid: c.uid }; },
        toggleChore: (li, c) => this._toggleChore(li, c),
        openMeal: (date, uid) => { this._modal = { type: 'meal', date, uid }; },
        openFeedback: () => { this._modal = { type: 'feedback' }; },
        focusPerson: (i) => { this._person = this._person === i ? null : i; },
        holdStart: () => this._holdStart(),
        holdEnd: () => clearTimeout(this._holdTimer),
      },
    };
  }

  // -------------------------------------------------------------- render
  render() {
    if (!this._cfg || !this._hass) return nothing;
    const ctx = this._context();
    if (this._nightOn) {
      const p = previewDay(this._now);
      const preview = { ...p, events: this._store.eventsIn(p.date, addDays(p.date, 1)).filter((e) => !this._hidden.has(e.ci)) };
      return renderNight(ctx, preview, () => this._wake());
    }
    if (this._morningOn) {
      return renderMorning(ctx, () => { this._lastTouch = Date.now(); this._morningOn = false; });
    }
    const body = { month: renderMonth, week: renderWeek, day: renderDay, chores: renderChores }[this._view](ctx);
    return html`
      <div class="app ${this._cfg.feedback ? 'has-fab' : ''}">
        ${renderHeader(ctx)}
        ${renderBanners(this._banners())}
        <div class="body">${body}</div>
        ${this._cfg.feedback ? html`<button class="fab-fb" aria-label="Send feedback" title="Report a problem or suggest an idea"
            @click=${ctx.on.openFeedback}>${ICON.feedback}</button>` : nothing}
      </div>
      ${this._renderModal(ctx)}
      <div class="toast ${this._toast ? 'show' : ''}" role="status">${this._toast || ''}</div>`;
  }

  _renderModal(ctx) {
    const m = this._modal;
    if (!m) return nothing;
    const closeOnBackdrop = (ev) => { if (ev.target === ev.currentTarget) this._modal = null; };
    if (m.type === 'picker') {
      return html`<div class="ov clear" @click=${closeOnBackdrop}><div class="pop" style="left:${m.x}px;top:${m.y}px">
        <gfc-month-picker .anchor=${this._anchor} .onPick=${(d) => this._pickDate(d)} .onClose=${() => { this._modal = null; }}></gfc-month-picker>
      </div></div>`;
    }
    let content;
    let wide = false;
    if (m.type === 'day') content = renderDaySheet(ctx, m.date);
    else if (m.type === 'event') {
      const e = this._findEvent(m.id);
      if (!e) return nothing;
      content = renderEventDetails(ctx, e, m);
    } else if (m.type === 'chore') {
      const chore = m.uid ? (this._choresFor(m.li) || []).find((c) => c.uid === m.uid) : null;
      if (m.uid && !chore) return nothing;
      content = html`<gfc-chore-form .lists=${this._cfg.chores} .listIndex=${m.li} .chore=${chore} .firstDay=${this._cfg.first_day}
        .onSave=${(li, data) => this._saveChore(li, data, chore, m.li)} .onDelete=${() => this._deleteChore(m.li, chore)}
        .onClose=${() => { this._modal = null; }}></gfc-chore-form>`;
    } else if (m.type === 'feedback') {
      content = html`<gfc-feedback-form .from=${this._cfg.feedback.from} .lastFrom=${this._load('feedbackFrom', null)}
        .context=${() => this._feedbackContext()} .onSave=${(r, from) => this._saveFeedback(r, from)}
        .onClose=${() => { this._modal = null; }}></gfc-feedback-form>`;
    } else if (m.type === 'meal') {
      const items = this._choreItems[this._cfg.meals.todo] || [];
      const meal = m.uid ? (this._meals()?.byDate.get(m.date) || []).find((x) => x.uid === m.uid) : null;
      if (m.uid && !meal) return nothing;
      content = html`<gfc-meal-form .date=${m.date} .meal=${meal} .recent=${recentDishes(items)}
        .stores=${this._stores()} .store=${this._load('lastStore', null)} .onStore=${(e) => this._save('lastStore', e)}
        .onShop=${(entity, names) => this._shop(entity, names)}
        .onSave=${(data) => this._saveMeal(data, meal)} .onDelete=${() => this._deleteMeal(meal)}
        .onClose=${() => { this._modal = null; }}></gfc-meal-form>`;
    } else if (m.type === 'edit') {
      const e = this._findEvent(m.id);
      if (!e) return nothing;
      wide = true;
      const note = this._supports(e.ci, FEATURE_UPDATE) ? ''
        : 'Saving replaces this event with an updated copy. Guests and reminders added in Google Calendar aren’t kept.';
      content = html`<gfc-add-event .calendars=${this._writableCalendars()} .people=${this._cfg.people} .event=${e} .editNote=${note} .places=${this._cfg.places} .near=${this._home()}
        .onSave=${(c, ev, day) => this._saveEdit(e, c, ev, day)} .onClose=${() => { this._modal = null; }}></gfc-add-event>`;
    } else if (m.type === 'add') {
      wide = true;
      const writable = this._writableCalendars();
      const last = this._load('lastCal', null);
      const ci = writable.some((c) => c.i === last) ? last : writable[0].i;
      content = html`<gfc-add-event .calendars=${writable} .people=${this._cfg.people} .date=${m.date} .calendarIndex=${ci} .firstDay=${this._cfg.first_day} .places=${this._cfg.places} .near=${this._home()}
        .onSave=${(c, ev, day) => this._createEvent(c, ev, day)} .onClose=${() => { this._modal = null; }}></gfc-add-event>`;
    }
    return html`<div class="ov" @click=${closeOnBackdrop}><div class="sheet ${wide ? 'wide' : ''}">${content}</div></div>`;
  }
}

if (!customElements.get('family-wall-calendar')) {
  customElements.define('family-wall-calendar', FamilyWallCalendar);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'family-wall-calendar', name: 'Family Wall Calendar', description: 'Skylight-style family wall calendar' });
  console.info(`%c FAMILY-WALL-CALENDAR %c ${VERSION} `, `background:${ACCENT};color:#fff;font-weight:700`, 'background:#eee;color:#333');
}

export { FamilyWallCalendar };
