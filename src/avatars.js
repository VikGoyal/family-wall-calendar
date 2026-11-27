// Avatars: four generic flat drawings (man, woman, boy, girl) plus the "up for
// grabs" tray, or any image URL (a photo or your own SVG). The drawings are
// constant markup, never built from data, which is why unsafeSVG is acceptable.
import { html } from 'lit';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';

const SKIN = '#D9A27E';
const SKIN_SHADE = '#BE8662';
const HAIR = '#3A2A22';
const HAIR_HI = 'rgba(255,255,255,.16)';
const EYE = '#2E2320';
const MOUTH = '#6B3424';
const BLUSH = 'rgba(232,118,104,.32)';

const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${EYE}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.33}" fill="#fff"/>`;
const ears = (y, dx, r) => `<circle cx="${32 - dx}" cy="${y}" r="${r}" fill="${SKIN}"/><circle cx="${32 + dx}" cy="${y}" r="${r}" fill="${SKIN}"/>`;
const nose = (y) => `<path d="M31 ${y}c.5 1 1.6 1 2.1 0" fill="none" stroke="${SKIN_SHADE}" stroke-width="1.2" stroke-linecap="round"/>`;
const smile = (y, w) => `<path d="M${32 - w} ${y}c${w * 0.6} ${w * 0.7} ${w * 1.4} ${w * 0.7} ${w * 2} 0" fill="none" stroke="${MOUTH}" stroke-width="1.5" stroke-linecap="round"/>`;
const cheeks = (y, dx, r) => `<circle cx="${32 - dx}" cy="${y}" r="${r}" fill="${BLUSH}"/><circle cx="${32 + dx}" cy="${y}" r="${r}" fill="${BLUSH}"/>`;

/** Grown man: short hair with a side part, collared shirt. */
const man = (shirt) => `
  <path d="M5 64c2-13 13-19 27-19s25 6 27 19z" fill="${shirt}"/>
  <path d="M26 45.5l6 6.5 6-6.5" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="27" y="38" width="10" height="9" rx="3" fill="${SKIN_SHADE}"/>
  ${ears(30, 13.6, 3.2)}
  <ellipse cx="32" cy="28.5" rx="12.6" ry="14.4" fill="${SKIN}"/>
  <path d="M19.4 27.5c-1.6-11 4.6-17 12.8-17 8.6 0 14 5.6 12.4 17-.8-3.6-2.2-6.4-4.4-8-5 1.6-11.6 1.4-16.4-1.6-2.4 2.2-3.8 5.6-4.4 9.6z" fill="${HAIR}"/>
  <path d="M23.2 24.6c1.6-.9 3.4-1 5-.3M35.8 24.3c1.6-.7 3.4-.6 5 .3" fill="none" stroke="${HAIR}" stroke-width="1.7" stroke-linecap="round"/>
  ${eye(26.6, 29.4, 1.9)}${eye(37.4, 29.4, 1.9)}
  ${nose(32.6)}${smile(36.6, 3.6)}`;

/** Grown woman: shoulder-length hair swept to one side. */
const woman = (top) => `
  <path d="M17.6 30c-1.4 8 .2 15.6 2.6 19.4h23.6c2.4-3.8 4-11.4 2.6-19.4z" fill="${HAIR}"/>
  <path d="M7 64c2-12.5 12.5-18 25-18s23 5.5 25 18z" fill="${top}"/>
  <path d="M25.5 46.5c2 3 4.2 4.2 6.5 4.2s4.5-1.2 6.5-4.2" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="27.5" y="38.5" width="9" height="9" rx="3" fill="${SKIN_SHADE}"/>
  ${ears(31, 12.8, 2.9)}
  <ellipse cx="32" cy="29.5" rx="12.2" ry="13.8" fill="${SKIN}"/>
  <path d="M19.2 31.5c-2.4-12.6 3.8-20.6 13-20.6 9.4 0 15 7.4 12.8 20.6-1.4-5.2-3.8-8.6-7.2-10.4-4.6 4.2-11 6-16.6 5.6-.8 1.4-1.4 3-2 4.8z" fill="${HAIR}"/>
  <path d="M23.8 26.4c1.4-.8 3-.9 4.4-.3M35.8 26.1c1.4-.6 3-.5 4.4.3" fill="none" stroke="${HAIR}" stroke-width="1.2" stroke-linecap="round"/>
  ${eye(26.8, 30.6, 2)}${eye(37.2, 30.6, 2)}
  ${cheeks(35, 8.6, 2.2)}
  ${nose(33.4)}${smile(37.2, 3.2)}`;

/** Boy: round face, curly hair, T-shirt. */
const boy = (shirt) => `
  <path d="M9 64c2-11.5 11.5-17 23-17s21 5.5 23 17z" fill="${shirt}"/>
  <path d="M26.5 48c1.8 2 3.6 2.8 5.5 2.8s3.7-.8 5.5-2.8" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="27.5" y="40" width="9" height="8" rx="3" fill="${SKIN_SHADE}"/>
  ${ears(32, 14.2, 3.2)}
  <ellipse cx="32" cy="31" rx="13.6" ry="13.6" fill="${SKIN}"/>
  <g fill="${HAIR}">
    <circle cx="20.4" cy="25.4" r="4.4"/><circle cx="23.4" cy="19.6" r="5"/><circle cx="29.4" cy="16.4" r="5.2"/>
    <circle cx="35.8" cy="16.6" r="5.2"/><circle cx="41.2" cy="20" r="5"/><circle cx="43.8" cy="25.6" r="4.2"/>
    <path d="M18 27c3.2-1.2 6.6-4 8.4-6.8 3.8 1.8 8.8 2.2 13.2.4 1.6 2.6 3.6 4.6 6.4 6.4l.4-6.6-14.4-8-14 6.4z"/>
  </g>
  <path d="M27.2 14.6c1.6-1 3.4-1.2 5-.6" fill="none" stroke="${HAIR_HI}" stroke-width="1.2" stroke-linecap="round"/>
  ${eye(26.6, 31.6, 2.2)}${eye(37.4, 31.6, 2.2)}
  ${cheeks(36.6, 9.6, 2.6)}
  ${nose(34.6)}
  <path d="M28 38.2c2.6 3 5.4 3 8 0" fill="#fff" stroke="${MOUTH}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Girl: round face, two pigtails with bobbles, a fringe. */
const girl = (dress) => `
  <path d="M10.4 25.6c-3.6 3.6-3.4 10.6 1.4 13.6 1.8-4 3.4-8 4.4-12.4zM53.6 25.6c3.6 3.6 3.4 10.6-1.4 13.6-1.8-4-3.4-8-4.4-12.4z" fill="${HAIR}"/>
  <circle cx="14.6" cy="25" r="2.2" fill="${dress}"/><circle cx="49.4" cy="25" r="2.2" fill="${dress}"/>
  <path d="M9.6 64c2-11 11.4-16.6 22.4-16.6S52.4 53 54.4 64z" fill="${dress}"/>
  <circle cx="28" cy="53" r="1.3" fill="rgba(255,255,255,.7)"/><circle cx="36" cy="53" r="1.3" fill="rgba(255,255,255,.7)"/>
  <rect x="27.6" y="40.5" width="8.8" height="8" rx="3" fill="${SKIN_SHADE}"/>
  ${ears(32.5, 13.8, 3)}
  <ellipse cx="32" cy="31.5" rx="13.4" ry="13.4" fill="${SKIN}"/>
  <path d="M18.4 31c-1.4-10.4 4.6-16.6 13.6-16.6s15 6.2 13.6 16.6c-.6-2.8-1.6-5-3-6.8-2.6 1.2-5.6 1.2-7.6-.4-2.4 1.6-6 1.8-8.6.2-1.6-.8-3.2-.6-4.6.6-1.4 1.8-2.6 4-3.4 6.4z" fill="${HAIR}"/>
  <path d="M25.6 17.6c3.6-1.6 8.4-1.4 11.6.6" fill="none" stroke="${HAIR_HI}" stroke-width="1.2" stroke-linecap="round"/>
  ${eye(26.6, 32.6, 2.2)}${eye(37.4, 32.6, 2.2)}
  ${cheeks(37.4, 9.4, 2.7)}
  ${nose(35.6)}${smile(39.2, 2.8)}`;

/** "Up for grabs": an open tray of chores waiting for someone. */
const grabs = (ink) => `
  <path d="M17 33l5.2-12.6a3 3 0 0 1 2.8-1.9h14a3 3 0 0 1 2.8 1.9L47 33v8.5a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" fill="#fff" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M17 33h8.4l2.4 4.4h8.4l2.4-4.4H47" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M26 26.5h12M27.5 22.5h9" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`;

const ART = { man, woman, boy, girl, grabs };

/** Names of the built-in avatar drawings (for config validation). */
export const AVATAR_NAMES = Object.keys(ART);

/** True for an avatar given as an image: "/local/me.png", "https://...", "data:image/...". */
export const isAvatarUrl = (a) => typeof a === 'string' && /^(\/|https?:\/\/|data:image\/)/.test(a);

/**
 * Round avatar for a person: their image or drawing on their pastel color, or
 * their initial if they have neither.
 * @param {{name: string, avatar?: string, bg: string, ink: string}} p
 */
export function avatar(p, cls = '') {
  if (isAvatarUrl(p.avatar)) {
    return html`<span class="av ${cls}" style="background:${p.bg};--ring:${p.ink}" title=${p.name}><img src=${p.avatar} alt="" draggable="false"></span>`;
  }
  const art = ART[p.avatar];
  if (!art) {
    return html`<span class="av ${cls}" style="background:${p.ink}" title=${p.name}><span class="av-i">${p.name[0]}</span></span>`;
  }
  return html`<span class="av ${cls}" style="background:${p.bg};--ring:${p.ink}" title=${p.name}><svg viewBox="6 4 52 52" aria-hidden="true">${unsafeSVG(art(p.ink))}</svg></span>`;
}

/** Raw SVG markup, for the preview page. */
export const avatarSvg = (name, color) => ART[name](color);
