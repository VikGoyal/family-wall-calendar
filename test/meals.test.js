import { test, eq, ok } from './lib.js';
import { storeWith, splitIngredients, parseMealDescription, mealDescription, mealsByDate, recentDishes, onList, mealPayload, toMeal } from '../src/meals.js';

test('ingredients text', () => {
  eq(splitIngredients(' tortillas, Beans;\navocado , beans,, '), ['tortillas', 'Beans', 'avocado']);
  eq(parseMealDescription('Ingredients: rice, dal\nMom’s recipe'), { ingredients: ['rice', 'dal'], notes: 'Mom’s recipe' });
  eq(parseMealDescription('just notes'), { ingredients: [], notes: 'just notes' });
  eq(mealDescription({ ingredients: ['rice', 'dal'], notes: ' x ' }), 'Ingredients: rice, dal\nx');
  eq(mealDescription({ ingredients: [], notes: '' }), null);
});

test('by date and make-again list', () => {
  const items = [
    { uid: '1', summary: 'Tacos', due: '2026-11-20', description: 'Ingredients: tortillas' },
    { uid: '2', summary: 'Dal rice', due: '2026-11-22', description: null },
    { uid: '3', summary: 'tacos', due: '2026-11-27', description: 'Ingredients: tortillas, salsa' },
    { uid: '4', summary: 'No date', description: null },
  ];
  eq(mealsByDate(items).get('2026-11-27').map((m) => m.dish), ['tacos']);
  eq(mealsByDate(items).size, 3);
  eq(recentDishes(items).map((m) => [m.dish, m.ingredients]), [['tacos', ['tortillas', 'salsa']], ['Dal rice', []]]);
  eq(toMeal(items[3]), null);
});

test('shopping list check and payload', () => {
  const shop = [{ summary: 'Avocado', status: 'needs_action' }, { summary: 'salsa', status: 'completed' }];
  ok(onList(shop, ' avocado'));
  ok(!onList(shop, 'salsa'));
  const stores = [{ name: 'Costco', items: [] }, { name: 'Grocery', items: shop }];
  eq(storeWith(stores, 'AVOCADO'), 'Grocery');
  eq(storeWith(stores, 'salsa'), null);
  eq(mealPayload({ dish: ' Tacos ', date: '2026-11-27', ingredients: ['a'], notes: '' }).data,
    { summary: 'Tacos', due_date: '2026-11-27', description: 'Ingredients: a' });
  ok(/name/.test(mealPayload({ dish: '', date: '2026-11-27' }).error));
});
