// Styles. `shared` is used by the card and by the add-event dialog (which has
// its own shadow root). Month-grid sizes come from MONTH_METRICS.
import { css, unsafeCSS } from 'lit';
import { MONTH_METRICS } from './layout.js';

export const ACCENT = '#5B5FC7';
const em = (n) => unsafeCSS(`${n}em`);

export const shared = css`
  :host {
    --accent: ${unsafeCSS(ACCENT)};
    --ink: #2B2D35;
    --line: #ECEEF2;
    --muted: #A3A7B0;
    --border: #E4E6EB;
  }
  * { box-sizing: border-box; }
  button { font: inherit; color: inherit; cursor: pointer; }
  svg { display: block; }
  .serif { font-family: 'GFC Ovo', Georgia, 'Times New Roman', serif; font-weight: 400; }
  .sp { flex: 1; }
  .hide { display: none !important; }

  .btn { height: 2.35em; min-width: 2.35em; padding: 0 1em; border-radius: 999px; border: 1.5px solid var(--border);
    background: #fff; font-weight: 800; color: #3A3D47; display: inline-flex; align-items: center; justify-content: center;
    gap: .4em; white-space: nowrap; }
  .btn.icon { padding: 0; }
  .btn svg { width: 1.25em; height: 1.25em; }
  .btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  .btn.danger { color: #C0392B; border-color: #F1D3CF; }
  .btn.danger.solid { background: #D9534F; border-color: #D9534F; color: #fff; }
  .btn:disabled { opacity: .6; cursor: default; }
  .btn:active, .chip:active { transform: scale(.97); }

  .sh { display: flex; align-items: center; gap: .6em; margin-bottom: .6em; }
  .sh h2 { margin: 0; font-size: 1.6em; flex: 1; line-height: 1.2; }
  .x { width: 2.4em; height: 2.4em; border-radius: 50%; border: 0; background: #F2F3F6; color: #5A5E69;
    display: flex; align-items: center; justify-content: center; flex: none; }
  .x svg { width: 1.2em; height: 1.2em; }
  .actions { display: flex; justify-content: flex-end; align-items: center; gap: .6em; margin-top: 1.4em; }
  .actions .btn { height: 2.7em; font-size: 1em; }
  .lbl { font-size: .74em; font-weight: 900; color: var(--muted); text-transform: uppercase; letter-spacing: .1em; margin: 1.15em 0 .5em; }
  .lbl small { text-transform: none; letter-spacing: 0; font-weight: 700; font-size: 1em; }
  .chips { display: flex; flex-wrap: wrap; gap: .45em; align-items: center; }
  .chip { padding: .55em 1.05em; border-radius: 999px; border: 1.5px solid var(--border); background: #fff; font-weight: 800;
    color: #3A3D47; display: inline-flex; align-items: center; gap: .45em; }
  .chip i { width: .7em; height: .7em; border-radius: 50%; }
  .chip.on { background: var(--accent); border-color: var(--accent); color: #fff; }
  .err { color: #C0392B; font-weight: 800; margin-top: .8em; }
  .av { display: inline-flex; width: 1.6em; height: 1.6em; border-radius: 50%; overflow: hidden; flex: none; align-items: center;
    justify-content: center; border: .09em solid var(--ring, transparent); }
  .av svg, .av img { width: 100%; height: 100%; }
  .av img { object-fit: cover; display: block; -webkit-user-drag: none; }
  .av-i { color: #fff; font-weight: 900; font-size: .8em; }
  .avs { display: inline-flex; flex: none; }
  .avs .av + .av { margin-left: -.45em; }
  .hint { color: var(--muted); font-weight: 700; font-size: .85em; }
  .confirm { flex: 1; font-weight: 800; color: #C0392B; }
`;

export const cardStyles = css`
  :host {
    display: block;
    --fs: clamp(12px, min(1.25vw, 2vh), 22px);
    font-size: var(--fs);
    font-family: 'GFC Nunito', Nunito, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    color: var(--ink);
  }
  .app { background: #fff; height: calc(100vh - var(--header-height, 56px)); display: flex; flex-direction: column;
    overflow: hidden; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
  :host([fs]) .app { position: fixed; inset: 0; height: 100vh; z-index: 9; }

  /* header */
  .hdr { padding: .85em 1.4em .55em; display: flex; flex-direction: column; gap: .5em; }
  .r { display: flex; align-items: center; gap: .9em; min-width: 0; }
  .title { font-size: 1.85em; white-space: nowrap; }
  .clock { font-size: 1.6em; font-weight: 300; color: #4A4D57; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .now { display: flex; align-items: center; gap: .3em; font-size: 1.2em; color: #4A4D57; font-weight: 600; white-space: nowrap; }
  .now svg { width: 1.7em; height: 1.7em; }
  .dot-sep { width: .3em; height: .3em; border-radius: 50%; background: #D5D8DE; }
  .pills { display: flex; gap: .45em; }
  .pill { display: flex; align-items: center; gap: .45em; padding: .42em .95em; border-radius: 999px; font-weight: 800;
    font-size: .88em; border: 1.5px solid transparent; white-space: nowrap; }
  .pill i { width: .72em; height: .72em; border-radius: 50%; flex: none; }
  .pill.off { background: #fff !important; border-color: var(--border); color: var(--muted); }
  .pill.off i { background: transparent !important; box-shadow: inset 0 0 0 2px #C9CCD3; }
  .period { font-size: 1.55em; white-space: nowrap; min-width: 9.6em; border: 0; background: none; padding: .1em .45em .1em .2em;
    margin-left: -.2em; border-radius: 12px; display: inline-flex; align-items: center; gap: .25em; color: var(--ink); text-align: left; }
  .period:active, .period.open { background: #F2F3F6; }
  .period .chev { color: var(--muted); display: inline-flex; }
  .period .chev svg { width: .75em; height: .75em; transition: transform .15s; }
  .period.open .chev svg { transform: rotate(180deg); }
  .seg { display: flex; background: #F2F3F6; border-radius: 999px; padding: .22em; }
  .seg button { border: 0; background: transparent; font-weight: 800; color: #6B6F7A; padding: .42em 1.15em; border-radius: 999px; }
  .seg button.on { background: #fff; color: var(--ink); box-shadow: 0 1px 3px rgba(20,20,40,.1); }
  .people { display: flex; gap: .4em; }
  .person { display: flex; align-items: center; gap: .45em; height: 2.35em; padding: 0 .95em 0 .2em; border-radius: 999px;
    border: 1.5px solid var(--border); background: #fff; font-weight: 800; color: #3A3D47; transition: opacity .15s; }
  .person .av { width: 1.85em; height: 1.85em; }
  .person.on { background: var(--pbg); border-color: var(--pink); }
  .person.dim { opacity: .45; }
  .person:active { transform: scale(.97); }
  .warn { display: flex; align-items: center; gap: .3em; color: #B5651D; font-size: .8em; font-weight: 800; white-space: nowrap; }
  .warn svg { width: 1.3em; height: 1.3em; }
  .banner { margin: 0 1.4em .5em; padding: .5em 1em; border-radius: 12px; background: #FFF4E5; color: #8A4B08;
    font-weight: 800; font-size: .85em; display: flex; align-items: center; gap: .5em; }
  .banner svg { width: 1.3em; height: 1.3em; }

  .body { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 0 1.4em 1.1em; }
  .pill:active, .ev:active, .card:active { transform: scale(.97); }

  /* month */
  .wdays { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); padding: .3em 0 .35em; font-size: .74em;
    font-weight: 800; color: var(--muted); text-transform: uppercase; letter-spacing: .1em; }
  .wdays div { padding-left: .85em; }
  .mgrid { flex: 1; min-height: 0; display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 18px; overflow: hidden; }
  .week { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr));
    grid-template-rows: ${em(MONTH_METRICS.dayHeader)} repeat(var(--slots), ${em(MONTH_METRICS.item)}) 1fr;
    row-gap: ${em(MONTH_METRICS.gap)}; border-top: 1px solid var(--line); }
  .week:first-child { border-top: 0; }
  .cell { grid-row: 1 / -1; border-left: 1px solid var(--line); cursor: pointer; }
  .cell.c0 { border-left: 0; }
  .cell.out { background: #FAFAFB; }
  .cell.today { background: #F6F6FF; }
  .dn { grid-row: 1; display: flex; align-items: center; justify-content: space-between; padding: .2em .45em 0;
    pointer-events: none; z-index: 1; min-width: 0; }
  .num { font-size: 1em; font-weight: 800; min-width: 1.7em; height: 1.7em; padding: 0 .3em; display: flex;
    align-items: center; justify-content: center; border-radius: 999px; }
  .dn.today .num { background: var(--accent); color: #fff; }
  .dn.out .num { color: #C0C3CA; font-weight: 700; }
  .dn.past .num { color: var(--muted); }
  .wx { display: flex; align-items: center; gap: .15em; font-size: .76em; color: #80848F; font-weight: 800; white-space: nowrap; }
  .wx svg { width: 1.6em; height: 1.6em; }
  .wx .lo { color: #B3B6BE; font-weight: 700; }
  .ev { z-index: 1; margin: 0 .3em; padding: 0 .5em; border-radius: .42em; font-size: .8em; font-weight: 700; cursor: pointer;
    display: flex; align-items: center; gap: .35em; min-width: 0; white-space: nowrap; overflow: hidden; }
  .ev .t { overflow: hidden; text-overflow: ellipsis; }
  .ev .tm { font-weight: 900; flex: none; }
  .ev .mini { margin-left: -.32em; }
  .ev .mini .av { width: 1.3em; height: 1.3em; }
  .ev.cl { border-top-left-radius: 0; border-bottom-left-radius: 0; margin-left: 0; }
  .ev.cr { border-top-right-radius: 0; border-bottom-right-radius: 0; margin-right: 0; }
  .ev.past, .card.past { opacity: .5; }
  .more { z-index: 1; font-size: .76em; font-weight: 900; color: #6B6F7A; padding-left: .95em; cursor: pointer; display: flex; align-items: center; }

  /* week */
  .wk { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .55em; padding-top: .35em; }
  .col { display: flex; flex-direction: column; min-height: 0; background: #FAFAFC; border-radius: 18px; border: 1px solid #EEF0F3; }
  .col.today { background: #F5F5FF; border-color: #DEDFF7; }
  .colh { padding: .7em .75em .55em; position: relative; }
  .colh .wd { font-size: .74em; font-weight: 800; color: var(--muted); text-transform: uppercase; letter-spacing: .1em; }
  .col.today .wd { color: var(--accent); }
  .colh .n { font-size: 2em; line-height: 1.1; }
  .colh .meta { display: flex; justify-content: space-between; align-items: center; margin-top: .2em; min-height: 1.5em; }
  .colh .cnt { font-size: .76em; color: #8E929C; font-weight: 700; }
  .plus { position: absolute; top: .55em; right: .55em; width: 2.1em; height: 2.1em; border-radius: 50%; border: 0; background: #fff;
    color: var(--accent); box-shadow: 0 1px 4px rgba(20,20,40,.12); display: flex; align-items: center; justify-content: center; }
  .plus svg { width: 1.15em; height: 1.15em; }
  .colb { flex: 1; min-height: 0; overflow-y: auto; padding: 0 .45em .6em; display: flex; flex-direction: column; gap: .45em; cursor: pointer; }
  .card { border-radius: .8em; padding: .55em .7em; cursor: pointer; position: relative; flex: none; }
  .card .ct { font-weight: 800; font-size: .9em; line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 2;
    -webkit-box-orient: vertical; overflow: hidden; padding-right: 1.5em; }
  .card .cm { font-size: .78em; font-weight: 700; color: #5A5E69; margin-top: .2em; }
  .card .cl { font-size: .74em; font-weight: 600; color: #7C808B; margin-top: .1em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .card .who { position: absolute; top: .4em; right: .4em; }
  .card .who .av { width: 1.9em; height: 1.9em; }
  .card.has-who .ct { padding-right: 2.1em; }
  .card.who-2 .ct { padding-right: 3.3em; }
  .card.who-3 .ct { padding-right: 4.5em; }
  .row-ev .card .who { top: .7em; right: .8em; }
  .row-ev .card .who .av { width: 2.3em; height: 2.3em; }
  .chiprow { display: flex; flex-wrap: wrap; gap: .4em; align-items: center; }
  .person-chip { padding-left: .25em; }
  .person-chip .av { width: 1.5em; height: 1.5em; }
  .badge { position: absolute; top: .5em; right: .5em; width: 1.45em; height: 1.45em; border-radius: 50%; color: #fff;
    font-size: .66em; font-weight: 900; display: flex; align-items: center; justify-content: center; font-style: normal; }
  .empty { color: #B3B6BE; font-size: .8em; font-weight: 700; text-align: center; padding: 1em 0; }

  /* day */
  .dv { flex: 1; min-height: 0; display: grid; grid-template-columns: 19em 1fr; gap: 1.4em; padding-top: .4em; }
  .dl { background: #FAFAFC; border: 1px solid #EEF0F3; border-radius: 22px; padding: 1.6em; display: flex; flex-direction: column; gap: .5em; }
  .dl .wd { font-size: .85em; font-weight: 800; color: var(--accent); text-transform: uppercase; letter-spacing: .12em; }
  .dl .big { font-size: 5.5em; line-height: 1; }
  .dl .mon { font-size: 1.5em; color: #4A4D57; }
  .dl .wxbig { display: flex; align-items: center; gap: .5em; margin-top: .8em; font-size: 1.15em; font-weight: 700; color: #4A4D57; }
  .dl .wxbig svg { width: 2.6em; height: 2.6em; }
  .dl .wxbig .lo { color: var(--muted); }
  .dl .btn { margin-top: auto; height: 2.8em; font-size: 1.05em; }
  .dr { overflow-y: auto; display: flex; flex-direction: column; gap: .7em; padding-right: .3em; }
  .row-ev { display: grid; grid-template-columns: 6.5em 1fr; gap: 1em; }
  .row-ev .tcol { font-weight: 800; color: #5A5E69; padding-top: .95em; text-align: right; font-size: .95em; }
  .row-ev .card { padding: .9em 1.2em; }
  .row-ev .ct { font-size: 1.15em; -webkit-line-clamp: 3; }
  .row-ev .cm { font-size: .9em; }
  .row-ev .badge { width: 1.6em; height: 1.6em; font-size: .75em; top: .9em; right: .9em; }
  .bigempty { margin: auto; text-align: center; color: var(--muted); font-weight: 700; font-size: 1.1em; line-height: 1.6; }
  .bigempty .serif { font-size: 1.7em; color: #6B6F7A; }

  /* dialogs */
  .ov { position: fixed; inset: 0; background: rgba(32,34,44,.3); display: flex; align-items: center; justify-content: center;
    z-index: 20; animation: fade .15s ease-out; }
  .sheet { background: #fff; border-radius: 24px; width: min(34em, 94vw); max-height: 92vh; overflow: auto; padding: 1.4em 1.6em 1.5em;
    box-shadow: 0 24px 70px rgba(20,20,40,.22); animation: pop .18s ease-out; user-select: text; -webkit-user-select: text; }
  .sheet.wide { width: min(50em, 96vw); }
  .ov.clear { background: rgba(32,34,44,.06); align-items: flex-start; justify-content: flex-start; }
  .pop { position: absolute; background: #fff; border-radius: 20px; padding: 1.1em 1.2em 1em; border: 1px solid #ECEEF2;
    box-shadow: 0 18px 50px rgba(20,20,40,.18); animation: pop .16s ease-out; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes pop { from { transform: translateY(12px) scale(.98); opacity: 0; } }
  .band { height: .5em; border-radius: 999px; margin-bottom: 1em; }
  .info { display: flex; gap: .7em; align-items: flex-start; margin: .7em 0; font-weight: 700; color: #4A4D57; line-height: 1.4; }
  .info svg { width: 1.3em; height: 1.3em; flex: none; color: var(--muted); margin-top: .1em; }
  .info .desc { white-space: pre-wrap; font-weight: 600; max-height: 10em; overflow: auto; }
  .calchip { display: inline-flex; align-items: center; gap: .4em; padding: .3em .8em; border-radius: 999px; font-weight: 800; font-size: .85em; }
  .calchip i { width: .65em; height: .65em; border-radius: 50%; }
  .confirm.busy { color: #8E929C; }
  .dlist { display: flex; flex-direction: column; gap: .5em; margin-top: .4em; }
  .dlist .card { padding: .75em 1em; }
  .dlist .ct { font-size: 1em; }

  /* weather animation: transform/opacity only, slow, no JS (see icons.js) */
  .wxi { overflow: visible; }
  .wx-rays, .wx-core, .wx-moon, .wx-star { transform-box: fill-box; transform-origin: center; }
  .wx-rays { animation: wx-spin 30s linear infinite; }
  .wx-core { animation: wx-pulse 4s ease-in-out infinite alternate; }
  .wx-drift { animation: wx-drift 7s ease-in-out infinite alternate; }
  .wx-drift2 { animation: wx-drift 9s ease-in-out infinite alternate-reverse; }
  .wx-drop { opacity: 0; animation: wx-fall 1.6s cubic-bezier(.45, 0, .8, .6) infinite; animation-delay: calc(var(--d, 0s) * -1); }
  .wx-flake { opacity: 0; animation: wx-snow 3.2s linear infinite; animation-delay: calc(var(--d, 0s) * -1); }
  .wx-bolt { animation: wx-flash 5s ease-in-out infinite; }
  .wx-fogline { animation: wx-fog 6s ease-in-out infinite alternate; animation-delay: calc(var(--d, 0s) * -1); }
  .wx-wind { stroke-dasharray: 26 8; animation: wx-wind 3.5s linear infinite; animation-delay: calc(var(--d, 0s) * -1); }
  .wx-moon { animation: wx-rock 8s ease-in-out infinite alternate; }
  .wx-star { animation: wx-twinkle 3s ease-in-out infinite; animation-delay: calc(var(--d, 0s) * -1); }
  @keyframes wx-spin { to { transform: rotate(360deg); } }
  @keyframes wx-pulse { from { transform: scale(1); } to { transform: scale(1.05); } }
  @keyframes wx-drift { from { transform: translateX(-1.4px); } to { transform: translateX(1.4px); } }
  @keyframes wx-fall { 0% { transform: translateY(-3px); opacity: 0; } 20%, 75% { opacity: 1; } 100% { transform: translateY(8px); opacity: 0; } }
  @keyframes wx-snow { 0% { transform: translate(0, -2px); opacity: 0; } 20%, 80% { opacity: 1; } 100% { transform: translate(1.6px, 8px); opacity: 0; } }
  @keyframes wx-flash { 0%, 84%, 100% { opacity: .9; } 86% { opacity: .25; } 88% { opacity: 1; } 90% { opacity: .35; } 92% { opacity: 1; } }
  @keyframes wx-fog { from { transform: translateX(-2.5px); } to { transform: translateX(2.5px); } }
  @keyframes wx-wind { to { stroke-dashoffset: -34; } }
  @keyframes wx-rock { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
  @keyframes wx-twinkle { 0%, 100% { opacity: .3; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } }
  .night .wxi *, :host([still]) .wxi * { animation: none !important; opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .wxi * { animation: none !important; opacity: 1; } }

  /* chores */
  .psub { font-family: 'GFC Nunito', system-ui, sans-serif; font-size: .5em; font-weight: 700; color: var(--muted); margin-left: .5em; }
  .chores { flex: 1; min-height: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 1.2em; padding-top: .4em; }
  .clist { display: flex; flex-direction: column; min-height: 0; background: #FAFAFC; border: 1px solid #EEF0F3; border-radius: 22px; padding: 1.1em 1.1em 1em; }
  .chead { display: flex; align-items: center; gap: .7em; }
  .chead .av { width: 2.6em; height: 2.6em; font-size: 1.1em; }
  .cname { font-size: 1.9em; }
  .cprog { font-weight: 800; color: var(--ink); font-size: .95em; }
  .cbar { height: .45em; border-radius: 999px; background: #ECEEF2; margin: .8em 0 .6em; overflow: hidden; }
  .cbar i { display: block; height: 100%; background: var(--ink); border-radius: 999px; transition: width .4s ease; }
  .cbody { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: .5em; padding: .2em .1em; }
  .chore { display: flex; align-items: center; gap: .9em; background: #fff; border: 1.5px solid #EEF0F3; border-radius: 16px;
    padding: .7em .7em .7em .8em; cursor: pointer; transition: background .2s, border-color .2s; flex: none; }
  .chore:active { transform: scale(.985); }
  .chore.overdue { border-color: #F3D2CC; }
  .chore.overdue .cm { color: #C0392B; }
  .chore.done { background: var(--soft); border-color: transparent; }
  .chore.done .ct { text-decoration: line-through; text-decoration-thickness: 2px; color: #8E929C; }
  .chore.later { background: transparent; border-style: dashed; }
  .chore.later .ct { color: #6B6F7A; }
  .tick { width: 2.3em; height: 2.3em; border-radius: 50%; border: .18em solid var(--ink); background: #fff; flex: none;
    display: flex; align-items: center; justify-content: center; color: #fff; padding: 0; transition: background .2s; }
  .tick svg { width: 1.3em; height: 1.3em; }
  .chore.done .tick { background: var(--ink); }
  .tick.later { border-style: dotted; opacity: .5; }
  .ctext { flex: 1; min-width: 0; }
  .chore .ct { font-weight: 800; font-size: 1.1em; line-height: 1.25; }
  .chore .cm { font-size: .8em; font-weight: 700; color: #8E929C; margin-top: .15em; }
  .cedit { width: 2.2em; height: 2.2em; border-radius: 50%; border: 0; background: transparent; color: #B3B6BE; flex: none;
    display: flex; align-items: center; justify-content: center; }
  .cedit svg { width: 1.15em; height: 1.15em; }
  .clater { font-size: .74em; font-weight: 900; color: var(--muted); text-transform: uppercase; letter-spacing: .1em; margin: .9em 0 .1em .3em; }
  .cempty { color: var(--muted); font-weight: 700; text-align: center; padding: 1.5em 0; }
  .cmore { color: var(--muted); font-weight: 800; font-size: .8em; padding-left: .6em; }
  .cadd { margin-top: .8em; height: 2.7em; border-style: dashed; color: var(--ink); }
  .chore { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .chint { font-size: .8em; font-weight: 700; color: var(--muted); margin: .7em 0 .55em .15em; }
  .clist { transition: border-color .15s, background .15s, box-shadow .15s; position: relative; }
  .chores.dragging .clist:not(.drop) { opacity: .92; }
  .clist.drop { border: 2px dashed var(--ink); background: var(--soft); box-shadow: 0 0 0 4px rgba(255,255,255,.6) inset; }
  .cdrop { position: absolute; left: 50%; bottom: 4.4em; transform: translateX(-50%); z-index: 2; pointer-events: none; white-space: nowrap;
    background: var(--ink); color: #fff; font-weight: 800; font-size: .9em; padding: .55em 1.1em; border-radius: 999px; box-shadow: 0 6px 18px rgba(0,0,0,.15); }
  .chore.lifted { opacity: .3; border-style: dashed; }
  .chore.ghost { position: fixed; z-index: 60; pointer-events: none; margin: 0; transform: rotate(-1.5deg) scale(1.04);
    box-shadow: 0 14px 34px rgba(30,32,48,.22), 0 3px 8px rgba(30,32,48,.12); transition: none; opacity: .97; }

  /* meals */
  .meals { display: flex; flex-direction: column; gap: .3em; padding: 0 .45em .45em; }
  .meal { display: flex; align-items: center; gap: .4em; width: 100%; text-align: left; font: inherit; font-weight: 800; font-size: .8em;
    color: #8A5A1E; background: #FFF4E3; border: 0; border-radius: .7em; padding: .45em .6em; cursor: pointer; min-width: 0; }
  .meal span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meal svg { width: 1.25em; height: 1.25em; flex: none; }
  .meal.add { background: transparent; color: #B9BCC4; border: 1.5px dashed #E6E8EC; font-weight: 700; margin: 0 .45em .45em; width: calc(100% - .9em); }
  .ddin { display: flex; flex-direction: column; gap: .35em; margin-top: 1em; }
  .ddin .meal { font-size: .95em; padding: .6em .8em; margin: 0; width: 100%; }
  .lbl2 { font-size: .72em; font-weight: 900; color: var(--muted); text-transform: uppercase; letter-spacing: .12em; }

  /* morning briefing */
  .mo { position: fixed; inset: 0; z-index: 40; background: linear-gradient(160deg, #FFF8EC 0%, #FFFFFF 45%, #F3F6FF 100%); display: grid;
    grid-template-columns: 1.05fr 1.25fr 1fr; gap: 1.6em; padding: 2.2em 2.4em 3.6em; cursor: pointer; animation: fade .8s ease-out; color: #2B2D38; }
  .mo-hero { display: flex; flex-direction: column; gap: .2em; min-width: 0; }
  .mo-hi { font-size: 3.3em; line-height: 1.05; color: #2B2D38; }
  .mo-date { font-size: 1.25em; font-weight: 800; color: #6B6F7A; margin-top: .3em; }
  .mo-time { font-size: 3.6em; font-weight: 300; color: #3A3D49; margin-top: .25em; font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
  .mo-wx { display: flex; align-items: center; gap: .7em; margin-top: .6em; }
  .mo-wx svg { width: 4.4em; height: 4.4em; }
  .mo-wx b { display: block; font-size: 2.2em; font-weight: 800; color: #2B2D38; line-height: 1; }
  .mo-wx span { font-weight: 700; color: #7A7E89; }
  .mo-card { margin-top: auto; background: #fff; border: 1px solid #F0E3CC; border-radius: 18px; padding: 1em 1.2em; box-shadow: 0 4px 16px rgba(180,140,60,.08); }
  .mo-dinner { font-size: 1.45em; font-weight: 800; color: #8A5A1E; margin-top: .15em; }
  .mo-dinner .muted { color: #B9BCC4; font-weight: 700; font-size: .8em; }
  .mo-col { background: rgba(255,255,255,.85); border: 1px solid #EEF0F3; border-radius: 22px; padding: 1.3em 1.4em; min-width: 0; overflow: hidden;
    display: flex; flex-direction: column; gap: .2em; }
  .mo-lbl { font-size: .74em; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); margin-bottom: .45em; }
  .mo-tags { display: flex; flex-wrap: wrap; gap: .4em; margin-bottom: .6em; }
  .mo-tag { font-weight: 800; font-size: .9em; padding: .35em .8em; border-radius: 999px; }
  .mo-ev { display: flex; align-items: center; gap: .7em; padding: .62em 0; border-top: 1px solid #F1F2F5; font-size: 1.1em; font-weight: 800; min-width: 0; }
  .mo-ev.past { opacity: .45; }
  .mo-ev .tm { width: 5.4em; flex: none; color: var(--accent); font-weight: 800; font-size: .92em; }
  .mo-ev .t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mo-ev small { display: block; font-size: .72em; color: #8E929C; font-weight: 700; overflow: hidden; text-overflow: ellipsis; }
  .mo-ev .dot { width: .65em; height: .65em; border-radius: 50%; flex: none; }
  .mo-ev .avs .av { width: 1.7em; height: 1.7em; }
  .mo-empty { color: var(--muted); font-weight: 700; font-size: 1.1em; padding: 1em 0; }
  .mo-more { color: var(--muted); font-weight: 800; font-size: .82em; padding-top: .3em; }
  .mo-ch { padding: .7em 0 .5em; border-top: 1px solid #F1F2F5; }
  .mo-lbl + .mo-ch { border-top: 0; padding-top: 0; }
  .mo-chh { display: flex; align-items: center; gap: .55em; font-size: 1.05em; margin-bottom: .3em; }
  .mo-chh .av { width: 1.9em; height: 1.9em; }
  .mo-chh .cnt { margin-left: auto; font-size: .78em; font-weight: 800; color: var(--ink); }
  .mo-chi { display: flex; align-items: center; gap: .55em; font-weight: 700; color: #3F424D; padding: .22em 0 .22em .3em; }
  .mo-chi i { width: .95em; height: .95em; border-radius: 50%; border: .14em solid var(--ink); flex: none; }
  .mo-chi.overdue { color: #C0392B; }
  .mo-pool { display: flex; align-items: center; gap: .55em; margin-top: auto; padding-top: .7em; border-top: 1px solid #F1F2F5; color: var(--ink); font-weight: 700; }
  .mo-pool .av { width: 1.9em; height: 1.9em; }
  .mo-tap { position: absolute; left: 0; right: 0; bottom: 1.3em; text-align: center; color: #A3A7B1; font-weight: 700; font-size: .9em;
    display: flex; align-items: center; justify-content: center; gap: .3em; }
  .mo-tap svg { width: 1em; height: 1em; }
  .mo .wxi * { animation-play-state: running; }

  /* night */
  .night { position: fixed; inset: 0; z-index: 40; background: #06070A; color: #8D93A1; display: flex; flex-direction: column;
    align-items: center; justify-content: center; cursor: pointer; animation: fade 1.2s ease-out; }
  .n-time { font-size: 8.5em; font-weight: 200; color: #BFC3CD; line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
  .n-time small { font-size: .26em; font-weight: 400; margin-left: .2em; color: #727988; letter-spacing: 0; }
  .n-date { font-size: 1.6em; margin-top: .35em; color: #9AA0AE; }
  .n-wx { display: flex; align-items: center; gap: .3em; margin-top: .5em; font-size: 1.15em; font-weight: 700; }
  .n-wx svg { width: 1.7em; height: 1.7em; opacity: .65; }
  .n-tom { margin-top: 2.4em; width: min(30em, 80vw); }
  .n-lbl { font-size: .74em; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: #565C6B; margin-bottom: .3em; }
  .n-ev { display: flex; align-items: center; gap: .7em; padding: .5em 0; border-top: 1px solid #15171D; font-size: 1.05em; font-weight: 700; min-width: 0; }
  .n-ev .tm { width: 5.6em; flex: none; color: #6E7584; }
  .n-ev .t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .n-ev .dot { width: .55em; height: .55em; border-radius: 50%; opacity: .6; flex: none; margin: 0 .5em; }
  .n-ev .av { width: 1.55em; height: 1.55em; opacity: .8; }
  .n-ev.empty { color: #565C6B; }
  .n-more { font-size: .85em; color: #565C6B; padding-top: .4em; }
  .n-hint { position: absolute; bottom: 1.6em; font-size: .8em; color: #3A3E49; letter-spacing: .06em; }

  /* Feedback: a small blue bubble in the bottom-right corner, over the content. */
  .has-fab .body { padding-bottom: 4.4em; } /* room for the bubble, so nothing hides behind it */
  .fab-fb { position: fixed; right: 1.1em; bottom: .9em; z-index: 10; width: 3em; height: 3em; border-radius: 50%; border: 0; padding: 0;
    display: flex; align-items: center; justify-content: center; background: #2F72C0; color: #fff; cursor: pointer;
    box-shadow: 0 .3em .9em rgba(47, 114, 192, .38), 0 .1em .25em rgba(0, 0, 0, .12); -webkit-tap-highlight-color: transparent; }
  .fab-fb svg { width: 1.45em; height: 1.45em; }
  .fab-fb:active { transform: scale(.94); }
  .toast { position: fixed; left: 50%; bottom: 1.6em; transform: translate(-50%, 180%); opacity: 0; background: #2B2D35; color: #fff;
    padding: .85em 1.4em; border-radius: 999px; font-weight: 800; transition: transform .25s ease, opacity .25s; z-index: 30;
    white-space: nowrap; pointer-events: none; }
  .toast.show { transform: translate(-50%, 0); opacity: 1; }
`;

export const formStyles = css`
  :host { display: block; }
  .f-title { width: 100%; font: inherit; font-size: 1.4em; font-weight: 800; border: 0; border-bottom: 2px solid var(--border);
    padding: .35em .1em; outline: none; color: var(--ink); background: transparent; border-radius: 0; }
  .f-title:focus { border-bottom-color: var(--accent); }
  .f-title::placeholder { color: #C0C3CA; font-weight: 700; }
  .fgrid { display: grid; grid-template-columns: 1fr 1fr; column-gap: 2.2em; }
  .in { font: inherit; font-weight: 800; border: 1.5px solid var(--border); border-radius: .75em; padding: .5em .7em; background: #fff;
    color: var(--ink); min-height: 2.6em; outline: none; }
  .in:focus { border-color: var(--accent); }
  .in.wide { width: 100%; }
  textarea.in { resize: none; font-weight: 600; }
  .times { display: flex; align-items: center; gap: .6em; flex-wrap: wrap; margin-top: .7em; }
  .times span { font-weight: 800; color: #8E929C; }
  .sw { display: inline-flex; align-items: center; gap: .6em; font-weight: 800; color: #3A3D47; cursor: pointer; border: 0; background: none; padding: 0; }
  .sw .tr { width: 2.9em; height: 1.65em; border-radius: 999px; background: #DDE0E6; position: relative; transition: background .15s; }
  .sw .tr::after { content: ''; position: absolute; top: .2em; left: .2em; width: 1.25em; height: 1.25em; border-radius: 50%;
    background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.2); transition: left .15s; }
  .sw.on .tr { background: var(--accent); }
  .sw.on .tr::after { left: 1.45em; }
  .mt { margin-top: .6em; }
  .ings { display: flex; flex-wrap: wrap; gap: .4em; align-items: center; }
  .ing { display: inline-flex; align-items: center; gap: .35em; background: #F4F5F7; border-radius: 999px; padding: .4em .45em .4em .85em; font-weight: 800; font-size: .92em; }
  .ing.on { background: #E3F4EA; color: #1F7A47; }
  .ing .cart svg { width: 1em; height: 1em; display: block; }
  .ing button { border: 0; background: transparent; color: #9AA0AA; width: 1.6em; height: 1.6em; border-radius: 50%; display: flex; align-items: center; justify-content: center; padding: 0; }
  .ing button svg { width: .95em; height: .95em; }
  .ing-add { display: inline-flex; gap: .35em; align-items: center; }
  .ing-add .in { width: 13em; }
  .ing-add .chip { width: 2.4em; height: 2.4em; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
  .ing-add .chip svg { width: 1.1em; height: 1.1em; }
  .shop { margin-top: .7em; }
  .stores { margin-bottom: .55em; }
  .stores .chip { font-size: .85em; padding: .45em .9em; }
  .shopbtn { color: #1F7A47; border-color: #BFE3CD; background: #F2FAF5; }
  .shopok { display: inline-flex; align-items: center; gap: .4em; color: #1F7A47; font-weight: 800; font-size: .9em; }
  .shopok svg { width: 1.1em; height: 1.1em; }
  .qhint { font-size: .8em; font-weight: 700; color: var(--muted); margin: .5em 0 -.2em .1em; }
  .qhint b { color: #6B6F7A; }
  .qprev { display: flex; align-items: flex-start; gap: .5em; margin: .55em 0 -.2em; padding: .55em .8em; border-radius: .8em;
    background: #F1F0FB; color: #3F3D5C; font-size: .86em; font-weight: 700; line-height: 1.35; }
  .qprev svg { width: 1.15em; height: 1.15em; flex: none; color: var(--accent); margin-top: .05em; }
  .qprev i { display: inline-block; width: .65em; height: .65em; border-radius: 50%; margin: 0 .3em 0 .1em; }
  .stepper { display: inline-flex; align-items: center; gap: .35em; }
  .stepper .chip { width: 2.4em; height: 2.4em; padding: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 1.05em; }
  .stepper .chip:disabled { opacity: .4; }
  .in.num { width: 4.2em; text-align: center; -moz-appearance: textfield; }
  .in.num::-webkit-inner-spin-button, .in.num::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
  .stepper .unit { font-weight: 800; color: var(--muted); margin-left: .15em; }
  .hint { font-size: .8em; font-weight: 700; color: var(--muted); margin-top: .45em; }
  .chip.day { min-width: 3.4em; justify-content: center; }
  .chip.who { padding-left: .3em; }
  .chip.who .av { width: 1.75em; height: 1.75em; }
  .note { flex: 1; font-size: .78em; line-height: 1.35; padding-right: 1em; }
`;
