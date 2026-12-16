// Snow behind every page from 1 December to 6 January (snowfall.js, as in the blog post
// adjustable-snowfall). It stays off for reduced motion and while "pause animations" is on, and
// changes colour with the theme. Out of season nothing more loads.
import { motionOk } from './dom';
import { snowSeason } from './demos/season.js';

// White in both themes; on the light one a stronger shadow gives the flakes an edge.
const COLOURS = {
  dark: { color: '255, 255, 255', shadow: 'rgba(0, 8, 24, 0.22)' },
  light: { color: '255, 255, 255', shadow: 'rgba(30, 55, 100, 0.35)' },
};

async function start() {
  const { snowfall } = await import('./demos/snowfall.js');
  const h = document.documentElement;
  let snow: ReturnType<typeof snowfall> | null = null;

  const make = () => {
    snow?.destroy();
    snow = snowfall({
      ...COLOURS[h.dataset.theme === 'light' ? 'light' : 'dark'],
      density: 0.5,
      snowflakes: 0.5,
      maxSnowflakes: 4,
      speed: 0.6,
      settleSpeed: 0.6,
      maxDepth: 0.04, // a shallow mound, so the bottom of the page stays readable
      startDepth: 0.015,
      zIndex: -1,
      // The mound sits over the page, so the frosted panels don't blur it; the falling snow stays behind.
      pileZIndex: 25, // under the chat bar (30) and toasts
      autoplay: true,
    });
    h.dataset.snow = '';
  };
  const sync = () => {
    if (motionOk()) {
      if (snow) snow.start();
      else make();
    } else snow?.stop();
  };

  sync();
  addEventListener('craga:motion', sync);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync);
  // The colour is drawn in when it starts, so a new theme starts it again.
  new MutationObserver(() => {
    if (snow) {
      make();
      sync();
    }
  }).observe(h, { attributes: true, attributeFilter: ['data-theme'] });
}

if (snowSeason()) void start();
