// Hand-drawn SVG icons. The markup below is constant (never built from data),
// which is why unsafeSVG is acceptable here.
import { html } from 'lit';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';

const svg = (inner, cls = '') => html`<svg class=${cls} viewBox="0 0 24 24" aria-hidden="true">${unsafeSVG(inner)}</svg>`;

// ---- weather: soft 3D (gradients + a faded oval shadow, no filters) with CSS
// animations on transform/opacity only (see `.wx-*` in styles.js). 48×48 art.
const DEFS = `<defs>
  <radialGradient id="gw-sun" cx="38%" cy="34%" r="72%"><stop offset="0" stop-color="#FFF4B8"/><stop offset=".5" stop-color="#FFCB3D"/><stop offset="1" stop-color="#F29B18"/></radialGradient>
  <radialGradient id="gw-glow"><stop offset=".45" stop-color="#FFD54F" stop-opacity=".35"/><stop offset="1" stop-color="#FFD54F" stop-opacity="0"/></radialGradient>
  <linearGradient id="gw-cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D3DBE8"/></linearGradient>
  <linearGradient id="gw-cloud-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEF1F6"/><stop offset="1" stop-color="#A9B5C8"/></linearGradient>
  <radialGradient id="gw-shadow"><stop offset="0" stop-color="#1B2440" stop-opacity=".24"/><stop offset="1" stop-color="#1B2440" stop-opacity="0"/></radialGradient>
  <linearGradient id="gw-drop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A6D0FB"/><stop offset="1" stop-color="#3A7FD5"/></linearGradient>
  <radialGradient id="gw-moon" cx="36%" cy="32%" r="75%"><stop offset="0" stop-color="#FDFCFF"/><stop offset="1" stop-color="#B9AEEB"/></radialGradient>
  <linearGradient id="gw-bolt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE680"/><stop offset="1" stop-color="#F59A0B"/></linearGradient>
</defs>`;

const shadow = (cx = 24, rx = 12, cy = 44.5) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="2.3" fill="url(#gw-shadow)"/>`;

const sun = () => `
  <circle cx="24" cy="24" r="17" fill="url(#gw-glow)"/>
  <g class="wx-rays" stroke="#F7B12A" stroke-width="2.6" stroke-linecap="round">
    <path d="M24 5.5v4M24 38.5v4M5.5 24h4M38.5 24h4M10.9 10.9l2.8 2.8M34.3 34.3l2.8 2.8M10.9 37.1l2.8-2.8M34.3 13.7l2.8-2.8"/></g>
  <g class="wx-core"><circle cx="24" cy="24" r="9.6" fill="url(#gw-sun)"/>
  <ellipse cx="20.6" cy="20.2" rx="3.2" ry="2" fill="#fff" opacity=".55" transform="rotate(-35 20.6 20.2)"/></g>`;

const CLOUD_D = 'M14.4 38h20.8a7.8 7.8 0 0 0 1.2-15.5 10.8 10.8 0 0 0-21.1 2.4A6.6 6.6 0 0 0 14.4 38z';
const cloud = (fill = 'gw-cloud') => `<path d="${CLOUD_D}" fill="url(#${fill})" stroke="#B3BED0" stroke-width="1.1" stroke-linejoin="round"/>
  <path d="M19.6 24.6a7.6 7.6 0 0 1 12.6-4.4" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".9"/>`;

const DROP = 'M0-3.4C1.5-1.3 2.3.1 2.3 1.1a2.3 2.3 0 0 1-4.6 0C-2.3.1-1.5-1.3 0-3.4z';
const drops = (xs, y = 38) => xs.map((x, k) => `<g transform="translate(${x} ${y + (k % 2) * 2})"><path class="wx-drop" style="--d:${(k * 0.53) % 1.6}s" d="${DROP}" fill="url(#gw-drop)"/></g>`).join('');
const flakes = (xs, y = 38) => xs.map((x, k) => `<g transform="translate(${x} ${y + (k % 2) * 2.5})"><circle class="wx-flake" style="--d:${(k * 0.9) % 3.2}s" r="1.8" fill="#fff" stroke="#9EC3E8" stroke-width=".8"/></g>`).join('');
const raised = (inner) => `<g transform="translate(0 -6)">${inner}</g>`;

const STAR = 'M0-2.6L.7-.7 2.6 0 .7.7 0 2.6-.7.7-2.6 0-.7-.7z';
const stars = [[9, 12, 0], [38, 9, 1.1], [41, 30, 2]].map(([x, y, d]) => `<g transform="translate(${x} ${y})"><path class="wx-star" style="--d:${d}s" d="${STAR}" fill="#E8E4FF"/></g>`).join('');

const WEATHER = {
  sunny: () => `${shadow(24, 10)}${sun()}`,
  'clear-night': () => `${shadow(24, 10)}${stars}<g class="wx-moon"><path d="M29 7.5a16.5 16.5 0 1 0 11.6 27.6A14 14 0 0 1 29 7.5z" fill="url(#gw-moon)"/>
    <circle cx="19" cy="27" r="2" fill="#A79BE0" opacity=".35"/><circle cx="25" cy="34" r="1.4" fill="#A79BE0" opacity=".3"/></g>`,
  partlycloudy: () => `${shadow(26, 12)}<g transform="translate(-6 -7) scale(.82)">${sun()}</g><g transform="translate(3 2)"><g class="wx-drift">${cloud()}</g></g>`,
  cloudy: () => `${shadow(25, 13)}<g transform="translate(-6 -6) scale(.82)" opacity=".75"><g class="wx-drift2">${cloud()}</g></g><g transform="translate(2 1)"><g class="wx-drift">${cloud()}</g></g>`,
  rainy: () => `${raised(cloud('gw-cloud-d'))}${drops([17, 24, 31])}`,
  pouring: () => `${raised(cloud('gw-cloud-d'))}${drops([14, 19.5, 25, 30.5, 36])}`,
  snowy: () => `${raised(cloud('gw-cloud-d'))}${flakes([17, 24, 31])}`,
  'snowy-rainy': () => `${raised(cloud('gw-cloud-d'))}${drops([17, 31])}${flakes([24])}`,
  hail: () => `${raised(cloud('gw-cloud-d'))}${flakes([16, 22, 28, 34])}`,
  lightning: () => `${raised(cloud('gw-cloud-d'))}<path class="wx-bolt" d="M25.5 30l-5.5 8.5h5l-2.5 7.5 8-10h-5.2l3.2-6z" fill="url(#gw-bolt)" stroke="#E08B00" stroke-width=".6" stroke-linejoin="round"/>`,
  'lightning-rainy': () => `${raised(cloud('gw-cloud-d'))}${drops([16, 33])}<path class="wx-bolt" d="M25.5 30l-5.5 8.5h5l-2.5 7.5 8-10h-5.2l3.2-6z" fill="url(#gw-bolt)" stroke="#E08B00" stroke-width=".6" stroke-linejoin="round"/>`,
  fog: () => `${raised(cloud())}${[[36, 0], [41, 1.5]].map(([y, d], k) => `<path class="wx-fogline" style="--d:${d}s" d="M${10 + k * 3} ${y}h${28 - k * 6}" stroke="#B9C2D0" stroke-width="2.4" stroke-linecap="round"/>`).join('')}`,
  windy: () => `<g fill="none" stroke="#9AA6B8" stroke-width="2.4" stroke-linecap="round">
    <path class="wx-wind" d="M6 18h22a5 5 0 1 0-5-5"/><path class="wx-wind" style="--d:.6s" d="M6 26h30a5 5 0 1 1-5 5"/><path class="wx-wind" style="--d:1.2s" d="M6 34h14"/></g>`,
};
const ALIASES = { 'windy-variant': 'windy', exceptional: 'cloudy' };

/** Weather icon for an HA condition string; unknown conditions get a cloud. */
export const weatherIcon = (condition) => {
  const art = WEATHER[ALIASES[condition] || condition] || WEATHER.cloudy;
  return html`<svg class="wxi" viewBox="0 0 48 48" aria-hidden="true">${unsafeSVG(DEFS + art())}</svg>`;
};

const stroke = (d, w = 2.2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const ICON = {
  left: svg(stroke('M14.5 6l-6 6 6 6')),
  right: svg(stroke('M9.5 6l6 6-6 6')),
  back: svg(stroke('M15 5l-7 7 7 7')),
  down: svg(stroke('M6.5 9.5l5.5 5.5 5.5-5.5')),
  check: svg(stroke('M5.5 12.5l4.2 4.2 8.8-9.4', 2.6)),
  edit: svg(stroke('M4.5 19.5l1-4.2L15.8 5a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.7 18.5l-4.2 1zM13.8 7l3.2 3.2', 1.8)),
  plus: svg(stroke('M12 5v14M5 12h14', 2.4)),
  meal: svg(`<circle cx="13" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.7"/>${stroke('M4.5 4v5.2a1.6 1.6 0 0 0 3 0V4M6 9.5V20M21 4c-1.6 1-2.4 3-2.4 5.6h2.4V20', 1.7)}`),
  close: svg(stroke('M6 6l12 12M18 6L6 18')),
  clock: svg(`<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/>${stroke('M12 7.5V12l3 2', 1.8)}`),
  pin: svg(`${stroke('M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z', 1.8)}<circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/>`),
  feedback: svg(stroke('M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5zM8 10h8M8 13.2h5', 1.8)),
  note: svg(stroke('M5 6h14M5 11h14M5 16h9', 1.8)),
  repeat: svg(stroke('M5 10a6 6 0 0 1 10.5-4M19 14a6 6 0 0 1-10.5 4M15 3v3.5h-3.5M9 21v-3.5h3.5', 1.8)),
  warn: svg(`${stroke('M12 3.5l9.5 16.5h-19z', 1.8)}${stroke('M12 10v4.5M12 17.4v.1', 2)}`),
};
