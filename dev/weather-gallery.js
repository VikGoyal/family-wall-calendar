// Every weather icon at three sizes, rendered with the card's real styles.
// Built by `npm run build` into dist/weather-gallery.js (not deployed).
import { html, LitElement } from 'lit';
import { weatherIcon } from '../src/icons.js';
import { cardStyles, shared } from '../src/styles.js';

const CONDITIONS = ['sunny', 'clear-night', 'partlycloudy', 'cloudy', 'rainy', 'pouring', 'snowy',
  'snowy-rainy', 'hail', 'lightning', 'lightning-rainy', 'fog', 'windy'];

class WeatherGallery extends LitElement {
  static styles = [shared, cardStyles];
  render() {
    return html`<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:22px 8px;padding:20px">
      ${CONDITIONS.map((c) => html`<div style="display:flex;flex-direction:column;align-items:center;gap:8px;font:700 11px sans-serif;color:#667">
        <span style="width:96px;height:96px">${weatherIcon(c)}</span>
        <span style="width:40px;height:40px">${weatherIcon(c)}</span>
        <span style="width:22px;height:22px">${weatherIcon(c)}</span>${c}</div>`)}</div>`;
  }
}
customElements.define('weather-gallery', WeatherGallery);
