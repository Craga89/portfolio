// In season (html[data-festive], set by inline.mjs before the first paint), the sidebar's line
// under the clock: the days until Christmas, then the day itself, then the new year.
import { festiveLine } from './demos/season.js';

if ('festive' in document.documentElement.dataset) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-festive-line]')) el.textContent = festiveLine();
}
