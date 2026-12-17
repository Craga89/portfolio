// Festive mode: html[data-festive], set by inline.mjs before the first paint, from 1 December to
// 6 January. The palette turns it on or off at any time of year; the choice is saved only while it
// differs from the season, so next season starts as usual. The snow (snow.ts) follows
// craga:festive; the rest is CSS (.when-festive and .not-festive in base.css).
import { store } from './dom';
import { note } from './toast';
import { festiveLine, snowSeason } from './demos/season.js';

export const festiveOn = () => 'festive' in document.documentElement.dataset;

export function toggleFestive() {
  const on = !festiveOn();
  if (on) document.documentElement.dataset.festive = '';
  else delete document.documentElement.dataset.festive;
  if (on === snowSeason()) store.remove('festive');
  else store.set('festive', on ? 'on' : 'off');
  note(on ? 'Festive mode on' : 'Festive mode off');
  dispatchEvent(new CustomEvent('craga:festive', { detail: { on } }));
}

// The sidebar's line under the clock: the days until Christmas, then the day itself, then the new
// year. Out of season, as an invitation to come back.
const line = () => (snowSeason() ? festiveLine() : "Season's greetings");
for (const el of document.querySelectorAll<HTMLElement>('[data-festive-line]')) el.textContent = line();
