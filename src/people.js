// Which family members an event is about, from the names in its title.
// "Leo's Soccer" -> Leo; "Maya + Leo swim" -> both; "Mayata" -> nobody.

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Build a function that returns the indexes of people named in a title.
 * Names match whole words, any case; a possessive ('s) still matches.
 * @param {Array<{match: string[]}>} people  from normalizeConfig
 * @returns {(title: string) => number[]}
 */
export function peopleMatcher(people) {
  const patterns = people.map((p) => new RegExp(`(^|[^\\p{L}])(${p.match.map(escapeRe).join('|')})(?=$|[^\\p{L}])`, 'iu'));
  return (title) => patterns.reduce((found, re, i) => (re.test(title || '') ? [...found, i] : found), []);
}

/**
 * Rewrite a title so exactly the `selected` people are named, in the style the
 * family already uses: "Leo's swim", "Leo & Maya's dentist".
 *  - A leading name prefix ("Leo's", "Leo & Maya's", "Maya:") is rebuilt.
 *  - A deselected name elsewhere in the title is removed (with a "with/and/&" before it).
 *  - A selected name already elsewhere in the title isn't added again.
 * @param {string} title
 * @param {Array<{name: string, match: string[]}>} people
 * @param {number[]} selected  indexes into people
 */
export function setPeopleInTitle(title, people, selected) {
  const all = people.flatMap((p) => p.match).map(escapeRe).join('|');
  if (!all) return title;
  const name = `(?:${all})`;
  const prefix = new RegExp(`^\\s*${name}(?:\\s*(?:&|\\+|and|,)\\s*${name})*(?:['’]s)?\\s*(?:[:\\-–]\\s*)?`, 'iu');
  let rest = title.replace(prefix, '');

  people.forEach((p, i) => {
    if (selected.includes(i)) return;
    const re = new RegExp(`(\\s*(?:with|and|&|\\+|,)\\s*)?(^|[^\\p{L}])(?:${p.match.map(escapeRe).join('|')})(?:['’]s)?(?=$|[^\\p{L}])`, 'giu');
    rest = rest.replace(re, (m, conn, before) => (conn ? '' : before));
  });
  rest = rest.replace(/\s{2,}/g, ' ').replace(/^[\s,&+:–-]+/, '').trimEnd();

  const inRest = peopleMatcher(people)(rest);
  const lead = [...selected].sort((a, b) => a - b).filter((i) => !inRest.includes(i)).map((i) => people[i].name);
  if (!lead.length) return rest;
  const names = lead.length === 1 ? lead[0] : `${lead.slice(0, -1).join(', ')} & ${lead[lead.length - 1]}`;
  return `${names}'s ${rest}`;
}
