# Family Wall Calendar ("Chaos Organizer")

A shared family calendar, chore board and dinner planner for a wall tablet,
built as one custom card for [Home Assistant](https://www.home-assistant.io/).
Think of the paper calendar on the fridge, but it fills itself in from your
Google calendars and to-do lists.

**[See it in action →](https://vikgoyal.github.io/family-wall-calendar/)** (short demo clips)
· **[How it's built →](https://vikgoyal.github.io/family-wall-calendar/docs.html)** (architecture and implementation details)

![Month view](docs/media/month.png)

## What it does

- **Day, week and month views** of all your calendars, with colour per calendar and a face per person.
- **Quick add**: type "Maya swim Tue 4pm at the Y" and it fills in the form, with address suggestions as you type.
- **Chores**: a column per person, tick to finish, repeats, plus an "up for grabs" pile you drag chores out of.
- **Dinner plan** on the week view; missing ingredients go to your shopping list in one tap.
- **Morning briefing** and a dim **night clock** for a screen that never turns off.
- **Weather** in the header and on each day.
- **Feedback button**: report a problem or an idea from the wall; it lands on a Home Assistant to-do list.
- One runtime dependency ([Lit](https://lit.dev)), about 150 KB, 100+ unit tests.

Everything household-specific (calendars, people, lists, colours) is card config. The code holds no names.

## Install

You need Home Assistant with at least one `calendar.*` entity, and Node 20+ to build.

```sh
git clone https://github.com/VikGoyal/family-wall-calendar
cd family-wall-calendar
npm install
npm run check        # unit tests, then dist/card.js
```

1. Copy `dist/card.js` to `/config/www/family-calendar/v1/card.js` on your Home Assistant box, and
   `fonts/*.woff2` to `/config/www/family-calendar/fonts/` (Samba or File editor add-on, or `scp`).
2. **Settings → Dashboards → ⋮ → Resources → Add resource**: URL `/local/family-calendar/v1/card.js`,
   type *JavaScript module*.
3. Create a dashboard, set its view to **Panel** mode, and add a **Manual** card:

```yaml
type: custom:family-wall-calendar
title: Our Family
calendars:
  - entity: calendar.family
    name: Family
  - entity: calendar.school
    name: School
people:
  - name: Leo
    avatar: boy            # man, woman, boy, girl, or an image URL like /local/family-calendar/avatars/leo.png
  - name: Maya
    avatar: girl
chores:                    # optional: Local To-do lists
  - name: Up for grabs
    todo: todo.up_for_grabs
    pool: true
  - name: Sam
    todo: todo.sam_chores
    avatar: man
weather: weather.forecast_home
```

To update later, copy the new build into a new folder (`v2`, `v3`, ...) and point the resource at it,
so wall tablets can't keep serving a cached old copy.

All options (meals, shopping, night and morning screens, address suggestions, the feedback inbox, the weather forecast
sensor it expects) are in the [configuration docs](https://vikgoyal.github.io/family-wall-calendar/docs.html#config).

## Develop

```sh
npm test                         # unit tests (node:test)
npm run build                    # esbuild -> dist/card.js
python3 tools/devtool.py serve   # then open /dev/index.html: the card with a fake Home Assistant and a demo family
python3 tools/devtool.py shot out.png "view=week"   # headless Chrome screenshot
```

`dev/index.html` takes URL options that drive the card into any state (listed at the top of the file).
`python3 tools/record/record.py` re-records the website's demo clips (needs google-chrome and Pillow).

| Folder | What's in it |
|---|---|
| `src/` | the card: `card.js` (entry), `views/`, `dialogs/`, pure logic modules |
| `test/` | unit tests for the pure modules |
| `dev/` | browser harness with a fake `hass`, demo config and fixtures |
| `fonts/` | Nunito and Ovo (SIL Open Font License) |
| `docs/` | the website, served by GitHub Pages |
| `tools/` | dev server/screenshot helper and the demo recorder |

## License

MIT. The bundled fonts are under the SIL Open Font License.
