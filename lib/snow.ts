/*
 * Snow for the greeting page.
 *
 * Flakes fall and pile up on a ledge (the top edge of the Merry Christmas
 * card). A finger or cursor works like a little plow: it carves the pile,
 * kicks up crumbs, and packs the displaced snow into snowballs that roll,
 * grow as they roll, and can be flicked around.
 */

export type SnowHandle = {
  setActive(on: boolean): void;
  destroy(): void;
};

type Options = {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  getLedgeEl: () => HTMLElement | null;
  onPlow?: () => void;
};

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
  amp: number;
  freq: number;
  phase: number;
  a: number;
  ex: number;
  ey: number;
  lands: boolean;
  soft: boolean;
};

type Crumb = { x: number; y: number; vx: number; vy: number; r: number; life: number };

type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  age: number;
  melt: number;
  sprite: number;
  onLedge: boolean;
};

type Ptr = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  down: boolean;
  mouse: boolean;
  R: number;
  travel: number;
};

const GRAVITY = 1150;
const TAU = Math.PI * 2;
const MAX_BALLS = 8;
const MAX_BALL_R = 16;
const MAX_CRUMBS = 120;
const SPRITE = 96;
const SPRITE_R = 45;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

function valueNoise(seed: number) {
  const table = new Float32Array(256);
  let s = seed >>> 0 || 1;
  for (let i = 0; i < 256; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    table[i] = s / 4294967296;
  }
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    const a = table[i & 255];
    const b = table[(i + 1) & 255];
    return a + (b - a) * u;
  };
}

function makeCanvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

/** Speckled paper-like grain, tiled over the snow so it reads as packed powder. */
function makeGrain() {
  const c = makeCanvas(128);
  const g = c.getContext("2d");
  if (!g) return c;
  for (let i = 0; i < 9; i++) {
    const x = rand(20, 108);
    const y = rand(20, 108);
    const r = rand(10, 20);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, "rgba(118,138,170,0.10)");
    grd.addColorStop(1, "rgba(118,138,170,0)");
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 560; i++) {
    g.fillStyle = `rgba(88,106,138,${rand(0.05, 0.2).toFixed(3)})`;
    g.beginPath();
    g.arc(rand(0, 128), rand(0, 128), rand(0.3, 0.85), 0, TAU);
    g.fill();
  }
  return c;
}

/** A hand-packed looking ball: slightly lumpy outline, flat white, speckled. */
function makeBallSprite(grain: HTMLCanvasElement) {
  const c = makeCanvas(SPRITE);
  const g = c.getContext("2d");
  if (!g) return c;
  const p1 = rand(0, TAU);
  const p2 = rand(0, TAU);
  g.translate(SPRITE / 2, SPRITE / 2);
  g.beginPath();
  const n = 40;
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * TAU;
    const rr = SPRITE_R * (0.965 + 0.03 * Math.sin(a * 3 + p1) + 0.018 * Math.sin(a * 7 + p2));
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (k === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fillStyle = "#fbfcfe";
  g.fill();
  g.clip();
  const pattern = g.createPattern(grain, "repeat");
  if (pattern) {
    g.fillStyle = pattern;
    g.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
  }
  return c;
}

/** Fixed lighting drawn over a ball so the shading stays put while the ball rolls. */
function makeShade() {
  const c = makeCanvas(SPRITE);
  const g = c.getContext("2d");
  if (!g) return c;
  const m = SPRITE / 2;
  g.beginPath();
  g.arc(m, m, SPRITE_R * 0.985, 0, TAU);
  g.clip();
  const grd = g.createRadialGradient(m - SPRITE_R * 0.38, m - SPRITE_R * 0.45, 0, m - SPRITE_R * 0.2, m - SPRITE_R * 0.25, SPRITE_R * 1.5);
  grd.addColorStop(0, "rgba(255,255,255,0.6)");
  grd.addColorStop(0.42, "rgba(255,255,255,0)");
  grd.addColorStop(1, "rgba(84,110,150,0.5)");
  g.fillStyle = grd;
  g.fillRect(0, 0, SPRITE, SPRITE);
  return c;
}

/** Out-of-focus flake that drifts close to the "camera". */
function makeSoft() {
  const c = makeCanvas(48);
  const g = c.getContext("2d");
  if (!g) return c;
  const grd = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.45, "rgba(255,255,255,0.55)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 48, 48);
  return c;
}

export function createSnow({ canvas, stage, getLedgeEl, onPlow }: Options): SnowHandle {
  const maybeCtx = canvas.getContext("2d");
  if (!maybeCtx) return { setActive() {}, destroy() {} };
  const ctx: CanvasRenderingContext2D = maybeCtx;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const n1 = valueNoise(11);
  const n2 = valueNoise(47);
  const n3 = valueNoise(83);
  const n4 = valueNoise(131);

  let W = 0;
  let H = 0;
  let dpr = 1;
  let stageLeft = 0;
  let stageTop = 0;

  // The ledge and the height of the snow sitting on each slice of it.
  let ledge = { x0: 0, x1: 0, y: -9999 };
  let hasLedge = false;
  let cols = 0;
  let cw = 3;
  let maxH = 26;
  let h = new Float32Array(1);
  let cap = new Float32Array(1);
  let env = new Float32Array(1);
  let wob = new Float32Array(1);
  let lip = new Float32Array(1);

  let active = false;
  let seeded = false;
  let plowed = false;
  let time = 0;
  let last = 0;
  let raf = 0;
  let running = false;

  const flakes: Flake[] = [];
  const crumbs: Crumb[] = [];
  const balls: Ball[] = [];
  const pointers = new Map<number, Ptr>();
  const stroke = { accum: 0, threshold: 110, lastCarve: -10, ball: null as Ball | null };

  const grain = makeGrain();
  const grainPattern = ctx.createPattern(grain, "repeat");
  const ballSprites = [makeBallSprite(grain), makeBallSprite(grain), makeBallSprite(grain)];
  const shade = makeShade();
  const soft = makeSoft();

  /* ---------- layout ---------- */

  function setLedge(x0: number, x1: number, y: number) {
    const width = x1 - x0;
    const nextCols = Math.max(2, Math.round(width / 3));
    if (hasLedge && nextCols === cols) {
      ledge = { x0, x1, y };
      cw = width / cols;
      return;
    }
    const old = h;
    const oldCols = cols;
    cols = nextCols;
    cw = width / cols;
    ledge = { x0, x1, y };
    maxH = clamp(width * 0.09, 18, 36);
    h = new Float32Array(cols + 1);
    cap = new Float32Array(cols + 1);
    env = new Float32Array(cols + 1);
    wob = new Float32Array(cols + 1);
    lip = new Float32Array(cols + 1);
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const fromEnd = Math.min(i, cols - i) * cw;
      const t = clamp(fromEnd / 20, 0, 1);
      env[i] = Math.sqrt(1 - (1 - t) * (1 - t));
      cap[i] = maxH * (0.3 + 0.9 * Math.pow(n1(u * 2.7 + 2), 1.25)) * (0.85 + 0.3 * n2(u * 8));
      wob[i] = (n3(u * 34) - 0.5) * 1.8;
      lip[i] = 2.5 + 5.5 * n4(u * 4.2);
      h[i] = hasLedge && oldCols > 1 ? old[Math.round(u * oldCols)] : 0;
    }
    hasLedge = true;
    if (active && !seeded) seed();
  }

  function seed() {
    seeded = true;
    for (let i = 0; i <= cols; i++) h[i] = Math.max(h[i], cap[i] * env[i] * 0.3);
  }

  function measure() {
    const sr = stage.getBoundingClientRect();
    stageLeft = sr.left;
    stageTop = sr.top;
    const w = Math.max(1, Math.round(sr.width));
    const hh = Math.max(1, Math.round(sr.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== W || hh !== H || nextDpr !== dpr) {
      const before = W * H;
      W = w;
      H = hh;
      dpr = nextDpr;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      // a small resize (a browser toolbar sliding away) keeps the flakes already falling
      const change = before > 0 ? Math.abs(W * H - before) / before : 1;
      if (flakes.length === 0 || change > 0.2) seedFlakes();
    }
    const el = getLedgeEl();
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 40) setLedge(r.left - sr.left - 2, r.right - sr.left + 2, r.top - sr.top + 1.5);
    }
  }

  const colX = (i: number) => ledge.x0 + i * cw;

  /** Snow depth at x, or -1 when x is off the ledge. */
  function heightAt(x: number) {
    const f = (x - ledge.x0) / cw;
    if (f < 0 || f > cols) return -1;
    const i = Math.min(cols - 1, Math.floor(f));
    const t = f - i;
    return h[i] + (h[i + 1] - h[i]) * t;
  }

  /** Add (or with a negative area, scoop away) snow in a soft bump around x. */
  function deposit(x: number, area: number, sigma: number) {
    const f = (x - ledge.x0) / cw;
    const c = Math.round(f);
    const span = Math.ceil((sigma * 2.5) / cw);
    const k = 2 * sigma * sigma;
    let sum = 0;
    for (let i = c - span; i <= c + span; i++) {
      const d = (i - f) * cw;
      sum += Math.exp(-(d * d) / k);
    }
    if (sum <= 0) return;
    const ceiling = maxH * 1.7 + 6;
    for (let i = c - span; i <= c + span; i++) {
      if (i < 0 || i > cols) continue; // snow pushed past the ends just falls away
      const d = (i - f) * cw;
      const share = Math.exp(-(d * d) / k) / sum;
      h[i] = clamp(h[i] + (area * share) / cw, 0, ceiling);
    }
  }

  /* ---------- flakes ---------- */

  function freshFlake(anywhere: boolean): Flake {
    const z = Math.random();
    const softy = Math.random() < 0.06;
    return {
      x: rand(-20, W + 20),
      y: anywhere ? rand(-10, H) : rand(-40, -6),
      r: softy ? rand(3.2, 6) : 0.7 + z * z * 2 + rand(0, 0.5),
      vy: (softy ? rand(60, 95) : 20 + z * 52 + rand(0, 10)) * (reduce ? 0.6 : 1),
      drift: 4 + z * 10,
      amp: rand(4, 16),
      freq: rand(0.3, 0.9),
      phase: rand(0, TAU),
      a: softy ? rand(0.16, 0.3) : 0.4 + z * 0.55,
      ex: 0,
      ey: 0,
      lands: !softy && z < 0.6,
      soft: softy,
    };
  }

  function seedFlakes() {
    const n = Math.round(clamp((W * H) / 2600, 70, 260) * (reduce ? 0.45 : 1));
    flakes.length = 0;
    for (let i = 0; i < n; i++) flakes.push(freshFlake(true));
  }

  /* ---------- plowing ---------- */

  function puff(x: number, y: number, n: number, spread = 140) {
    for (let k = 0; k < n && crumbs.length < MAX_CRUMBS; k++) {
      crumbs.push({
        x: x + rand(-4, 4),
        y: y - rand(0, 3),
        vx: rand(-spread, spread),
        vy: -rand(60, 240),
        r: rand(1, 2.6),
        life: rand(0.5, 1.1),
      });
    }
  }

  function carve(px: number, py: number, R: number, dir: number, vx: number, vy: number) {
    if (py + R < ledge.y - maxH * 2 - 8 || py - R > ledge.y + 5) return 0;
    const i0 = Math.max(0, Math.floor((px - R - ledge.x0) / cw));
    const i1 = Math.min(cols, Math.ceil((px + R - ledge.x0) / cw));
    let area = 0;
    for (let i = i0; i <= i1; i++) {
      const dx = colX(i) - px;
      if (Math.abs(dx) >= R) continue;
      const s = Math.sqrt(R * R - dx * dx);
      const keep = Math.max(0, ledge.y - (py + s));
      if (keep < h[i]) {
        area += (h[i] - keep) * cw;
        h[i] = keep;
      }
    }
    if (area < 0.5) return 0;
    const ahead = dir !== 0 ? dir : Math.random() < 0.5 ? -1 : 1;
    deposit(px + ahead * (R + 6), area * 0.4, 6);
    const n = Math.min(4, Math.round(area / 16) + (Math.random() < 0.5 ? 1 : 0));
    for (let k = 0; k < n && crumbs.length < MAX_CRUMBS; k++) {
      crumbs.push({
        x: px + rand(-R, R) * 0.7,
        y: Math.min(py, ledge.y - 2) - rand(0, 6),
        vx: vx * 0.2 + rand(-70, 70),
        vy: -rand(70, 210) + Math.min(0, vy) * 0.15,
        r: rand(1, 3.1),
        life: rand(0.8, 1.6),
      });
    }
    return area;
  }

  function pushBalls(px: number, py: number, p: Ptr) {
    for (const b of balls) {
      const dx = b.x - px;
      const dy = b.y - py;
      const d = Math.hypot(dx, dy);
      const min = p.R + b.r;
      if (d >= min) continue;
      const nx = d > 0.01 ? dx / d : 0;
      const ny = d > 0.01 ? dy / d : -1;
      b.x += nx * (min - d);
      b.y += ny * (min - d);
      const rel = (p.vx - b.vx) * nx + (p.vy - b.vy) * ny;
      if (rel > 0) {
        b.vx += nx * rel * 0.85;
        b.vy += ny * rel * 0.85;
      }
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 950) {
        b.vx *= 950 / sp;
        b.vy *= 950 / sp;
      }
    }
  }

  function addBall(x: number, r: number, vx: number) {
    const bx = clamp(x, ledge.x0 + r, ledge.x1 - r);
    const ball: Ball = {
      x: bx,
      y: ledge.y - Math.max(0, heightAt(bx)) - r,
      vx: clamp(vx, -260, 260),
      vy: -40,
      r,
      rot: rand(0, TAU),
      age: 0,
      melt: 0,
      sprite: Math.floor(Math.random() * ballSprites.length),
      onLedge: false,
    };
    balls.push(ball);
    if (balls.length > MAX_BALLS) {
      const oldest = balls.find((b) => b.melt === 0 && b !== ball);
      if (oldest) oldest.melt = 0.0001;
    }
    return ball;
  }

  function plow(ax: number, ay: number, bx: number, by: number, p: Ptr) {
    if (!hasLedge || !active) return;
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(dist / (p.R * 0.45)));
    const dir = Math.abs(bx - ax) > 0.3 ? Math.sign(bx - ax) : 0;
    let total = 0;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      total += carve(x, y, p.R, dir, p.vx, p.vy);
      pushBalls(x, y, p);
    }
    if (total <= 0) return;
    stroke.lastCarve = time;
    if (!plowed && total > 12) {
      plowed = true;
      onPlow?.();
    }
    // Part of what gets plowed packs into a snowball just ahead of the finger.
    const share = total * 0.3;
    const b = stroke.ball;
    if (b && b.melt === 0 && b.r < MAX_BALL_R - 1 && Math.hypot(b.x - bx, b.y - by) < p.R + b.r + 14) {
      b.r = Math.min(MAX_BALL_R - 1, Math.sqrt(b.r * b.r + share / Math.PI));
      return;
    }
    stroke.accum += share;
    if (stroke.accum >= stroke.threshold && dir !== 0) {
      const r = rand(5.5, 7);
      stroke.ball = addBall(bx + dir * (p.R + r + 2), r, p.vx * 0.5);
      stroke.accum = 0;
      stroke.threshold *= 2.1;
    }
  }

  /* ---------- pointer input ---------- */

  function onDown(e: PointerEvent) {
    const target = e.target as Element | null;
    if (target && target.closest && target.closest("button, a")) return;
    const mouse = e.pointerType === "mouse";
    const x = e.clientX - stageLeft;
    const y = e.clientY - stageTop;
    const p: Ptr = { x, y, vx: 0, vy: 0, t: e.timeStamp, down: true, mouse, R: mouse ? 12 : 18, travel: 0 };
    pointers.set(e.pointerId, p);
    stroke.accum = 0;
    stroke.threshold = 110;
    stroke.ball = null;
    plow(x, y, x, y, p);
  }

  function onMove(e: PointerEvent) {
    const x = e.clientX - stageLeft;
    const y = e.clientY - stageTop;
    let p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType !== "mouse") return;
      p = { x, y, vx: 0, vy: 0, t: e.timeStamp, down: false, mouse: true, R: 12, travel: 0 };
      pointers.set(e.pointerId, p);
      return;
    }
    const dt = Math.max(1, e.timeStamp - p.t) / 1000;
    p.vx = p.vx * 0.5 + ((x - p.x) / dt) * 0.5;
    p.vy = p.vy * 0.5 + ((y - p.y) / dt) * 0.5;
    const px = p.x;
    const py = p.y;
    p.travel += Math.hypot(x - px, y - py);
    p.x = x;
    p.y = y;
    p.t = e.timeStamp;
    if (p.mouse || p.down) plow(px, py, x, y, p);
  }

  function onUp(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (p.travel < 8) {
      // a tap on a snowball makes it hop
      for (const b of balls) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + 16) {
          b.vy = -rand(300, 390);
          b.vx += rand(-70, 70);
        }
      }
    }
    if (p.mouse) p.down = false;
    else pointers.delete(e.pointerId);
  }

  function onLeave(e: PointerEvent) {
    pointers.delete(e.pointerId);
  }

  /* ---------- simulation ---------- */

  function step(dt: number) {
    time += dt;

    if (hasLedge) {
      if (active) {
        for (let i = 0; i <= cols; i++) {
          const target = cap[i] * env[i];
          if (h[i] < target) h[i] += dt * 1.7 * env[i] * (1 - h[i] / (target + 0.01));
        }
      }
      // snow can't stand steeper than this; the excess slides downhill
      const lim = 1.55 * cw;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < cols; i++) {
          const d = h[i] - h[i + 1];
          if (d > lim) {
            const m = (d - lim) * 0.3;
            h[i] -= m;
            h[i + 1] += m;
          } else if (d < -lim) {
            const m = (-d - lim) * 0.3;
            h[i] += m;
            h[i + 1] -= m;
          }
        }
      }
      // soften sharp peaks so piles read as rounded mounds
      const soften = Math.min(0.2, 5 * dt);
      let prev = h[0];
      for (let i = 1; i < cols; i++) {
        const cur = h[i];
        h[i] = cur + soften * (prev + h[i + 1] - 2 * cur);
        prev = cur;
      }
      const edge = Math.min(cols, Math.ceil(22 / cw));
      const ceiling = maxH * 1.7 + 6;
      for (let i = 0; i <= edge; i++) {
        const l = ceiling * env[i] + 0.5;
        if (h[i] > l) h[i] = l;
        const j = cols - i;
        const lj = ceiling * env[j] + 0.5;
        if (h[j] > lj) h[j] = lj;
      }
      if (time - stroke.lastCarve > 0.45) {
        stroke.accum = 0;
        stroke.threshold = 110;
        stroke.ball = null;
      }
    }

    // flakes
    const fade = 1 - Math.min(1, 2.4 * dt);
    for (const f of flakes) {
      const sway = reduce ? 0 : Math.sin(time * f.freq + f.phase) * f.amp;
      const prevY = f.y;
      f.x += (f.drift + sway + f.ex) * dt;
      f.y += (f.vy + f.ey) * dt;
      f.ex *= fade;
      f.ey *= fade;
      for (const p of pointers.values()) {
        if (!(p.mouse || p.down)) continue;
        const dx = f.x - p.x;
        const dy = f.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 4900 && d2 > 1) {
          const d = Math.sqrt(d2);
          const k = (1 - d / 70) * 900 * dt;
          f.ex += (dx / d) * k;
          f.ey += (dy / d) * k;
        }
      }
      if (f.lands && hasLedge && active && f.x > ledge.x0 + 3 && f.x < ledge.x1 - 3) {
        const surf = ledge.y - heightAt(f.x);
        if (prevY <= surf && f.y > surf) {
          const room = cap[clamp(Math.round((f.x - ledge.x0) / cw), 0, cols)] + 2 - heightAt(f.x);
          if (room > 0) deposit(f.x, 5 + f.r * 3, 5);
          Object.assign(f, freshFlake(false));
          continue;
        }
      }
      if (f.y > H + 8 || f.x > W + 30 || f.x < -30) Object.assign(f, freshFlake(false));
    }

    // crumbs
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const c = crumbs[i];
      c.vy += GRAVITY * 0.85 * dt;
      c.vx *= 1 - Math.min(1, 0.8 * dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.life -= dt;
      let dead = c.life <= 0 || c.y > H + 10;
      if (!dead && c.vy > 0 && hasLedge) {
        const g = heightAt(c.x);
        if (g >= 0 && c.y >= ledge.y - g && c.y < ledge.y + 4) {
          deposit(c.x, c.r * c.r * 2.2, 4);
          dead = true;
        }
      }
      if (dead) {
        crumbs[i] = crumbs[crumbs.length - 1];
        crumbs.pop();
      }
    }

    // snowballs
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.age += dt;
      if (b.melt > 0) {
        b.melt += dt;
        b.r *= 1 - Math.min(1, 5 * dt);
        if (b.melt > 0.6 || b.r < 1.2) {
          balls.splice(i, 1);
          continue;
        }
      }
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      let supported = false;
      if (hasLedge && b.y < ledge.y + 1 && heightAt(b.x) >= 0) {
        const g = Math.max(heightAt(b.x - b.r * 0.5), heightAt(b.x), heightAt(b.x + b.r * 0.5), 0);
        const groundY = ledge.y - g;
        if (b.y + b.r >= groundY) {
          b.y = groundY - b.r;
          if (b.vy > 170) {
            b.vy = -b.vy * 0.28;
            puff(b.x, groundY, 2, 60);
          } else {
            b.vy = 0;
          }
          supported = true;
        }
      }
      if (supported) {
        const slope = (Math.max(0, heightAt(b.x + 4)) - Math.max(0, heightAt(b.x - 4))) / 8;
        b.vx -= slope * GRAVITY * 0.22 * dt;
        b.vx *= 1 - Math.min(1, 1.9 * dt);
        if (Math.abs(b.vx) < 3 && Math.abs(slope) < 0.25) b.vx = 0;
        const speed = Math.abs(b.vx);
        if (speed > 18 && b.r < MAX_BALL_R && b.melt === 0) {
          // the snowball effect: rolling over snow picks it up
          const under = heightAt(b.x);
          if (under > 0.6) {
            const gain = Math.min(under, 5) * speed * dt * 0.32;
            b.r = Math.min(MAX_BALL_R, Math.sqrt(b.r * b.r + gain / Math.PI));
            deposit(b.x, -gain, Math.max(3, b.r * 0.5));
          }
        }
      }
      b.onLedge = supported;
      b.rot += (b.vx * dt) / Math.max(4, b.r);

      if (b.x < b.r) {
        b.x = b.r;
        b.vx = Math.abs(b.vx) * 0.5;
      } else if (b.x > W - b.r) {
        b.x = W - b.r;
        b.vx = -Math.abs(b.vx) * 0.5;
      }
      if (b.y + b.r > H - 2) {
        puff(b.x, H - 4, Math.round(8 + b.r * 0.6));
        balls.splice(i, 1);
      }
    }
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i];
        const b = balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.r + b.r;
        if (d >= min || d < 0.001) continue;
        const nx = dx / d;
        const ny = dy / d;
        const ma = a.r * a.r;
        const mb = b.r * b.r;
        const overlap = min - d;
        a.x -= nx * overlap * (mb / (ma + mb));
        a.y -= ny * overlap * (mb / (ma + mb));
        b.x += nx * overlap * (ma / (ma + mb));
        b.y += ny * overlap * (ma / (ma + mb));
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const imp = (-(1 + 0.35) * rel) / (1 / ma + 1 / mb);
          a.vx -= (imp / ma) * nx;
          a.vy -= (imp / ma) * ny;
          b.vx += (imp / mb) * nx;
          b.vy += (imp / mb) * ny;
        }
      }
    }
  }

  /* ---------- drawing ---------- */

  function drawFlakes(back: boolean) {
    ctx.fillStyle = "#ffffff";
    for (const f of flakes) {
      if (f.lands !== back) continue;
      ctx.globalAlpha = f.a;
      if (f.soft) {
        ctx.drawImage(soft, f.x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
        continue;
      }
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.r * 0.82, f.r * 1.12, 0.35, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBank() {
    const y0 = ledge.y;
    const top = (i: number) => y0 - h[i] - 1.3 * env[i] - wob[i] * clamp(h[i] / 6, 0, 1);
    const bottom = (i: number) => y0 + (1 + lip[i] * clamp(h[i] / 10, 0.1, 1)) * env[i];

    ctx.beginPath();
    ctx.moveTo(colX(0), bottom(0));
    ctx.lineTo(colX(0), top(0));
    for (let i = 1; i <= cols; i++) {
      const xp = colX(i - 1);
      const x = colX(i);
      ctx.quadraticCurveTo(xp, top(i - 1), (xp + x) / 2, (top(i - 1) + top(i)) / 2);
    }
    ctx.lineTo(colX(cols), top(cols));
    ctx.lineTo(colX(cols), bottom(cols));
    for (let i = cols - 1; i >= 0; i--) {
      const xn = colX(i + 1);
      const x = colX(i);
      ctx.quadraticCurveTo(xn, bottom(i + 1), (xn + x) / 2, (bottom(i + 1) + bottom(i)) / 2);
    }
    ctx.closePath();

    ctx.save();
    ctx.shadowColor = "rgba(8, 22, 46, 0.36)";
    ctx.shadowBlur = 9 * dpr;
    ctx.shadowOffsetY = 3 * dpr;
    const g = ctx.createLinearGradient(0, y0 - maxH * 1.4, 0, y0 + 9);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.6, "#f3f6fa");
    g.addColorStop(1, "#cdd8e6");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    if (grainPattern) {
      ctx.fillStyle = grainPattern;
      ctx.fill();
    }
  }

  function drawBalls() {
    const k = SPRITE / 2 / SPRITE_R;
    for (const b of balls) {
      const pop = b.age < 0.16 ? 0.4 + 0.6 * (b.age / 0.16) : 1;
      const r = b.r * pop;
      if (b.onLedge) {
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = "#0b1e3c";
        ctx.beginPath();
        ctx.ellipse(b.x + 1, b.y + r * 0.92, r * 0.95, r * 0.3, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const half = r * k;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.drawImage(ballSprites[b.sprite], -half, -half, half * 2, half * 2);
      ctx.restore();
      ctx.drawImage(shade, b.x - half, b.y - half, half * 2, half * 2);
    }
  }

  function drawCrumbs() {
    ctx.fillStyle = "#fbfcfe";
    for (const c of crumbs) {
      ctx.globalAlpha = clamp(c.life * 3, 0, 1);
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawFlakes(true);
    if (hasLedge && active) drawBank();
    drawBalls();
    drawCrumbs();
    drawFlakes(false);
  }

  /* ---------- loop and wiring ---------- */

  function frame(now: number) {
    if (!running) return;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function onVisibility() {
    if (document.hidden) stop();
    else start();
  }

  const ro = new ResizeObserver(() => measure());
  ro.observe(stage);
  const ledgeEl = getLedgeEl();
  if (ledgeEl) ro.observe(ledgeEl);
  window.addEventListener("resize", measure);
  window.addEventListener("orientationchange", measure);
  document.addEventListener("visibilitychange", onVisibility);
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onLeave);
  stage.addEventListener("pointerleave", onLeave);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure).catch(() => {});

  measure();
  start();

  return {
    setActive(on: boolean) {
      active = on;
      if (on) {
        measure();
        if (hasLedge && !seeded) seed();
      }
    },
    destroy() {
      stop();
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onLeave);
      stage.removeEventListener("pointerleave", onLeave);
    },
  };
}
