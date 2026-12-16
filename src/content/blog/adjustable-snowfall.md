---
title: 'An adjustable snowfall, in one function'
date: 2026-12-16
tags: [javascript, canvas]
demo: snow
summary: 'Snow for a web page in one function and a canvas: dots at three depths, six-armed snowflakes, wind, and a mound that builds up along the bottom. Try the settings, then copy the snippet.'
---

For December I wanted some snow on a page: not a GIF, and nothing to install. This is one function and a canvas. Try the settings above, then copy the snippet with them.

## How it works

- **Three depths.** Most dots are small and slow. A few are big and fast, with a soft glow, so the snow looks deep rather than flat.
- **Snowflakes.** Every so often a six-armed snowflake falls, turning slowly. Each shape is drawn once, shadow and all, then copied every frame, which keeps it cheap to draw.
- **The mound.** The bottom is split into 4px columns. It starts with a thin layer and a few drifts. Where snow lands, that column gets deeper, tapering off to either side. Steep spots slide into their neighbours, each column has its own limit so a full mound still rolls, and what you see eases towards the real depth, so nothing jumps.
- **Time, not frames.** Everything moves by the time since the last frame, so the snow falls at the same speed on 60 Hz and 120 Hz screens.
- **Light on the page.** It stops while the tab is hidden, doesn't start for anyone who has asked for reduced motion, and the canvas is hidden from screen readers and lets clicks through.

## Using it

Paste the snippet before `</body>`. It only snows from 1 December to 6 January, by the visitor's own date, so it can stay on the page all year. It snows behind the page; `zIndex: 9999` snows over it, and `target` snows inside one element instead of the whole window.

```js
const snow = snowfall({ density: 0.7, wind: -6 });
snow.stop(); // pause
snow.start(); // and carry on
snow.set({ wind: 20 }); // change a setting as it falls
snow.clearPile(); // empty the mound
snow.destroy(); // remove it
```
