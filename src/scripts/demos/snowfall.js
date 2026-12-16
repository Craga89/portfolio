// An adjustable snowfall for a canvas: dots in three depth layers, six-armed snowflakes, wind,
// and a mound that builds up along the bottom. The blog post adjustable-snowfall shows it with controls;
// SnowDemo.astro copies this file, as written, for readers to use.

/**
 * @typedef {object} SnowOptions
 * @property {number} [density] how many dots (1 = default)
 * @property {number} [snowflakes] how often six-armed snowflakes fall (0 = never)
 * @property {number} [maxSnowflakes] most six-armed snowflakes on screen at once
 * @property {boolean} [settle] snow builds up into a mound along the bottom
 * @property {number} [settleSpeed] how quickly the mound grows
 * @property {number} [maxDepth] deepest the mound gets, as a share of the height
 * @property {number} [startDepth] snow already on the ground at the start, with a few drifts (0 = bare ground)
 * @property {number} [speed] fall speed multiplier
 * @property {number} [wind] sideways drift in px per second; negative = left
 * @property {string} [color] RGB of the snow, fixed when it starts
 * @property {string} [shadow] soft shadow under each flake
 * @property {number} [zIndex] behind content; use e.g. 9999 to snow over the page
 * @property {number | null} [pileZIndex] draw the mound on its own layer, e.g. over the page while the snow falls behind it
 * @property {boolean} [autoplay] start straight away
 * @property {HTMLElement | null} [target] an element to snow inside; none = the whole window
 */

/** @param {SnowOptions} [options] */
export function snowfall(options = {}) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const opts = {
    density: 1, // how many dots (1 = default)
    snowflakes: 1, // how often six-armed snowflakes fall (0 = never)
    maxSnowflakes: 6, // most six-armed snowflakes on screen at once
    settle: true, // snow builds up into a mound along the bottom
    settleSpeed: 1, // how quickly the mound grows
    maxDepth: 0.12, // deepest the mound gets, as a share of the screen height
    startDepth: 0.03, // snow already on the ground at the start, with a few drifts (0 = bare ground)
    speed: 1, // fall speed multiplier
    wind: -6, // sideways drift in px per second; negative = left
    color: '255, 255, 255', // RGB of the snow, fixed when it starts
    shadow: 'rgba(0, 8, 24, 0.22)', // soft shadow under each flake
    zIndex: -1, // behind content; use e.g. 9999 to snow over the page
    pileZIndex: /** @type {number | null} */ (null), // the mound on its own layer; null = with the snow
    autoplay: !prefersReducedMotion,
    target: /** @type {HTMLElement | null} */ (null), // an element to snow inside; null = the whole window
    ...options,
  };

  /** @param {number} z */
  const makeCanvas = (z) => {
    const c = document.createElement('canvas');
    Object.assign(c.style, {
      position: opts.target ? 'absolute' : 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: String(z),
    });
    c.setAttribute('aria-hidden', 'true');
    (opts.target || document.body).prepend(c);
    return c;
  };
  const canvas = makeCanvas(opts.zIndex);
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  // The mound draws on the same canvas, or on its own layer when pileZIndex is set
  const pileCanvas = opts.pileZIndex === null ? canvas : makeCanvas(opts.pileZIndex);
  const pctx = /** @type {CanvasRenderingContext2D} */ (pileCanvas.getContext('2d'));

  /** @param {number} min @param {number} max */
  const rand = (min, max) => Math.random() * (max - min) + min;

  // Three depth layers: distant dots are small and slow, near ones big, fast and glowing
  const LAYERS = [
    { share: 0.55, radius: [1, 1.6], speed: [14, 24], alpha: 0.6, drift: 0.5 },
    { share: 0.35, radius: [2.2, 3], speed: [28, 44], alpha: 0.85, drift: 1 },
    { share: 0.1, radius: [4, 5], speed: [85, 115], alpha: 0.95, drift: 1.8, halo: true },
  ];
  const DOTS_PER_MEGAPIXEL = 120;

  // Draw each shape once, shadow included, then stamp copies every frame
  // offset: how far the shadow drops below the shape, as a share of the sprite size
  /**
   * @param {number} size
   * @param {(s: CanvasRenderingContext2D, c: number) => void} draw
   */
  const makeSprite = (size, draw, offset = 0.015) => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = size;
    const s = /** @type {CanvasRenderingContext2D} */ (sprite.getContext('2d'));
    s.shadowColor = opts.shadow;
    s.shadowBlur = size * 0.05;
    s.shadowOffsetY = size * offset;
    s.fillStyle = s.strokeStyle = 'rgb(' + opts.color + ')';
    draw(s, size / 2);
    return sprite;
  };

  const dotSprite = makeSprite(64, (s, c) => {
    s.beginPath();
    s.arc(c, c, 16, 0, Math.PI * 2);
    s.fill();
  });

  const haloSprite = makeSprite(64, (s, c) => {
    s.save();
    s.shadowColor = 'transparent';
    s.globalAlpha = 0.22;
    s.beginPath();
    s.arc(c, c, 30, 0, Math.PI * 2);
    s.fill();
    s.restore();
    s.beginPath();
    s.arc(c, c, 16, 0, Math.PI * 2);
    s.fill();
  });

  const ARM = 0.72; // arm length as a share of the sprite's half-width
  const flakeSprite = makeSprite(
    128,
    (s, c) => {
      const arm = c * ARM;
      s.lineWidth = c * 0.1;
      s.lineCap = 'round';
      s.lineJoin = 'round';
      s.beginPath();
      for (let i = 0; i < 6; i++) {
        s.setTransform(1, 0, 0, 1, c, c);
        s.rotate((i * Math.PI) / 3);
        s.moveTo(0, 0);
        s.lineTo(0, -arm);
        // two V-shaped branches along each arm
        for (const [at, len] of [
          [0.42, 0.3],
          [0.7, 0.22],
        ]) {
          const y = -arm * at;
          const b = arm * len * 0.7;
          s.moveTo(-b, y - b);
          s.lineTo(0, y);
          s.lineTo(b, y - b);
        }
      }
      s.setTransform(1, 0, 0, 1, 0, 0);
      s.stroke();
    },
    0,
  ); // no offset: the flake spins, so a dropped shadow would circle around it

  let width = 0;
  let height = 0;
  /** @typedef {{ share: number, radius: number[], speed: number[], alpha: number, drift: number, halo?: boolean }} Layer */
  /** @type {{ layer: Layer, x: number, y: number, r: number, vy: number, phase: number, sway: number }[]} */
  const dots = [];
  /** @type {{ x: number, y: number, size: number, vy: number, angle: number, spin: number, landed?: boolean }[]} */
  let flakes = [];
  /** @type {number} */
  let frameId = 0;
  let last = 0;
  let running = false;

  // The mound: how deep the snow is in each 4px column along the bottom
  const COLUMN = 4;
  let pile = new Float32Array(0);
  let shown = new Float32Array(0); // what's drawn: glides towards pile so changes never snap

  // Each column has its own ceiling, from a few overlapping waves, so a full mound rolls instead of going flat
  let ceilingShape = new Float32Array(0);
  /** @param {number} columns */
  const makeCeiling = (columns) => {
    const waves = Array.from({ length: 3 }, () => ({
      length: rand(120, 520),
      phase: rand(0, Math.PI * 2),
      weight: rand(0.6, 1),
    }));
    const total = waves.reduce((sum, w) => sum + w.weight, 0);
    ceilingShape = new Float32Array(columns);
    for (let i = 0; i < columns; i++) {
      const x = i * COLUMN;
      const wave =
        waves.reduce((sum, w) => sum + w.weight * Math.sin((x / w.length) * Math.PI * 2 + w.phase), 0) / total;
      ceilingShape[i] = 0.45 + 0.55 * ((wave + 1) / 2); // between 45% and 100% of the deepest setting
    }
  };
  /** @param {number} i */
  const capAt = (i) => height * opts.maxDepth * ceilingShape[i];

  /** @param {number} x */
  const groundAt = (x) => {
    if (!pile.length) return height;
    const i = Math.min(pile.length - 1, Math.max(0, Math.round(x / COLUMN)));
    return height - shown[i];
  };

  // Add snow where it landed: most at the spot, tapering off to either side
  /** @param {number} x @param {number} area */
  const settleAt = (x, area) => {
    if (!pile.length) return;
    const centre = Math.round(x / COLUMN);
    const reach = 14;
    const total = (reach + 1) * (reach + 1);
    for (let k = -reach; k <= reach; k++) {
      const i = centre + k;
      if (i < 0 || i >= pile.length) continue;
      const share = (reach + 1 - Math.abs(k)) / total;
      pile[i] = Math.min(capAt(i), pile[i] + (area * share * opts.settleSpeed) / COLUMN);
    }
  };

  // Steep spots slide into their neighbours, so the mound stays soft and rounded
  const MAX_STEP = 1.2; // px of height difference allowed between neighbouring columns
  /** @param {number} from @param {number} to */
  const relax = (from, to) => {
    const diff = pile[from] - pile[to];
    if (diff > MAX_STEP) {
      const move = (diff - MAX_STEP) / 4;
      pile[from] -= move;
      pile[to] += move;
    }
  };
  // Each column also eases towards its neighbours, rounding peaks into soft drifts (no snow is added or lost)
  const SOFTEN = 0.08;
  let scratch = new Float32Array(0);
  const slump = () => {
    for (let i = 0; i < pile.length - 1; i++) relax(i, i + 1);
    for (let i = pile.length - 1; i > 0; i--) relax(i, i - 1);
    if (scratch.length !== pile.length) scratch = new Float32Array(pile.length);
    scratch.set(pile);
    for (let i = 0; i < pile.length; i++) {
      const left = i > 0 ? scratch[i - 1] : scratch[i];
      const right = i < pile.length - 1 ? scratch[i + 1] : scratch[i];
      pile[i] = Math.min(capAt(i), scratch[i] + SOFTEN * (left + right - 2 * scratch[i]));
    }
  };

  // The visible mound eases towards the real one, so new snow and slumps blend in smoothly
  /** @param {number} dt */
  const easePile = (dt) => {
    const k = 1 - Math.exp(-dt * 4);
    for (let i = 0; i < pile.length; i++) shown[i] += (pile[i] - shown[i]) * k;
  };

  const drawPile = () => {
    if (!shown.length) return;
    pctx.beginPath();
    pctx.moveTo(0, height);
    pctx.lineTo(0, height - shown[0]);
    for (let i = 1; i < shown.length; i++) {
      const prevX = (i - 1) * COLUMN;
      const midX = prevX + COLUMN / 2;
      const midY = height - (shown[i - 1] + shown[i]) / 2;
      pctx.quadraticCurveTo(prevX, height - shown[i - 1], midX, midY);
    }
    pctx.lineTo(width, height - shown[shown.length - 1]);
    pctx.lineTo(width, height);
    pctx.closePath();
    pctx.save();
    pctx.globalAlpha = 1;
    pctx.shadowColor = opts.shadow;
    pctx.shadowBlur = 8;
    pctx.fillStyle = 'rgb(' + opts.color + ')';
    pctx.fill();
    pctx.restore();
  };

  // Start with a thin layer and a few drifts in random places, so the page doesn't open on bare ground
  const seedPile = () => {
    const depth = height * opts.startDepth;
    if (!depth) return;
    const drifts = Array.from({ length: 3 + Math.floor(Math.random() * 4) }, () => ({
      x: rand(0, width),
      spread: rand(60, 220),
      rise: rand(0.5, 1) * depth,
    }));
    for (let i = 0; i < pile.length; i++) {
      const x = i * COLUMN;
      let h = depth * 0.35;
      for (const d of drifts) h += d.rise * Math.exp(-(((x - d.x) / d.spread) ** 2));
      pile[i] = Math.min(capAt(i), h);
    }
  };

  const pickLayer = () => {
    let roll = Math.random();
    for (const layer of LAYERS) {
      roll -= layer.share;
      if (roll <= 0) return layer;
    }
    return LAYERS[0];
  };

  /** @param {boolean} anywhere */
  const makeDot = (anywhere) => {
    const layer = pickLayer();
    return {
      layer,
      x: rand(0, width),
      y: anywhere ? rand(0, height) : rand(-20, -6),
      r: rand(layer.radius[0], layer.radius[1]),
      vy: rand(layer.speed[0], layer.speed[1]),
      phase: rand(0, Math.PI * 2),
      sway: rand(2, 6),
    };
  };

  const syncDots = () => {
    const target = Math.round(((width * height) / 1e6) * DOTS_PER_MEGAPIXEL * opts.density);
    while (dots.length < target) dots.push(makeDot(true));
    if (dots.length > target) dots.length = target;
  };

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    width = opts.target ? opts.target.clientWidth : window.innerWidth;
    height = opts.target ? opts.target.clientHeight : window.innerHeight;
    for (const [c, x] of /** @type {const} */ ([
      [canvas, ctx],
      [pileCanvas, pctx],
    ])) {
      c.width = width * dpr;
      c.height = height * dpr;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    syncDots();
    // Keep the mound's shape when the window changes size
    const columns = Math.ceil(width / COLUMN) + 1;
    if (pile.length !== columns) {
      const old = pile;
      pile = new Float32Array(columns);
      makeCeiling(columns);
      if (old.length) {
        for (let i = 0; i < columns; i++)
          pile[i] = old[Math.min(old.length - 1, Math.floor((i * old.length) / columns))];
      } else {
        seedPile();
      }
      shown = Float32Array.from(pile);
    }
  };

  const spawnFlake = () => {
    const size = rand(20, 30);
    flakes.push({
      x: rand(0, width),
      y: -size,
      size,
      vy: rand(130, 170),
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.8, 0.8),
    });
  };

  /** @param {number} now */
  const tick = (now) => {
    // Move by elapsed time so speed is the same on 60 Hz and 120 Hz screens
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;
    ctx.clearRect(0, 0, width, height);
    if (pctx !== ctx) pctx.clearRect(0, 0, width, height);

    for (const d of dots) {
      d.phase += dt;
      d.y += d.vy * opts.speed * dt;
      d.x += (opts.wind * d.layer.drift + Math.sin(d.phase) * d.sway) * dt;
      const floor = opts.settle ? groundAt(d.x) - d.r * 0.5 : height + 12;
      if (d.y >= floor) {
        if (opts.settle) settleAt(d.x, d.r * d.r * 38);
        Object.assign(d, makeDot(false));
      }
      if (d.x < -12) d.x = width + 12;
      else if (d.x > width + 12) d.x = -12;
      const drawn = d.r * 4;
      ctx.globalAlpha = d.layer.alpha;
      ctx.drawImage(d.layer.halo ? haloSprite : dotSprite, d.x - drawn / 2, d.y - drawn / 2, drawn, drawn);
    }

    // Roughly one snowflake per second per 1,100 px of width at the default setting
    if (flakes.length < opts.maxSnowflakes && Math.random() < 0.9 * opts.snowflakes * (width / 1000) * dt) spawnFlake();
    ctx.globalAlpha = 0.95;
    for (const f of flakes) {
      f.y += f.vy * opts.speed * dt;
      f.x += opts.wind * 2 * dt;
      f.angle += f.spin * dt;
      if (opts.settle && f.y + f.size * 0.25 >= groundAt(f.x)) {
        settleAt(f.x, f.size * f.size * 0.6);
        f.landed = true;
        continue;
      }
      const drawn = f.size / ARM;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.drawImage(flakeSprite, -drawn / 2, -drawn / 2, drawn, drawn);
      ctx.restore();
    }
    flakes = flakes.filter((f) => !f.landed && f.y < height + f.size);

    if (opts.settle) {
      slump();
      easePile(dt);
      drawPile();
    }

    ctx.globalAlpha = 1;
    frameId = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running) return;
    running = true;
    last = performance.now();
    frameId = requestAnimationFrame(tick);
  };

  const stop = () => {
    running = false;
    cancelAnimationFrame(frameId);
  };

  // Pause while the tab is hidden to save CPU and battery
  const onVisibility = () => {
    if (!running) return;
    if (document.hidden) {
      cancelAnimationFrame(frameId);
    } else {
      last = performance.now();
      frameId = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  // Inside an element, follow its size; otherwise the window's
  const observer = opts.target ? new ResizeObserver(resize) : null;
  if (observer && opts.target) observer.observe(opts.target);
  else window.addEventListener('resize', resize);

  resize();
  if (opts.autoplay) start();

  return {
    start,
    stop,
    clearPile() {
      pile.fill(0);
    },
    destroy() {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      if (observer) observer.disconnect();
      else window.removeEventListener('resize', resize);
      canvas.remove();
      pileCanvas.remove();
    },
    /** @param {SnowOptions} next */
    set(next) {
      Object.assign(opts, next);
      syncDots();
      if ('startDepth' in next) {
        pile.fill(0);
        seedPile();
      }
    },
    get running() {
      return running;
    },
  };
}
