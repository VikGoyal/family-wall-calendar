// Dinner plan on a Home Assistant to-do list: one item per meal, due on the day
// it's cooked, ingredients as a readable first line of the notes:
//
//   Ingredients: tortillas, black beans, avocado
//   (any other notes)
//
// Past meals stay on the list; they're the "make again" suggestions.
import { parseYmd, ymd } from './dates.js';

const ING_RE = /^ingredients:\s*(.*)$/i;

/** "a, b\nc" -> ['a', 'b', 'c'] (trimmed, no blanks, no repeats ignoring case). */
export function splitIngredients(text) {
  const seen = new Set();
  return String(text || '').split(/[,\n;]/).map((x) => x.trim()).filter((x) => {
    const k = x.toLowerCase();
    if (!x || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function parseMealDescription(desc) {
  let ingredients = [];
  const notes = [];
  let found = false;
  for (const line of String(desc || '').split('\n')) {
    const m = !found && ING_RE.exec(line.trim());
    if (m) { ingredients = splitIngredients(m[1]); found = true; } else notes.push(line);
  }
  return { ingredients, notes: notes.join('\n').trim() };
}

export function mealDescription({ ingredients, notes }) {
  const lines = [];
  if (ingredients && ingredients.length) lines.push(`Ingredients: ${ingredients.join(', ')}`);
  if (notes && notes.trim()) lines.push(notes.trim());
  return lines.length ? lines.join('\n') : null;
}

/** A to-do item as a meal, or null if it has no date. */
export function toMeal(item) {
  if (!item.due) return null;
  const { ingredients, notes } = parseMealDescription(item.description);
  return { uid: item.uid, dish: item.summary, date: String(item.due).slice(0, 10), ingredients, notes };
}

/** Map of 'YYYY-MM-DD' -> meals that day. */
export function mealsByDate(items) {
  const out = new Map();
  for (const it of items || []) {
    const m = toMeal(it);
    if (!m) continue;
    if (!out.has(m.date)) out.set(m.date, []);
    out.get(m.date).push(m);
  }
  return out;
}

/** Dishes made before, newest first, one per name (with the latest ingredients). */
export function recentDishes(items, limit = 10) {
  const meals = (items || []).map(toMeal).filter(Boolean).sort((a, b) => (a.date < b.date ? 1 : -1));
  const seen = new Set();
  const out = [];
  for (const m of meals) {
    const k = m.dish.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(m);
    if (out.length >= limit) break;
  }
  return out;
}

/** Is this ingredient already on the shopping list (and not ticked off)? */
export function onList(shopItems, name) {
  const k = name.trim().toLowerCase();
  return (shopItems || []).some((it) => it.status !== 'completed' && String(it.summary).trim().toLowerCase() === k);
}

/** Name of the first shopping list (store) this ingredient is already on, or null. */
export function storeWith(stores, name) {
  const s = (stores || []).find((st) => onList(st.items, name));
  return s ? s.name : null;
}

/**
 * Service data for todo.add_item / update_item from the meal form.
 * @param f {dish, date: 'YYYY-MM-DD', ingredients: string[], notes}
 */
export function mealPayload(f) {
  const dish = (f.dish || '').trim();
  if (!dish) return { error: 'What’s for dinner? Give it a name first.' };
  if (!f.date || Number.isNaN(+parseYmd(f.date))) return { error: 'Pick a day.' };
  return { data: { summary: dish, due_date: ymd(parseYmd(f.date)), description: mealDescription(f) } };
}
