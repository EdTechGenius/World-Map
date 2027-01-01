{
const $ = id => document.getElementById(id);
const INK = '#3a2a22', PAPER = [250, 238, 212], FADED = [228, 219, 193], SEA = '#79c2c4';
const TINTS = ['#ee7d60', '#f5c651', '#93bd61', '#f4a9b2', '#b99aca', '#f29c48'];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

// The same projection as tools/build-map.mjs (Natural Earth, centred on 11° east)
const project = (lon, lat) => {
  const l = (lon - 11) * Math.PI / 180, p = lat * Math.PI / 180, q = p * p, r = q * q;
  return [40000 * l * (.8707 - .131979 * q + r * (-.013791 + r * (.003971 * q - .001529 * r))), -40000 * p * (1.007226 + q * (.015085 + r * (-.044475 + .028874 * q - .005916 * r)))];
};
const box = (w, s, e, n) => { const a = project(w, n), b = project(e, s), m = project(w, 0), o = project(e, 0); return [Math.min(a[0], m[0]), a[1], Math.max(b[0], o[0]), b[1]]; };
const WORLD = [-106000, -57500, 104000, 57000];
const VIEWS = { af: box(-19, -36, 53, 38), eu: box(-13, 33.5, 45, 71), as: box(36, -10, 142, 62), na: [-90000, -57000, -17000, -5000], sa: box(-83, -56, -34, 13), oc: box(112, -48, 182, 3), an: [-80000, 41000, 76000, 57500] };

let places = [], byId = {}, units = [], ready = false;
let upper = null, U = null; const charts = {};       // years 4 to 6: which map is showing, its figures, and the climate picture
let quest = null;                             // the game, while it is being played
let mode = '', cont = '', here = '';          // what is lit, which continent, which country
let cam = { x: 0, y: 0, w: 220000 }, flight = null, dirty = true, W = 1, H = 1, dpr = 1;
const life = $('life'), a = life.getContext('2d'), globe = $('globe'), probe = document.createElement('canvas').getContext('2d');
let front = $('land'), back = $('next'), g = front.getContext('2d'); // two finished pictures of the map: the one on show, and the one being flown to
const pics = {}, sheet = {}, links = {}, cuts = {}, herd = new Image(); let codes = [];
const art = name => name.startsWith('photos/') ? name : links[name] ||= URL.createObjectURL(new Blob([sheet[name]], { type: 'image/svg+xml' }));
const pic = (name, px = 320) => {               // drawings are turned into bitmaps once, so zooming stays smooth
  if (!pics[name]) { const p = pics[name] = {}, im = new Image(); im.onload = () => { for (const n of [320, 160, 80]) { const c = p[n] = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(im, 0, 0, n, n); } dirty = true; }; im.src = art(name); }
  return pics[name][px * dpr <= 80 ? 80 : px * dpr <= 160 ? 160 : 320];
};

/* ---------- camera ---------- */
const roomy = () => innerWidth > 900;
const frame = (b, pad = .1, open = !$('card').hidden) => {     // centre a box in the part of the map the card leaves free
  const right = open && roomy() ? Math.max(340, Math.min(520, W * .31)) + 40 : 0, bottom = open ? roomy() ? 66 : H * .54 + 28 : 0; // clear of the page (its size is set in atlas.css), and of the zoom buttons
  const above = quest || upper ? $(quest ? 'quest' : 'key').offsetHeight + 26 : 0, below = quest ? 66 : bottom;
  const fw = Math.max(80, W - right - 40), fh = Math.max(80, H - below - above - 40), bw = (b[2] - b[0]) * (1 + pad * 2), bh = (b[3] - b[1]) * (1 + pad * 2);
  const k = Math.min(fw / bw, fh / bh);
  return { x: (b[0] + b[2]) / 2 + right / 2 / k, y: (b[1] + b[3]) / 2 + (below - above) / 2 / k, w: W / k };
};
const fly = to => {
    if (!ready) return; land(); stale = false; const from = { ...cam };
  if (calm.matches || !front.view) {   // with no finished picture to move, go straight there and draw it
    cam = to; settle(); return; }
  // One continuous swoop: out, across and in (van Wijk and Nuij's smooth zoom)
  const rho = 1.25, dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy), w0 = from.w, w1 = to.w; let S, at;
  if (d < w0 * 1e-4) { S = Math.log(w1 / w0) / rho; at = s => ({ x: from.x + dx * s / (S || 1), y: from.y + dy * s / (S || 1), w: w0 * Math.exp(rho * s) }); }
  else {
    const r2 = rho * rho, b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d * d) / (2 * w1 * r2 * d);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1); S = (r1 - r0) / rho;
    at = s => { const c = Math.cosh(r0), u = w0 / (r2 * d) * (c * Math.tanh(rho * s + r0) - Math.sinh(r0)); return { x: from.x + u * dx, y: from.y + u * dy, w: w0 * c / Math.cosh(rho * s + r0) }; };
  }
  glide({ at, S, to, ms: Math.min(1900, 520 + Math.abs(S) * 480) });
};
const scr = (x, y) => { const k = W / cam.w; return [(x - cam.x) * k + W / 2, (y - cam.y) * k + H / 2]; };
const unscr = (x, y) => { const k = W / cam.w; return [(x - W / 2) / k + cam.x, (y - H / 2) / k + cam.y]; };

/* ---------- gliding ----------
   Slow smart boards can only do one thing at a time, so nothing else happens while the map moves. First the picture of
   the place it is going to is made ready (the world and the continents come ready-made from data/plates). Then the screen's
   graphics chip slides and scales finished pictures. Only when the map has landed does the page unfold. */
let stale = false, nudged = 0, rest = 0;
const ease = f => .5 - Math.cos(Math.PI * f) / 2;
const shift = (v, c) => { const k = W / c.w; return `translate(${((v.x - c.x) * k).toFixed(2)}px,${((v.y - c.y) * k).toFixed(2)}px) scale(${(v.w / c.w).toFixed(5)})`; };
const calmDown = () => { for (const e of [globe, front, back, life]) { e.getAnimations().forEach(x => x.cancel()); e.style.transform = ''; } };
const scene = () => ({ here, cont, mode, up: upper && { ...upper } });
// Ready-made pictures of the whole world and of every continent, from tools/build-plates.mjs
const plates = {}, plateOf = (q, v) => {
  const p = q.here ? null : q.up ? (q.cont || q.up.band >= 0 || q.up.spot || q.up.pair || q.up.lines !== /climate|physical|biomes/.test(q.mode) || (q.mode === 'tectonics' && (q.up.shakes || q.up.belt)) ? null : q.mode === 'energy' && q.up.source !== 'renew' ? null : plates['world-' + q.mode]) : plates[q.cont || 'world' + (q.mode && '-' + q.mode)]; if (!p) return null; const h = v.w * H / W, [x0, y0, x1, y1] = p.box;
  return !q.cont || (v.x - v.w / 2 >= x0 && v.x + v.w / 2 <= x1 && v.y - h / 2 >= y0 && v.y + h / 2 <= y1) ? p : null; // round the world there is only sea
};
const usePlate = (canvas, p, v) => {
  const c = canvas.getContext('2d'), k = W * dpr / v.w, [x0, y0, x1, y1] = p.box; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = SEA; c.fillRect(0, 0, canvas.width, canvas.height); c.imageSmoothingQuality = 'medium';
  c.drawImage(p.img, (x0 - v.x) * k + canvas.width / 2, (y0 - v.y) * k + canvas.height / 2, (x1 - x0) * k, (y1 - y0) * k); feather(c, canvas.width, canvas.height); canvas.view = { ...v };
  canvas.soft = k * (x1 - x0) / p.img.naturalWidth; // how far the picture had to be stretched
};
const dress = () => { const p = plates['world' + (mode && '-' + mode)] || plates.world; if (p && p.img.complete && globe.from !== p) { usePlate(globe, p, frame(WORLD, 0, false)); globe.from = p; } }; // the whole world lies underneath
let job = null;
const chore = () => {                       // while nobody is touching the map: redraw a stretched picture sharply, one small slice at a time
  if (sharp) return;                          // the last sharp picture is still fading in, and must not be drawn over
  if (retier) { retier = false; return size(); }
  if (calm.matches || !front.soft || (front.soft < 1.35 && front.soft > .6)) return; job ||= painting(back, cam, scene(), 20000); if (!job()) return;
  job = null; const f = { fade: back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'both' }) }; back.style.zIndex = 2; front.style.zIndex = 1; sharp = f; f.fade.onfinish = () => { if (sharp !== f) return; sharp = null; [front, back] = [back, front]; tidy(); };
};
let sharp = null; const tidy = () => { front.style.zIndex = 1; front.style.opacity = 1; back.style.zIndex = 0; back.style.opacity = 0; back.getAnimations().forEach(x => x.cancel()); front.getAnimations().forEach(x => x.cancel()); };
const drop = () => { job = null; if (sharp) { sharp = null; tidy(); } };
const glide = f => {
  drop();
  flight = f; f.asked = performance.now(); f.gaps = []; const q = scene(), made = plateOf(q, f.to); let step;
  life.animate([{ opacity: getComputedStyle(life).opacity }, { opacity: 0 }], { duration: 160, fill: 'both' });
  const ready = () => { f.ready = true; if (f.done) join(); else requestAnimationFrame(() => requestAnimationFrame(start)); };
  const draw = () => {
    if (flight !== f) return; const t = performance.now(); step ||= painting(back, f.to, q);
    do if (step()) return ready(); while (!f.done && performance.now() - t < 10);
    if (!f.done && t - f.asked > 260) start(); requestAnimationFrame(draw);
  };
  let path, run;
  const join = () => {
    back.style.zIndex = 2; front.style.zIndex = 1; const at = f.done.currentTime || 0; run(back).currentTime = at;
    const wait = f.to.w < front.view.w * .5 ? Math.max(0, f.ms * .2 - at) : 0; f.fade = back.animate([{ opacity: 0 }, { opacity: 1 }], { delay: wait, duration: Math.max(240, Math.min(620, f.ms * .4)), fill: 'both', easing: 'ease-in-out' });
  };
  const start = () => {
    if (flight !== f || f.done) return; const n = 60; path = Array.from({ length: n + 1 }, (_, i) => i === n ? f.to : f.at(ease(i / n) * f.S)); run = e => e.animate(path.map(c => ({ transform: shift(e.view, c) })), { duration: f.ms, fill: 'both' });
    const v = front.view, reach = OVER * .42, within = path.every(c => Math.abs(c.x - v.x) + c.w / 2 < v.w * reach && Math.abs(c.y - v.y) + c.w / 2 * H / W < v.w * reach * H / W); // then nothing underneath can show
    if (!within) dress(); globe.style.visibility = globe.view && !within ? 'visible' : 'hidden'; if (globe.view && !within) run(globe);
    f.done = run(front); f.clean = f.ready; if (f.ready) join();
  };
  if (!made) return requestAnimationFrame(draw);
  Promise.race([made.img.decode().then(() => true, () => false), new Promise(ok => setTimeout(ok, 700))]).then(ok => { if (flight !== f) return; if (ok) { usePlate(back, made, f.to); ready(); } else draw(); });
};
// The flight is over (or something new has been tapped): keep whichever picture is on show
const land = done => {
  const f = flight; if (!f) return; flight = null;
  if (done || (f.fade && getComputedStyle(back).opacity > .5)) [front, back] = [back, front];
  calmDown(); front.style.zIndex = 1; front.style.opacity = 1; back.style.zIndex = 0; back.style.opacity = 0;
  if (done) clock(f); else { life.view = null; a.clearRect(0, 0, W, H); follow(); }
};
const follow = () => { dress(); globe.style.visibility = globe.view ? 'visible' : 'hidden'; for (const e of [globe, front, life]) if (e.view) e.style.transform = shift(e.view, cam); };
// Draw everything sharply where the camera now stands
const settle = () => {
  drop(); if (flight) land(); nudged = 0; stale = false; calmDown(); { const p = plateOf(scene(), cam); if (p && p.img.complete && p.img.naturalWidth && !calm.matches) usePlate(front, p, cam); else paintTo(front, cam); } front.style.opacity = 1; front.style.zIndex = 1; back.style.opacity = 0; showLife();
};
const showLife = () => {
  globe.style.visibility = 'hidden'; life.view = { ...cam }; dirty = false; rest = performance.now(); drawLife(rest); if (!calm.matches) life.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); unfold();
};
// The atlas times its own zooms. If this screen cannot keep up twice running, it uses lighter pictures from then on.
let tier = 0, strikes = 0, retier = false, pace = 0; try { tier = Math.min(2, +localStorage.getItem('atlas-tier') || 0); } catch {}
const clock = f => {
  if (!f.clean || f.gaps.length < 5) return; pace = 1000 * f.gaps.length / f.gaps.reduce((x, y) => x + y, 0);
  strikes = pace < 30 ? strikes + 1 : 0; if (strikes > 1 && tier < 2) { tier++; strikes = 0; retier = true; try { localStorage.setItem('atlas-tier', tier); } catch {} }
};

/* ---------- colour ---------- */
const wanted = (u, { here, cont, mode, up } = scene()) => {
  if (up) return shade(u, up);
  if (here) return u.p.id === here ? u.tint : u.cont === cont || u.p.cont === cont ? u.pale : FADED;
  if (cont) return u.cont !== cont ? FADED : cont === 'an' ? u.lit : u.tint;
  return mode === 'continents' ? u.lit : mode === 'countries' ? u.tint : PAPER;
};
const recolour = () => { stale = true; };

/* ---------- drawing the land ---------- */
const relief = {
  // drawn like the symbols on an old engraved map: a small range with its far side shaded, and trees with trunks
  peak(c, s) {
    for (const [x, y, h] of [[-.75, .3, .72], [.78, .34, .66], [0, .5, 1.25]]) {
      const X = v => (x + v * h) * s, Y = v => (y - v * h) * s;
      c.beginPath(); c.moveTo(X(-.62), Y(0)); c.lineTo(X(-.3), Y(.52)); c.lineTo(X(-.2), Y(.6)); c.lineTo(X(0), Y(1)); c.lineTo(X(.17), Y(.66)); c.lineTo(X(.3), Y(.5)); c.lineTo(X(.62), Y(0)); c.closePath(); c.fillStyle = '#f3e7cb'; c.fill();
      c.beginPath(); c.moveTo(X(0), Y(1)); c.lineTo(X(.17), Y(.66)); c.lineTo(X(.3), Y(.5)); c.lineTo(X(.62), Y(0)); c.lineTo(X(.12), Y(0)); c.lineTo(X(.02), Y(.36)); c.lineTo(X(.1), Y(.58)); c.closePath(); c.fillStyle = '#b39a7b'; c.fill();
      c.beginPath(); c.moveTo(X(-.62), Y(0)); c.lineTo(X(-.3), Y(.52)); c.lineTo(X(-.2), Y(.6)); c.lineTo(X(0), Y(1)); c.lineTo(X(.17), Y(.66)); c.lineTo(X(.3), Y(.5)); c.lineTo(X(.62), Y(0)); c.stroke();
    }
  },
  fir(c, s) { for (const [x, y] of [[-.5, .2], [.5, .25], [0, .5]]) { c.beginPath(); c.moveTo(x * s, y * s); c.lineTo(x * s, (y + .22) * s); c.stroke(); c.beginPath(); c.moveTo(x * s, (y - 1.05) * s); c.lineTo((x + .34) * s, y * s); c.lineTo((x - .34) * s, y * s); c.closePath(); c.fillStyle = '#4a7a5b'; c.fill(); c.stroke(); } },
  tree(c, s) {
    const w = c.lineWidth; for (const [x, y] of [[-.68, .3], [.68, .34], [0, .6]]) {
      c.beginPath(); c.moveTo(x * s, (y - .4) * s); c.lineTo(x * s, (y + .08) * s); c.lineWidth = w * 1.8; c.stroke();
      const leaves = [[-.24, -.5, .22], [.24, -.5, .22], [-.13, -.8, .24], [.15, -.78, .22], [0, -.55, .26]]; c.beginPath(); for (const [i, j, r] of leaves) { c.moveTo((x + i + r) * s, (y + j) * s); c.arc((x + i) * s, (y + j) * s, r * s, 0, 7); } c.lineWidth = w * 2; c.stroke(); c.fillStyle = '#6d9a54'; c.fill();
      c.beginPath(); c.arc((x + .1) * s, (y - .62) * s, .24 * s, .1, 1.5); c.lineWidth = w * .8; c.stroke();
    } c.lineWidth = w;
  },
  dune(c, s) { c.beginPath(); c.moveTo(-s, .25 * s); c.quadraticCurveTo(-.4 * s, -.5 * s, .1 * s, .1 * s); c.quadraticCurveTo(.5 * s, -.3 * s, s, .25 * s); c.stroke(); },
};
let RELIEFS = [], SEANAMES = [];
// Each picture is a little larger than the map, so that its soft edges stay out of sight once the flight has landed
const OVER = 1.2;
const painting = (canvas, view, q = scene(), slice = 60000) => {        // draws one slice each time it is called, and returns true when the picture is finished
  const v = { x: view.x, y: view.y, w: view.w * OVER }, art = drawLand(q, slice); canvas.view = null; canvas.soft = 0;
  return () => { const keep = [cam, W, H]; cam = v; W *= OVER; H *= OVER; g = canvas.getContext('2d'); let done; try { ({ done } = art.next()); } finally { [cam, W, H] = keep; } if (done) canvas.view = { ...view }; return done; };
};
const paintTo = (canvas, view) => { const step = painting(canvas, view); while (!step()); };
const feather = (g, W, H) => {
  const X = W * .08, Y = H * .08; g.globalCompositeOperation = 'destination-out';
  for (const [x0, y0, x1, y1, ...at] of [[0, 0, X, 0, 0, 0, X, H], [W, 0, W - X, 0, W - X, 0, X, H], [0, 0, 0, Y, 0, 0, W, Y], [0, H, 0, H - Y, 0, H - Y, W, Y]]) { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.fillRect(...at); }
  g.globalCompositeOperation = 'source-over';
};
const drawLand = function* (q, slice) {
  let work = 0; const tired = p => (work += close ? p.hi.length : p.lo.length * 2) > slice && !(work = 0), tone = u => wanted(u, q);
  const k = W / cam.w, close = k > .021;
  const L = cam.x - W / 2 / k, R = cam.x + W / 2 / k, T = cam.y - H / 2 / k, B = cam.y + H / 2 / k, m = 30 / k;
  const seen = places.filter(p => p.full[0] < R + m && p.full[2] > L - m && p.full[1] < B + m && p.full[3] > T - m);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = SEA; g.fillRect(0, 0, W, H);
  const M = () => g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - cam.x * k), dpr * (H / 2 - cam.y * k));
  M(); g.lineJoin = 'round';
  for (const [w, c] of [[30, '#88cbcb'], [18, '#9dd6d3'], [8, '#bfe6df']]) { g.lineWidth = w / k; g.strokeStyle = c; for (const p of seen) { g.stroke(k > (w > 8 ? .06 : .021) ? p.hiP : p.loP); if (tired(p)) yield; } }
  const lifts = [q.here, q.up?.pair].filter(Boolean).map(id => byId[id]), lift = lifts[0], theme = q.up?.theme;
  const paint = (p, up) => {
    const near = close || up, path = near ? p.hiP : p.loP;   // the chosen country always gets its best coastline
    // Around the chosen country: one clean ink line, with inlets too narrow to see filled in, like a puzzle piece
    if (up) { g.lineWidth = 9 / k; g.strokeStyle = INK; g.stroke(path); }
    for (const u of p.units) { const part = u.whole ? path : near ? u.hiP : u.loP; g.fillStyle = css(tone(u)); if (up) { g.lineWidth = 4.5 / k; g.strokeStyle = g.fillStyle; g.stroke(part); } g.fill(part); if (tone(u) === NODATA) { g.fillStyle = hatch; hatch.setTransform(new DOMMatrix().scale(1 / k)); g.fill(part); } }
    if (THEMES[theme]?.zones) tintZones(p, path, theme, q.up.band);
    g.fillStyle = grain; g.fill(path);
    if (!THEMES[theme]?.zones && (close || (p.full[2] - p.full[0]) * k > 60)) {   // darker wash just inside the border, as if tinted by hand
      g.save(); g.clip(path); g.lineWidth = (up ? 26 : 13) / k; g.strokeStyle = css(tone(p.units[0]).map(v => v * .8), .38); g.stroke(path); g.restore();
    }
    if (up) { g.lineWidth = .9 / k; g.strokeStyle = css(tone(p.units[0]).map(v => v * .62), .55); } else { g.lineWidth = (close ? 1.3 : .8) / k; g.strokeStyle = INK; }
    g.stroke(path);
  };
  for (const p of seen) if (!lifts.includes(p)) { paint(p); if (tired(p)) yield; }
  if (theme === 'physical') physical(k, q.up.spot);
  for (const lift of lifts) { g.save(); g.shadowColor = '#17424d99'; g.shadowBlur = 18 * dpr; g.shadowOffsetY = 9 * dpr; g.fillStyle = '#fff'; g.fill(lift.hiP); g.restore(); paint(lift, true); if (theme === 'physical') { g.save(); g.clip(lift.hiP); physical(k, q.up.spot); g.restore(); } }
  if (theme === 'tectonics') plateMap(k, q);
  if (theme === 'quakes' || (theme === 'tectonics' && q.up.shakes)) { g.save(); if (theme === 'tectonics') { g.beginPath(); g.rect(WORLD[0], WORLD[1], WORLD[2] - WORLD[0], WORLD[3] - WORLD[1]); g.clip(); } shocks(k, q); g.restore(); }
  if (q.up?.lines) globeLines(k);
  const s = Math.max(6, Math.min(26, 900 * k)) * (W < 700 ? .75 : 1);
  g.strokeStyle = INK; g.lineCap = 'round';
  for (const [kind, x, y] of theme ? [] : RELIEFS) { const [sx, sy] = scr(x, y); if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue; g.setTransform(dpr, 0, 0, dpr, dpr * sx, dpr * sy); g.lineWidth = Math.max(.7, s / 14); relief[kind](g, s); }
  // the edges fade away, so that no square shows while the map moves; they lie outside the screen once it has landed
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; if (!q.plain) feather(g, W, H);
};
let grain; // soft watercolour mottling on the land
{ const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const X = rnd() * n, Y = rnd() * n, q = 14 + rnd() * 44; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const d = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, q); d.addColorStop(0, `rgba(150,110,70,${.05 + rnd() * .05})`); d.addColorStop(1, 'rgba(150,110,70,0)'); x.fillStyle = d; x.fillRect(0, 0, n, n); } }
  grain = g.createPattern(c, 'repeat'); grain.setTransform(new DOMMatrix().scale(60)); }

/* ---------- names, animals, ship and whale ---------- */
let targets = [], whale = null, spout = 0;
const text = (s, x, y, px, o = {}) => {
  a.font = `${o.it ? 'italic ' : ''}${o.bold ? '700 ' : ''}${px}px ${o.fell ? 'Fell,Georgia,serif' : 'Andika,sans-serif'}`; a.textAlign = 'center'; a.textBaseline = 'middle';
  if (o.halo) { a.lineWidth = Math.max(4, px / 4.5); a.strokeStyle = o.halo; a.lineJoin = 'round'; a.strokeText(s, x, y); }
  a.fillStyle = o.c || INK; a.fillText(s, x, y);
};
// Real animals, cut out of photographs with a paper edge. All of them cover about the same area, so none looks tiny.
const fit = (id, z) => { const [, , w, h] = cuts[id], f = Math.min(z / Math.sqrt(w * h), z * 1.35 / Math.max(w, h)); return [w * f, h * f]; };
const beast = (id, x, y, z) => { const [w, h] = fit(id, z); a.drawImage(herd, ...cuts[id], x - w / 2, y - h / 2, w, h); };
// An old sailing ship goes round the world the way the clippers did in the 1800s: down the Atlantic, past Africa and Australia, and home round Cape Horn
const hull = new Image(); hull.onload = () => dirty = true; hull.src = 'data/ship.webp';
const EDGE = 113000, VOYAGE = (() => {
  const l = [[-40, 40], [-33, 24], [-28, 4], [-22, -18], [-8, -36], [14, -43], [45, -40], [72, -33], [98, -36], [118, -43], [146, -50], [172, -54]].map(q => project(...q)), y = project(0, -52)[1];
  const m = [[-135, -60], [-100, -64], [-66, -60], [-48, -50], [-31, -34], [-27, -14], [-34, 8], [-52, 24], [-52, 35], [-40, 40]].map(q => project(...q)), out = []; let far = 0;
  for (const q of [[...l, [EDGE, y]], [[-EDGE, y], ...m]]) for (let i = 0; i < q.length - 1; i++) for (let j = 0; j < 20; j++) {
    const [a, b, c, d] = [q[i - 1] || q[i], q[i], q[i + 1], q[i + 2] || q[i + 1]], u = j / 20, [x, y] = [0, 1].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u ** 3));
    const o = out.at(-1), gone = o ? Math.hypot(x - o[0], y - o[1]) : 0; far += gone > EDGE ? 0 : gone; out.push([x, y, far]);
  }
  return out;
})();
let faces = 1;
const sail = (t, big) => {
  if (!hull.naturalWidth) return; const far = ((t + 24000) * 1.35) % VOYAGE.at(-1)[2], i = Math.max(1, VOYAGE.findIndex(q => q[2] > far)), [p, q] = [VOYAGE[i - 1], VOYAGE[i]], u = (far - p[2]) / (q[2] - p[2] || 1), jump = Math.abs(q[0] - p[0]) > EDGE;
  const [x, y] = jump ? scr(q[0], q[1]) : scr(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u), h = 92 * big, w = h * hull.naturalWidth / hull.naturalHeight, way = jump ? 1 : (q[0] - p[0]) / (q[2] - p[2] || 1);
  const want = way > .12 ? 1 : way < -.12 ? -1 : Math.sign(faces) || 1; faces = t ? faces + Math.max(-.14, Math.min(.14, want - faces)) : 1;   // it turns round like a paper cut-out
  const foot = h * .42; a.save(); a.translate(x, y + (t ? Math.sin(t / 800) * 1.5 : 0)); a.lineWidth = 1.6; a.strokeStyle = '#fff8e8'; a.lineCap = 'round';
  a.save(); a.translate(0, foot); a.rotate(t ? Math.sin(t / 1100) * .035 : 0); a.scale(faces, 1); a.drawImage(hull, -w / 2, -foot - h / 2, w, h); a.restore();
  for (const [n, d] of [[.52, 0], [.34, 5 * big]]) { a.beginPath(); a.ellipse(0, foot + d, w * n, 5 * big, 0, .15, Math.PI - .15); a.stroke(); } a.restore();
};
// Beside a big continent name an animal may move over, but it never leaves its own country
const AROUND = [[0, 0]]; for (const d of [30, 50, 70, 95]) for (let i = 0; i < 12; i++) AROUND.push([d * Math.sin(i * Math.PI / 6), d * Math.cos(i * Math.PI / 6)]);
const inside = (p, x, y) => probe.isPointInPath(p.loP, ...unscr(x, y));
const drawLife = t => {
  const k = W / cam.w; a.setTransform(dpr, 0, 0, dpr, 0, 0); a.clearRect(0, 0, W, H); targets = [];
  const edge = $('card').hidden || !roomy() ? W : $('card').offsetLeft, taken = [], big = Math.max(.8, Math.min(1.5, W / 1250));
  const free = (x, y, w, h) => { if (x < 14 || y < 14 || x + w > edge - 14 || y + h > H - 14) return false; for (const r of taken) if (x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]) return false; taken.push([x, y, w, h]); return true; };
  const small = Math.max(16, 17 * big);
  if (!here) for (const [s, x, y] of upper && !cont ? [] : SEANAMES) { const [sx, sy] = scr(x, y), px = Math.min(34, Math.max(W < 700 ? 11 : 17, 2100 * k)); if (sx > 90 && sx < edge - 90 && sy > 24 && sy < H - 24) text(s, sx, sy, px, { fell: 1, it: 1, c: '#1f5f6b' }); }
  if (!cont && !here && !upper && W > 600) {
    const still = calm.matches; sail(still ? 0 : t, big);
    const w = project(-118, -34), [wx, wy] = scr(...w), ws = 84 * big; whale = [wx, wy, ws];
    // a whale's tail stands out of the sea, and slaps down under the water when it is tapped
    const [ww, wh] = fit('WHA', ws), sea = wy + ws * .4, up = t < spout ? Math.sin((spout - t) / 1600 * Math.PI) : 0, low = wh * (.12 + up) + (still ? 0 : Math.sin(t / 1100) * 2);
    a.save(); a.beginPath(); a.rect(wx - ws, sea - ws * 2, ws * 2, ws * 2); a.clip(); beast('WHA', wx, sea - wh / 2 + low, ws); a.restore();
    a.lineWidth = 1.6; a.strokeStyle = '#fff8e8'; a.lineCap = 'round'; for (const [n, q] of [[.62, 0], [.4, 5 * big]]) { a.beginPath(); a.ellipse(wx, sea + q, ww * n, 5 * big, 0, .15, Math.PI - .15); a.stroke(); }
    const c = scr(...project(-100, -52)), rr = 34 * big; a.save(); a.translate(c[0], c[1]); a.lineWidth = 1.2; a.strokeStyle = INK;
    for (let i = 0; i < 8; i++) { const q = i % 2 ? .55 : 1; a.save(); a.rotate(i * Math.PI / 4); for (const [sd, f] of [[-1, '#fff8e8'], [1, i ? INK : '#b83a2e']]) { a.beginPath(); a.moveTo(0, 0); a.lineTo(sd * rr * .15, -rr * .24); a.lineTo(0, -rr * q); a.closePath(); a.fillStyle = f; a.fill(); a.stroke(); } a.restore(); }
    text('N', 0, -rr - 11, 17 * big, { fell: 1 }); a.restore();
  } else whale = null;
  if (quest) return clues(k, big);
  if (upper) return labels(k, big, free, taken, small);
  if (!cont && !here && mode === 'continents') for (const [id, c] of Object.entries(CONTINENTS)) {
    const [x, y] = scr(...c.at), px = Math.max(17, Math.min(44, W / 42)) * (id === 'eu' || id === 'oc' ? .85 : 1), two = c.name.split(' ');
    a.font = `${px}px Fell`; const w = Math.max(...two.map(s => a.measureText(s).width)); taken.push([x - w / 2, y - px * two.length / 2, w, px * two.length]);
    two.forEach((s, i) => text(s, x, y + (i - (two.length - 1) / 2) * px, px, { fell: 1, halo: '#fff8e8' }));
  }
  const active = p => here ? p.id === here : cont ? p.cont === cont : true;
  const zoomed = cont || here || mode === 'countries';
  // little countries get a round marker so that they can be seen and tapped
  if (zoomed && !here) for (const p of places) if (p.name && p.cont !== 'an' && (cont ? p.cont === cont : p.real) && p.id !== here) {
    const px = Math.max(p.box[2] - p.box[0], p.box[3] - p.box[1]) * k; if (px > 15) continue; const [x, y] = scr(...p.at); if (x < 0 || y < 0 || x > W || y > H) continue;
    const r = cont ? 7 * big : 3.5 * big; a.beginPath(); a.arc(x, y, r, 0, 7); a.fillStyle = css(wanted(p.units[0])); a.fill(); a.lineWidth = 1.8; a.strokeStyle = INK; a.stroke(); targets.push([x, y, cont ? 24 : 13, p, r + 3]);
  }
  const pages = (cont || here ? ORDER : STARS).map(id => byId[id]).filter(p => active(p));
  for (const p of places) p.shown = 0;
  for (const p of pages) {
    const px = Math.max(p.box[2] - p.box[0], p.box[3] - p.box[1]) * k, me = p.id === here; let [x, y] = scr(...p.at);
    const z = me ? Math.max(70, Math.min(170 * big, px * .34)) : (cont ? Math.max(50, Math.min(104 * big, 40 + px * .19)) : 62 * big * (W < 700 ? .6 : 1));
    const label = zoomed && (cont || px > 110), ls = me ? small * 1.7 : small;
    a.font = `700 ${ls}px Andika`; const lw = label ? a.measureText(p.name).width + 8 : 0, [zw, zh] = cuts[p.id] ? fit(p.id, z) : [0, 0], w = Math.max(zw, lw), h = zh + (label ? ls * 1.150 : 0);
    if (me) { text(p.name, x, y, ls * 1.3, { bold: 1, halo: '#fff8e8' }); taken.push([x - lw * .65, y - ls, lw * 1.3, ls * 2]); p.shown = 1; continue; } // the page beside the map shows the animal
    if (!zw) continue; // no good photo of this animal yet, so only the name is written
    { let ok = false; for (const [ox, oy] of cont ? [[0, 0], [0, -h * .5], [0, h * .5], [w * .5, 0], [-w * .5, 0]] : mode === 'continents' ? AROUND : [[0, 0]]) if ((cont || !ox && !oy || inside(p, x + ox, y + oy)) && free(x + ox - w / 2, y + oy - h / 2, w, h)) { x += ox; y += oy; ok = true; break; } if (!ok) { p.shown = 0; continue; } }
    beast(p.id, x, y - h / 2 + zh / 2, z);
    if (label) text(p.name, x, y + h / 2 - ls * .6, ls, { bold: 1, halo: '#fff8e8' });
    targets.push([x, y, Math.max(zw, zh) / 2, p, Math.min(zw, zh) * .3]);
    p.shown = label;
  }
  if (cont && !here && cont !== 'an') for (const p of [...places].sort((p, q) => !!PAGES[q.id] - !!PAGES[p.id])) if (p.cont === cont && p.name && !p.shown) {
    const [x, y] = scr(...p.at), px = (p.box[2] - p.box[0]) * k; a.font = `${small}px Andika`; const w = a.measureText(p.name).width;
    const tiny = Math.max(px, (p.box[3] - p.box[1]) * k) <= 15; if (!p.real || (!tiny && px < w * .55 && !PAGES[p.id])) continue;
    const at = tiny ? [x, y + small * 1.1] : [x, y]; if (free(at[0] - w / 2, at[1] - small * .6, w, small * 1.2)) { text(p.name, ...at, small, { halo: '#fff8e8cc' }); }
  }
};
// The animals on the map of the whole world
const STARS = ['CYP', 'USA', 'BRA', 'CHN', 'AUS', 'EGY', 'IND', 'CAN', 'KEN', 'RUS', 'GRL', 'ZAF', 'MDG', 'MEX', 'PER', 'ISL', 'ESP', 'SAU', 'JPN', 'IDN', 'SEN', 'FIN'];
// Which animals win when there is not room for all of them
const ORDER = ['CYP', 'USA', 'BRA', 'CHN', 'AUS', 'EGY', 'IND', 'CAN', 'TZA', 'RUS', 'GRL', 'ARG', 'MDG', 'NOR', 'ESP', 'GRC', 'JPN', 'SAU', 'IDN', 'NZL', 'MEX', 'ZAF', 'PER', 'GBR', 'ITA', 'FRA', 'DEU', 'KEN', 'NGA', 'MAR', 'THA', 'TUR', 'VNM', 'NLD', 'CRI', 'ECU', 'CHL', 'FJI', 'ISL', 'FIN', 'UKR', 'POL', 'COL', 'NAM', 'ETH', 'MNG', 'PNG', 'SWE', 'IRL', 'PRT', 'ROU', 'BGR', 'AUT', 'CHE', 'DNK', 'BEL', 'LBN', 'JOR', 'ARE', 'PHL', 'LKA', 'KOR', 'NPL', 'TUN', 'GHA', 'UGA', 'CUB', 'JAM', 'BOL', 'WSM', 'KAZ', 'DZA', 'COD', 'VEN', 'IRN', 'PAK', 'SYR', 'CMR', 'SEN', 'ZWE', 'GTM', 'URY', 'MYS', 'BGD', 'VUT', 'GEO', 'ARM', 'KHM', 'HUN', 'SRB', 'LTU', 'CZE', 'HRV', 'EST', 'ALB', 'MLT', 'SVN', 'PAN', 'ISR', 'PSE'];

/* ---------- the frame loop ---------- */
let lifeAt = 0, lastT = 0, choreAt = 0, choreFor = 0;
const loop = t => {
  requestAnimationFrame(loop); if (!ready || ACTS.on) return;
  const gap = t - lastT; lastT = t;
  if (flight) {
    const f = flight; if (!f.done) return; const q = Math.min(1, (f.done.currentTime ?? 0) / f.ms); cam = q >= 1 ? f.to : f.at(ease(q) * f.S); if (q > 0 && q < 1) f.gaps.push(gap);
    if (q >= 1 && f.fade && (f.fade.playState === 'finished' || f.fade.currentTime >= f.fade.effect.getComputedTiming().endTime)) { land(true); showLife(); }
  } else if (nudged) { if (dirty) { dirty = false; follow(); } if (!fingers.size && t - nudged > 180) settle(); }
  else if (stale) fly({ ...cam });
  else if (dirty || (!cont && !here && !upper && !calm.matches && t - lifeAt > (t < spout ? 30 : 110))) { dirty = false; lifeAt = t; drawLife(t); }
  else if (!fingers.size && t - rest > 900 && t - choreAt > choreFor * 2) { choreAt = t; chore(); requestAnimationFrame(() => choreFor = performance.now() - t); } // with rests, so that a tap is never kept waiting
};
const size = () => { const r = $('map').getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt([2.6e6, 1.5e6, 9e5][tier] / W / H)); drop(); globe.from = null; for (const c of [globe, front, back, life]) { const o = c === life ? 1 : OVER; c.width = W * dpr * o; c.height = H * dpr * o; } globe.view = null; if (ready) { land(); cam = target(); settle(); } };
const target = () => upper ? aim() : quest && quest.view && !quest.done ? quest.view() : here ? frame(grow(byId[here].box), quest ? .45 : .2) : cont ? frame(VIEWS[cont], .02) : frame(WORLD, 0);
const grow = b => { const min = 700, w = Math.max(min, b[2] - b[0]), h = Math.max(min * .7, b[3] - b[1]), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; return [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; };

/* ---------- going places ---------- */
const go = (c, id, origin) => {
  hush(); cont = c; here = id; if (upper && id !== '') upper.spot = ''; if (upper?.theme === 'biomes') upper.band = Object.keys(BIOMES).indexOf(upper.spot); if (!mode && c) mode = id ? 'countries' : 'continents';
  card(); list(); $('home').hidden = !c && !upper?.spot; $('about-place').hidden = true; document.body.classList.toggle('has-card', !$('card').hidden); if (upper) key();
  $('hint').hidden = !!c; if (!c) hint();
  recolour(); fly(target());
  const h = upper ? address() : id ? slug(byId[id].name) : c ? CONTINENTS[c].slug : ''; try { if (location.hash.slice(1) !== h) location.hash = h; } catch {}
};
let shutting = false;
// The page can be put away to leave the whole map clear, and brought back. Choosing any place opens it again.
const page = open => {
  const at = cont + here, el = $('card');
  if (!open && !calm.matches && !shutting) { shutting = true; const f = el.animate([{ transform: 'none', opacity: 1 }, { transform: 'perspective(1600px) rotateX(-70deg)', opacity: 0 }], { duration: 230, easing: 'ease-in' }); f.onfinish = () => { if (at === cont + here) page(false); shutting = false; }; return; }
  hush(); if (open && el.hidden && !calm.matches) dressCard(true); el.hidden = !open; $('about-place').hidden = open; $('about-place').textContent = `About ${upper?.spot ? spotOf(upper.spot)[1][0] : here ? byId[here].name : CONTINENTS[cont].name}`;
  document.body.classList.toggle('has-card', open); fly(target()); (open ? $('card') : $('about-place')).focus({ preventScroll: true });
};
const visit = id => go(byId[id].id === 'RUS' && cont === 'as' ? 'as' : byId[id].cont, id);
const light = m => { mode = m; if (cont || here) go('', ''); else { recolour(); list(); hint(); } };
const hint = () => { if (upper) { $('hint').hidden = true; return; } $('hint').textContent = mode === 'continents' ? 'Tap a continent' : mode === 'countries' ? 'Tap a country' : 'Tap Continents or Countries to colour the map'; };

/* ---------- the red cover ---------- */
const shape = id => { const b = id === 'an' ? [-90000, 40000, 90000, 58000] : id === 'oc' ? box(112, -48, 180, 0) : id === 'na' ? [-92000, -56000, -20000, -10000] : id === 'as' ? box(26, -11, 175, 78) : VIEWS[id], z = Math.max(b[2] - b[0], (b[3] - b[1]) * 1.150);
  return `<svg viewBox="${(b[0] + b[2]) / 2 - z / 2} ${(b[1] + b[3]) / 2 - z / 2.3} ${z} ${z / 1.150}" aria-hidden="true"><path d="${units.filter(u => u.cont === id).map(u => u.lo).join('')}" fill="${CONTINENTS[id].colour}" stroke="${id === 'an' ? INK : CONTINENTS[id].colour}" stroke-width="${z / 90}"/></svg>`; };
const flag = p => { const i = codes.indexOf(p.a2); return i < 0 ? '' : `<span class="flag" style="background-position:${i % 16 / 15 * 100}% ${(i / 16 | 0) / (Math.ceil(codes.length / 16) - 1) * 100}%"></span>`; };
const byName = Object.keys(CONTINENTS).sort((x, y) => CONTINENTS[x].name.localeCompare(CONTINENTS[y].name));
let listed = '';
const list = () => {
  if (upper) return ranking();
  $('mode-continents').setAttribute('aria-pressed', mode === 'continents'); $('mode-countries').setAttribute('aria-pressed', mode === 'countries');
  if (listed !== mode) {
    listed = mode;
    $('list').innerHTML = mode === 'continents' ? byName.map(id => `<button data-c="${id}">${shape(id)}${CONTINENTS[id].name}</button>`).join('')
      : mode === 'countries' ? byName.filter(c => c !== 'an').map(c => `<h3>${CONTINENTS[c].name}</h3>` + places.filter(p => p.cont === c && PAGES[p.id]).map(p => `<button data-p="${p.id}">${flag(p)}${esc(p.name)}</button>`).join('')).join('') : '';
  }
  for (const b of $('list').querySelectorAll('button')) { const on = b.dataset.c ? b.dataset.c === cont : b.dataset.p === here; b.setAttribute('aria-current', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
};

/* ---------- activities (js/activities.js) ---------- */
const act = (k, from) => {
  ACTS.set({ box: plates.world.box, colours: Object.fromEntries(Object.entries(CONTINENTS).map(([c, v]) => [c, v.colour])), get coast() { return units.map(u => u.lo).join(''); }, figures: U ? U.land : {}, order: ORDER.filter(i => PAGES[i]), name: i => byId[i]?.name, the, flag: i => flag(byId[i]),
    show: (i, m) => show(i, m, 'renew'), hush, say: s => { speech = s; read(); }, closed: () => { lastT = performance.now(); dirty = true; } }, !!upper);
  k ? ACTS.open(k, from) : ACTS.menu();
};
const invite = (k, words, from = '') => `<button data-act="${k}" data-from="${from}" class="wide">${words}</button>`;
const invites = id => id === 'KEN' ? invite('life', 'Everyday life in Kenya') + invite('giraffe', 'Feed the giraffe') : id === 'CYP' ? invite('rock', 'Explore Aphrodite’s Rock') : '';

/* ---------- the page that slides in ---------- */
const people = n => { if (n < 50) return 'Hardly anyone'; const r = v => v < 10 ? Math.round(v) : Math.round(v / (v < 100 ? 1 : 10)) * (v < 100 ? 1 : 10);
  if (n >= 9.500e5) { const v = r(n / 1e6); return `About ${v} million`; } return n >= 1000 ? `About ${r(n / 1000)} thousand` : `About ${Math.round(n / 100) * 100 || Math.round(n / 10) * 10}`; };
const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const facts = rows => `<dl class="facts">${rows.filter(r => r[1]).map(([t, d]) => `<div><dt>${t}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`;
const plate = (kind, name, img, say) => `<button class="plate" data-look="${img}" data-name="${esc(name)}" data-say="${esc(say)}"><img src="${art(img)}" alt="${esc(name)}">${kind ? `<i>${kind}</i>` : ''}<b>${esc(name)}</b><small>${esc(say)}</small></button>`;
let speech = '';
const card = () => {
  if (upper) return study();
  const el = $('card'), fresh = el.hidden || el.classList.contains('blank'); if (!cont) { el.hidden = true; $('fold').hidden = true; return; }
  const c = CONTINENTS[cont], top = back => `<div class="top"><button data-back>${back}</button>${'speechSynthesis' in window ? '<button data-read>Read to me</button>' : ''}<button data-shut aria-label="Close this page"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div>`;
  if (here) {
    const p = byId[here], q = PAGES[here], n = q ? q[0] : people(p.pop), lang = q ? q[1] : and(p.lang) + (p.more ? ' and more' : '');
    const note = NOTES[here] || (p.of ? `Part of: ${p.of}` : `In ${c.name}`);
    const shots = q && PHOTOS[here], info = facts([['People', p.pop || q ? n : ''], ['Language', lang], ['Capital city', CAPITALS[here] ?? p.cap]]);
    if (shots) {
      const words = { place: ['Famous place', q[4][0], 'place-' + here, q[4][1]], animal: ['Animal', ...q[2]], food: ['Food', ...q[3]] };
      const [lead, ...rest] = Object.keys(shots).filter(k => words[k]).map(k => { const w = [...words[k]]; if (shots[k]) w[2] = `photos/${here}-${k}.jpg`; return plate(...w); });
      el.innerHTML = top(`Back to ${c.name}`) + `<div class="title">${flag(p)}<div><h2>${esc(p.name)}</h2><p>${esc(note)}</p></div></div><div class="story${shots.tall ? ' tall' : ''}"><div class="lead">${lead}</div>${info}<div class="rest">${rest.join('')}</div></div>${invites(here)}`;
    } else el.innerHTML = top(`Back to ${c.name}`) + `<div class="title">${flag(p)}<div><h2>${esc(p.name)}</h2><p>${esc(note)}</p></div></div>` + info +
      (q ? plate('Famous place', q[4][0], 'place-' + here, q[4][1]) + `<div class="pair">${plate('Animal', ...q[2])}${plate('Food', ...q[3])}</div>` : '') + (q ? '' : '<p class="say">The pictures for this country are still being drawn.</p>');
    speech = q ? `${p.name}. ${q[4][0]}. ${q[4][1]} ${q[2][0]}. ${q[2][2]} ${q[3][0]}. ${q[3][2]} ${n} people live here. People speak ${q[1]}.` : `${p.name}. ${p.pop ? n + ' people live here.' : ''} ${lang ? `People speak ${lang}.` : ''} ${(CAPITALS[here] ?? p.cap) ? `The capital city is ${CAPITALS[here] ?? p.cap}.` : ''}`;
  } else {
    const mine = places.filter(p => p.cont === cont && p.name && cont !== 'an'), chips = l => `<div class="names">${l.map(p => `<button data-p="${p.id}"${PAGES[p.id] ? ' class="pic"' : ''}>${flag(p)}${esc(p.name)}</button>`).join('')}</div>`;
    const A = mine.filter(p => PAGES[p.id]), B = mine.filter(p => !PAGES[p.id] && p.real), C = mine.filter(p => !PAGES[p.id] && !p.real);
    el.innerHTML = top('Whole world') + `<div class="title"><div><h2>${c.name}</h2><p>${c.count}</p></div></div><p class="say">${c.say}</p>` +
      (cont === 'an' ? plate('Famous place', 'A science station', 'place-ATA', 'Scientists live here for a few months at a time. Some stay all winter!') + `<div class="pair">${plate('Animal', 'Penguin', '1f427', 'Penguins cannot fly, but they are great swimmers.')}${plate('Animal', 'Seal', '1f9ad', 'Thick fat keeps seals warm in the icy sea.')}</div>`
        : (c.big ? facts([['Biggest', c.big]]) : '') + '<h3>Countries with pictures</h3>' + chips(A) + '<h3>More countries</h3>' + chips(B) + (C.length ? '<h3>Islands and other places</h3>' + chips(C) : ''));
    speech = `${c.name}. ${c.count}. ${c.say}`;
  }
  if (!calm.matches) dressCard(fresh); el.hidden = false; el.scrollTop = 0;
};
// While the map flies the page waits: unseen if it is new, or as a blank sheet if it was already open. Its photographs load meanwhile.
let pictures = null;
const dressCard = fresh => { const el = $('card'); el.classList.add(fresh ? 'blank' : 'wait'); $('fold').hidden = true; pictures = Promise.race([Promise.all([...el.querySelectorAll('.lead img, .plate img')].slice(0, 1).map(i => i.decode().catch(() => {}))), new Promise(ok => setTimeout(ok, 900))]); };
const unfold = async () => {
  const el = $('card'), mine = pictures, fold = $('fold'); if (el.hidden || !mine) return;
  await mine; if (pictures !== mine || el.hidden || flight) return; pictures = null; rest = performance.now() + 700;
  const ink = () => { el.classList.remove('blank', 'wait'); fold.hidden = true; [...el.children].flatMap(c => c.classList.contains('story') ? [...c.children] : [c]).slice(0, 7).forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 55, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.3,1)' })); };
  if (!el.classList.contains('blank')) return ink();
  // three leaves of paper open one after the other, like a folded map
  Object.assign(fold.style, { left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', height: el.offsetHeight + 'px' }); fold.hidden = false;
  const [one, two, three] = fold.querySelectorAll('i'), o = { fill: 'both', easing: 'cubic-bezier(.3,.6,.3,1)' };
  one.animate([{ opacity: 0, transform: 'translateX(40px) rotate(2deg)' }, { opacity: 1, transform: 'none' }], { ...o, duration: 220 });
  two.animate([{ transform: 'rotateX(-179deg)' }, { transform: 'none' }], { ...o, duration: 300, delay: 170 });
  three.animate([{ transform: 'rotateX(179deg)' }, { transform: 'none' }], { ...o, duration: 300, delay: 370 }).onfinish = () => { if (!fold.hidden && !el.hidden && !pictures) ink(); };
};
const hush = () => { try { speechSynthesis.cancel(); } catch {} };
const read = () => { hush(); try { const u = new SpeechSynthesisUtterance(speech); u.lang = 'en-GB'; u.rate = .85; const v = speechSynthesis.getVoices().find(v => /en.GB/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch {} };

/* ---------- touch, mouse and keys ---------- */
const hit = (x, y) => {
  let best = null, bd = 1e9; const w = unscr(x, y); let on;
  for (const u of units) if (u.p.full[0] <= w[0] && u.p.full[2] >= w[0] && u.p.full[1] <= w[1] && u.p.full[3] >= w[1] && probe.isPointInPath(u.hiP, ...w)) { on = { p: u.p, c: u.cont }; break; }
  // A little country's dot reaches further over the sea than over a neighbour, so Liechtenstein cannot take Switzerland's taps
  for (const [tx, ty, r, p, dot] of targets) { const d = Math.hypot(x - tx, y - ty); if (d < (on && dot ? dot : r) && d < bd) { bd = d; best = p; } }
  return best ? { p: best, c: best.cont } : on;
};
const tap = (x, y) => {
  if (!calm.matches) { const o = $('ripple'); o.style.left = x + 'px'; o.style.top = y + 'px'; o.animate([{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 480, easing: 'ease-out' }); } // the tap is answered at once
  if (whale && Math.hypot(x - whale[0], y - whale[1]) < whale[2] * .6) { spout = performance.now() + 1600; return; }
  if (quest) return guess(x, y);
  if (upper) return pick(x, y);
  const h = hit(x, y); if (!h) return; const o = unscr(x, y);
  if (h.c === 'an') return go('an', '', o);
  if (!cont && mode !== 'countries') return go(h.c, '', o);
  if (cont && !here && h.c !== cont && h.p.cont !== cont) return go(h.c, '', o);
  if (h.p.name) go(cont === h.c ? cont : h.p.cont, h.p.id, o);
};
const zoom = (f, x = W / 2, y = H / 2) => { const p = unscr(x, y), w = Math.max(900, Math.min(260000, cam.w * f)), r = w / cam.w; return { x: p[0] + (cam.x - p[0]) * r, y: p[1] + (cam.y - p[1]) * r, w }; };
const clampCam = () => { cam.x = Math.max(-110000, Math.min(110000, cam.x)); cam.y = Math.max(-60000, Math.min(60000, cam.y)); };
const fingers = new Map(), touch = $('sheet'); let moved = 0, pinched = false, start = [0, 0];
const spot = e => { const r = touch.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const steer = () => { drop(); if (flight) land(); clampCam(); $('home').hidden = false; nudged = performance.now(); dirty = true; };
touch.addEventListener('pointerdown', e => { touch.setPointerCapture(e.pointerId); fingers.set(e.pointerId, spot(e)); if (fingers.size === 1) { moved = 0; pinched = false; start = spot(e); } else pinched = true; rest = performance.now(); });
touch.addEventListener('pointermove', e => {
  const was = fingers.get(e.pointerId); if (!was) return; const now = spot(e), k = W / cam.w;
  moved = Math.max(moved, Math.hypot(now[0] - start[0], now[1] - start[1])); if (moved < 14 && !pinched) return; // a finger that trembles is still a tap
  if (flight) land();
  if (fingers.size === 2) { const o = [...fingers].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(was[0] - o[0], was[1] - o[1]), d1 = Math.hypot(now[0] - o[0], now[1] - o[1]); if (d1 > 5) cam = zoom(d0 / d1, (now[0] + o[0]) / 2, (now[1] + o[1]) / 2); }
  else if (fingers.size === 1) { cam = { ...cam, x: cam.x - (now[0] - was[0]) / k, y: cam.y - (now[1] - was[1]) / k }; }
  steer(); fingers.set(e.pointerId, now);
});
const up = e => { if (!fingers.delete(e.pointerId)) return; if (e.type === 'pointerup' && !fingers.size && moved < 14 && !pinched) tap(...spot(e)); };
touch.addEventListener('pointerup', up); touch.addEventListener('pointercancel', up);
touch.addEventListener('wheel', e => { e.preventDefault(); if (flight) land(); cam = zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004), ...spot(e)); steer(); }, { passive: false });
$('in').onclick = () => fly(zoom(.55)); $('out').onclick = () => fly(zoom(1.8));
$('home').onclick = () => { if (!quest) return go('', ''); $('home').hidden = true; fly(target()); }; $('about-place').onclick = () => page(true);
$('home').addEventListener('click', () => { if (upper) { upper.zone = ''; upper.pair = ''; upper.picking = false; upper.spot = ''; } }, true);
$('mode-continents').onclick = () => light('continents'); $('mode-countries').onclick = () => light('countries');
$('list').onclick = e => { const b = e.target.closest('button'); if (b && upper) b.dataset.s ? showSpot(b.dataset.s) : choosePlace(b.dataset.p); else if (b) b.dataset.c ? go(b.dataset.c, '') : visit(b.dataset.p); };
let last = '';
$('surprise').onclick = () => { const l = ORDER.filter(i => i !== here && i !== last), id = l[Math.random() * l.length | 0]; last = id; mode = 'countries'; visit(id); };
$('card').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act) return act(b.dataset.act, b.dataset.from);
  if (upper && cardTap(b)) return;
  if ('back' in b.dataset) here ? go(cont, '') : go('', ''); else if ('shut' in b.dataset) page(false); else if ('read' in b.dataset) read(); else if (b.dataset.p) visit(b.dataset.p);
  else if (b.dataset.look) { $('look-img').src = art(b.dataset.look); $('look-img').alt = $('look-name').textContent = b.dataset.name; $('look-text').textContent = b.dataset.say; $('look').classList.toggle('scene', b.dataset.look.startsWith('place-')); $('look').classList.toggle('photo', b.dataset.look.startsWith('photos/')); $('look').showModal(); }
};
$('credits').onclick = () => { $('speed').textContent = `Speed check: ${pace ? Math.round(pace) + ' pictures a second' : 'zoom once, then look again'}. Screen ${innerWidth} × ${innerHeight}, scale ${devicePixelRatio}, level ${tier + 1}.`; $('about').showModal(); }; $('about').onclick = () => $('about').close();
$('look').onclick = e => { if (e.target === $('look') || e.target === $('look-close')) $('look').close(); };
addEventListener('keydown', e => { if (ACTS.on) return; if (e.key === 'Escape' && quest && !$('play').open) return stop(); if (e.key === 'Escape' && !quest && !$('play').open && !$('look').open && !$('about').open && !$('explain').open && (cont || upper?.spot)) upper ? back4() : here ? go(cont, '') : go('', ''); });
if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); document.addEventListener('fullscreenchange', () => $('full').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'); }
const fromHash = () => { const [t, h = ''] = /\//.test(location.hash) || slugs[location.hash.slice(1)] ? location.hash.slice(1).split('/') : ['', location.hash.slice(1)]; wish = slugs[t] || ''; { const m = (KINDSOF[wish]) && h.match(/^(\w+)-(\w+)$/), s = m && SPOTS.find(s => s.id === m[2] && s.kind === m[1]); spotWish = s && KINDSOF[wish].includes(s.kind) ? m[2] : wish === 'biomes' && BIOMES[h] ? h : ''; } const c = Object.keys(CONTINENTS).find(i => CONTINENTS[i].slug === h), p = places.find(p => p.name && slug(p.name) === h); return c ? [c, ''] : p ? [p.cont, p.id] : ['', '']; };
addEventListener('hashchange', () => { if (upper && location.hash.slice(1) === address()) return; if (!ready || (quest && !location.hash.slice(1))) return; if (quest) { leave(); here = '?'; } const [c, i] = fromHash(); if (wish) return enter(wish, c, i, spotWish); if (upper) { exit(); return go(c, i); } if (i !== here || (!i && c !== cont)) go(c, i); });

/* ---------- can you find…? ---------- */
// Five things to find. There is no clock and no losing: a wrong tap says what was tapped, and after two a ring closes in.
const GAMES = { continents: 'Continents', countries: 'Countries', animals: 'Animals' }, ROUNDS = 5, asked = {};
const the = n => (/^(United |Netherlands|Philippines|Bahamas|Maldives|Comoros|Seychelles|Gambia|DR Congo|Republic|Central African|Dominican R)|Islands$/.test(n) ? 'the ' : '') + n;
const cutout = id => { const [x, y, w, h] = cuts[id], s = pics['cut-' + id] ||= (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(herd, x, y, w, h, 0, 0, w, h); return c.toDataURL(); })(); return `<img src="${s}" alt="">`; };
const token = (kind, id) => kind === 'continents' ? shape(id) : kind === 'countries' ? flag(byId[id]) : cutout(id);
const homeOf = id => quest.kind === 'continents' ? id : byId[id].cont;
const nameOf = (kind, id) => kind === 'countries' ? byId[id].name : kind === 'animals' ? HOMES[id][0] : CONTINENTS[id].name;
const span = p => Math.min(p.box[2] - p.box[0], p.box[3] - p.box[1]);
// The map flies closer for a small country, so that it is an easy size to tap. The answer is put off to one side, with the rest of its continent filling the view.
const nearer = (id, u, v) => { const p = byId[id], f = frame(VIEWS[p.cont], .02), big = W < 700 ? 44 : 84, z = Math.min(1, Math.max(.3, span(p) * W / f.w / big)), top = $('quest').offsetHeight + 60, w = f.w * z, h = w * H / W, m = Math.min(1, top / H + .12);
  const x = p.at[0] + Math.sign(f.x - p.at[0]) * Math.abs(u) * w * .26, y = p.at[1] + Math.sign(f.y - p.at[1]) * Math.abs(v) * h * .16 - (m - .15) * h * .25; return z < 1 ? { x, y, w } : f; };
const pool = kind => {
  if (kind === 'continents') return Object.keys(CONTINENTS); if (kind === 'animals') return Object.keys(HOMES);
  // well-known countries that are easily seen and tapped once the map has flown to their continent
  return ORDER.slice(0, 64).filter(id => { const p = byId[id], v = frame(VIEWS[p.cont], .02), k = W / v.w, x = (p.at[0] - v.x) * k, y = (p.at[1] - v.y) * k;
    return id !== 'RUS' && Math.abs(x) < W / 2 - 40 && Math.abs(y) < H / 2 - 40 && (id === 'CYP' || span(p) * k > (W < 700 ? 12 : 22)); });
};
const deal = kind => {                     // nothing comes round again until the rest have had a turn, and one continent never fills a game
  const all = pool(kind), old = asked[kind] ||= []; const l = all.map(id => [old.indexOf(id), Math.random(), id]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(r => r[2]), out = [], n = {};
  for (const id of l) { const c = kind === 'continents' ? id : byId[id].cont; if (out.length < ROUNDS && (n[c] || 0) < 2) { n[c] = (n[c] || 0) + 1; out.push(id); } }
  asked[kind] = old.filter(i => !out.includes(i)).concat(out); return out;
};
const choose = () => {
  hush(); $('play').innerHTML = `<h2>Can you find…?</h2><p>Pick what to look for on the map.</p><div class="games">${Object.entries({ continents: 'af', countries: 'CYP', animals: 'KEN' }).map(([k, id]) => `<button data-game="${k}"><span>${token(k, id)}</span>${GAMES[k]}</button>`).join('')}</div><button data-bye>Back to the map</button>`;
  $('play').showModal();
};
const begin = kind => {
  if ($('play').open) $('play').close(); go('', ''); quest = { kind, at: -1, got: [] }; mode = kind === 'countries' ? 'countries' : 'continents';
  document.body.classList.add('playing'); for (const i of ['stop', 'stamps', 'quest']) $(i).hidden = false; for (const i of ['hint', 'about-place']) $(i).hidden = true; $('home').textContent = 'Reset the map';
  quest.ids = deal(kind); ask();
};
const say = (line, more = '', next = '') => {
  const { kind, id } = quest; speech = `${line} ${more}`;
  $('quest').innerHTML = `<div class="clue">${kind === 'continents' ? '' : token(kind, id)}</div><div class="words" role="status"><b>${esc(line)}</b>${more ? `<span>${esc(more)}</span>` : ''}</div><div class="do">${'speechSynthesis' in window ? '<button data-read>Read to me</button>' : ''}${next ? `<button data-next class="gold">${next}</button>` : '<button data-show>Show us</button>'}</div>`;
};
const stamps = () => { $('stamps').innerHTML = `<h3>${GAMES[quest.kind]}</h3><ol>${quest.ids.map((id, i) => `<li class="${i in quest.got ? quest.got[i] ? 'got' : 'seen' : i === quest.at ? 'now' : ''}">${i in quest.got ? token(quest.kind, id) + `<span>${esc(nameOf(quest.kind, id))}</span>` : `<span>${i + 1}</span>`}</li>`).join('')}</ol>`; };
const ask = () => {
  const q = quest; hush(); q.at++; q.id = q.ids[q.at]; q.wrong = 0; q.done = false; q.miss = null; $('stamp').hidden = true; $('home').hidden = true;
  cont = q.kind === 'countries' ? homeOf(q.id) : ''; here = ''; { const u = Math.random() * 2 - 1, v = Math.random() * 2 - 1; q.view = cont && (() => nearer(q.id, u, v)); }
  if (q.kind === 'countries') say(`Can you find ${the(byId[q.id].name)}?`, `Look in ${CONTINENTS[cont].name}.`); else if (q.kind === 'animals') say(`Which continent do ${HOMES[q.id][0]} come from?`, 'Tap it on the map.'); else say(`Can you find ${CONTINENTS[q.id].name}?`, 'Tap it on the map.');
  stamps(); recolour(); fly(target());
};
const guess = (x, y) => {
  const q = quest; if (q.done) return; const h = hit(x, y), goal = homeOf(q.id);
  if (q.kind === 'countries') {
    const p = byId[q.id], r = Math.hypot(...scr(...p.at).map((v, i) => v - [x, y][i])), close = r < 34 && (!h || h.p === p || span(p) * W / cam.w < 60); // a small country does not need a perfect aim
    if (close || (h && h.p === p)) return found(true); if (!h || !h.p.name) return;
    // a finger that lands on a tiny neighbour, such as Liechtenstein, while touching the right country is right
    if (span(h.p) * W / cam.w < 14) for (let i = 0; i < 8; i++) if (hit(x + 14 * Math.cos(i * Math.PI / 4), y + 14 * Math.sin(i * Math.PI / 4))?.p === p) return found(true);
    q.miss = [h.p.name, ...unscr(x, y)];
  } else { if (!h) return; if (h.c === goal) return found(true); q.miss = [CONTINENTS[h.c].name, ...unscr(x, y)]; }
  q.wrong++; dirty = true; hush(); const more = q.kind === 'countries' ? the(byId[q.id].name) : q.kind === 'animals' ? 'their home' : CONTINENTS[q.id].name;
  say(`That’s ${the(q.miss[0])}.`, q.wrong > 1 ? `Look inside the red ring to find ${more}.` : `Good try! Keep looking for ${more}.`);
};
const found = yes => {
  const q = quest, c = homeOf(q.id), last = q.at === ROUNDS - 1; hush(); q.done = true; q.miss = null; q.got[q.at] = yes; cont = c; here = q.kind === 'countries' ? q.id : ''; $('home').hidden = true;
  const next = last ? 'See your stamps' : 'Next one';
  if (q.kind === 'animals') { const n = HOMES[q.id][0]; say(`${yes ? 'Yes! ' : ''}${n[0].toUpperCase() + n.slice(1)} come from ${CONTINENTS[c].name}.`, HOMES[q.id][1], next); }
  else say(yes ? `Yes! You found ${the(nameOf(q.kind, q.id))}.` : `Here is ${the(nameOf(q.kind, q.id))}.`, '', next);
  stamps(); $('stamp').hidden = !yes; recolour(); fly(target()); $('quest').querySelector('[data-next]').focus({ preventScroll: true });
};
// The last page of a game is an open passport, with a stamp of its own shape and ink for each place
const INKS = ['#1f4e79', '#a3282d', '#2f6b3f', '#5b3a7d', '#8a4b12'];
const inked = (id, ink) => { const [x, y, w, h] = cuts[id], c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.drawImage(herd, x, y, w, h, 0, 0, w, h);
  const m = q.getImageData(0, 0, w, h), d = m.data, [R, G, B] = [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16)); for (let i = 0; i < d.length; i += 4) { const v = 1 - (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; d[i + 3] *= Math.max(0, Math.min(1, (v - .12) * 1.5)); d[i] = R; d[i + 1] = G; d[i + 2] = B; }
  q.putImageData(m, 0, 0); return c.toDataURL(); };
const visa = (kind, id, i, yes) => {
  const ink = INKS[i], name = (kind === 'animals' ? PAGES[id][2][0] : nameOf(kind, id)).toUpperCase(), day = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
  const word = !yes ? 'SEEN' : kind === 'animals' ? 'SPOTTED' : 'ARRIVED', size = (w, most) => Math.min(most, w / name.length / .66);
  const at = (x, y, w, h) => { const p = `x="${x}" y="${y}" width="${w}" height="${h}"`; if (kind === 'animals') return `<image ${p} href="${inked(id, ink)}"/>`; if (kind === 'continents') return shape(id).replace('<svg', `<svg ${p}`);
    const q = byId[id], b = q.box, m = Math.max(b[2] - b[0], b[3] - b[1]) * .04; return `<svg ${p} viewBox="${b[0] - m} ${b[1] - m} ${b[2] - b[0] + 2 * m} ${b[3] - b[1] + 2 * m}"><path d="${q.hi.length < 9000 ? q.hi : q.lo}"/></svg>`; };
  const line = (s, x, y, px, bold) => `<text x="${x}" y="${y}" font-size="${px}"${bold ? ' font-weight="700"' : ''}>${esc(s)}</text>`;
  const box = 'fill="none" stroke="currentColor"';
  const art = [
    `<g filter="url(#worn)"><circle cx="120" cy="100" r="92" ${box} stroke-width="5"/><circle cx="120" cy="100" r="83" ${box} stroke-width="1.5"/></g>${line(word, 120, 42, 15)}${at(75, 47, 90, 56)}${line(name, 120, 130, size(148, 28), 1)}${line(day, 120, 154, 15)}`,
    `<g filter="url(#worn)"><rect x="7" y="30" width="226" height="140" rx="10" ${box} stroke-width="5"/><path d="M8 64H232M8 138H232" ${box} stroke-width="2"/></g>${line(name, 120, 56, size(200, 25), 1)}${at(18, 70, 96, 62)}${line(word, 172, 98, 20, 1)}${line('OUR ATLAS', 172, 122, 14)}${line(day, 120, 160, 17)}`,
    `<g filter="url(#worn)"><ellipse cx="120" cy="100" rx="114" ry="80" ${box} stroke-width="5"/><ellipse cx="120" cy="100" rx="105" ry="71" ${box} stroke-width="1.5" stroke-dasharray="5 4"/></g>${line(word, 120, 51, 15)}${at(75, 55, 90, 50)}${line(name, 120, 130, size(172, 28), 1)}${line(day, 120, 152, 14)}`,
    `<g filter="url(#worn)"><path d="M62 12H178L232 100L178 188H62L8 100Z" ${box} stroke-width="5" stroke-linejoin="round"/><path d="M67 21H173L221 100L173 179H67L19 100Z" ${box} stroke-width="1.5"/></g>${line(word, 120, 41, 15)}${at(75, 46, 90, 50)}${line(name, 120, 123, size(172, 28), 1)}${line(day, 120, 150, 15)}`,
    `<g filter="url(#worn)"><path d="M26 24H214A18 18 0 0 0 232 42V158A18 18 0 0 0 214 176H26A18 18 0 0 0 8 158V42A18 18 0 0 0 26 24Z" ${box} stroke-width="5"/><path d="M128 40V126M20 134H220" ${box} stroke-width="1.5"/></g>${at(20, 40, 100, 86)}${line(word, 176, 68, 17, 1)}${line(day.slice(0, 6), 176, 94, 19)}${line(day.slice(-4), 176, 118, 19)}${line(name, 120, 162, size(196, 27), 1)}`][i];
  return `<svg class="visa" viewBox="0 0 240 200" style="color:${ink}" aria-hidden="true">${art}</svg>`;
};
const finish = () => {
  const { kind, ids, got } = quest, n = got.filter(Boolean).length; stop();
  $('play').innerHTML = `<h2>${n === ROUNDS ? 'You found all five!' : n ? `You found ${['', 'one', 'two', 'three', 'four'][n]} out of five!` : 'Now you know five more places!'}</h2><p>Tap a stamp to read about it.</p><div class="haul">${ids.map((id, i) => `<button data-see="${id}" class="${got[i] ? 'got' : ''}" aria-label="${esc(kind === 'animals' ? PAGES[id][2][0] : nameOf(kind, id))}">${visa(kind, id, i, got[i])}${kind === 'countries' ? flag(byId[id]) : ''}</button>`).join('')}</div><button data-game="${kind}" class="gold">Play again</button><button data-choose>Pick another game</button><button data-whale>Call the whale</button><button data-bye>Back to the map</button>`;
  $('play').showModal();
};
const leave = () => { hush(); quest = null; document.body.classList.remove('playing'); for (const i of ['stop', 'stamps', 'quest', 'stamp']) $(i).hidden = true; $('home').textContent = 'Whole world'; dirty = true; };
const stop = () => { leave(); go('', ''); };
// What the map shows during a game: no names, until something has been tapped
const clues = (k, big) => {
  const q = quest, name = (s, x, y, px) => text(s, Math.max(110, Math.min(W - 110, x)), y, px, { bold: 1, halo: '#fff8e8' });
  if (q.done) {
    if (here) { const [x, y] = scr(...byId[here].at); name(byId[here].name, x, y, 38 * big); }
    else { const [x, y] = scr(...CONTINENTS[cont].at), px = Math.max(34, W / 22); text(CONTINENTS[cont].name, x, y, px, { fell: 1, halo: '#fff8e8' }); if (q.kind === 'animals') { const at = scr(...byId[q.id].at), z = 150 * big; const lift = Math.abs(at[1] - y) < z * .7 && Math.abs(at[0] - x) < z * 1.5 ? (at[1] < y ? y - z * .75 : y + z * .75) : at[1]; beast(q.id, at[0], lift, z); } }
    return;
  }
  if (q.wrong > 1) {
    const c = homeOf(q.id), b = q.kind === 'countries' ? byId[q.id].box : VIEWS[c], [x0, y0] = scr(b[0], b[1]), [x1, y1] = scr(b[2], b[3]), pad = q.kind === 'countries' ? 46 * big : 8;
    a.beginPath(); a.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + pad, (y1 - y0) / 2 + pad, 0, 0, 7); a.lineWidth = 11; a.strokeStyle = '#fff8e8'; a.stroke(); a.lineWidth = 6; a.strokeStyle = '#b83a2e'; a.stroke();
  }
  if (q.miss) { const [x, y] = scr(q.miss[1], q.miss[2]); name(q.miss[0], x, y, 26 * big); }
};
$('acts').onclick = () => act(); $('find').onclick = choose; $('stop').onclick = stop;
$('quest').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('read' in b.dataset) read(); else if ('show' in b.dataset) found(false); else if (quest.at === ROUNDS - 1) finish(); else ask(); };
$('play').onclick = e => {
  if (e.target === $('play')) return $('play').close(); const b = e.target.closest('button'); if (!b) return;
  if ('whale' in b.dataset) { $('play').close(); act('whale'); } else if (b.dataset.game) begin(b.dataset.game); else if ('choose' in b.dataset) { $('play').close(); choose(); } else { $('play').close(); const s = b.dataset.see; if (s) CONTINENTS[s] ? go(s, '') : (mode = 'countries', visit(s)); }
};

/* ---------- years 4 to 6 ----------
   Ten maps of the same world. Each colours the countries by a figure in data/upper.json, or shows the climate, the biomes, the
   mountains and rivers, the earthquakes or the tectonic plates. The words are in js/upper.js and js/earth.js. */
const slugs = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [t.slug, k])), late = {}; let wish = '', spotWish = '';
const NODATA = [222, 214, 198], LAND = [222, 230, 180];
for (const t of Object.values(THEMES)) if (t.ramp) t.rgb = t.ramp.map(rgb);
const hatch = (() => { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.strokeStyle = '#8a7c6a99'; x.lineWidth = 1.2; for (const o of [-8, 0, 8]) { x.beginPath(); x.moveTo(o - 1, 9); x.lineTo(o + 9, -1); x.stroke(); } return g.createPattern(c, 'repeat'); })();
const power = (id, src) => { const m = U.land[id]?.mix; return src === 'renew' ? U.land[id]?.energy?.[0] : m && +POWER[src][1].reduce((t, i) => t + m[i], 0).toFixed(1); };
const figure = (id, up = upper) => up.theme === 'energy' ? power(id, up.source || 'renew') : up.theme === 'make' ? id === 'ATA' ? undefined : U.make[up.good].share[id] ?? (up.good === 'factory' ? undefined : 0) : U.land[id]?.[up.theme]?.[0];
const bandOf = (id, up = upper) => { const v = figure(id, up), b = THEMES[up.theme].bands; if (v === undefined) return -1; let i = b.length - 1; while (i && v < b[i][1]) i--; return i; };
const shade = (u, up) => {
  const t = THEMES[up.theme]; if (KINDSOF[up.theme]) return u.p.cont === 'an' ? [240, 243, 238] : LAND; if (t.zones) return PAPER;
  const b = bandOf(u.p.id, up); return b < 0 ? NODATA : up.band >= 0 && up.band !== b ? PAPER : t.rgb[b];
};
// The climate and biome pictures are cut to each country's own coast. With one zone chosen, the others turn to paper.
const only = {}, tintZones = (p, path, theme, band) => {
  const chart = charts[theme]; if (!chart?.naturalWidth) return; let img = chart;
  if (band >= 0) img = only[theme + band] ||= (() => { const c = document.createElement('canvas'); c.width = chart.naturalWidth / 2; c.height = chart.naturalHeight / 2; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(chart, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), t = rgb(THEMES[theme].hues[band]); for (let i = 0; i < d.data.length; i += 4) if (Math.abs(d.data[i] - t[0]) + Math.abs(d.data[i + 1] - t[1]) + Math.abs(d.data[i + 2] - t[2]) > 12) d.data[i + 3] = 0; x.putImageData(d, 0, 0); return c; })();
  const [X0, Y0, X1, Y1] = U.climateBox, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, kx = iw / (X1 - X0), ky = ih / (Y1 - Y0), [x0, y0, x1, y1] = p.full;
  const sx = Math.max(0, Math.floor((x0 - X0) * kx) - 1), sy = Math.max(0, Math.floor((y0 - Y0) * ky) - 1), sw = Math.min(iw, Math.ceil((x1 - X0) * kx) + 1) - sx, sh = Math.min(ih, Math.ceil((y1 - Y0) * ky) + 1) - sy; if (sw < 1 || sh < 1) return;
  g.save(); g.clip(path); g.imageSmoothingQuality = 'medium'; g.drawImage(img, sx, sy, sw, sh, X0 + sx / kx, Y0 + sy / ky, sw / kx, sh / ky); g.restore();
};
// Every strong earthquake as a dot, the biggest on top. The list in data/upper.json is already in order of size.
const shocks = (k, q) => {
  const d = U.quakes, near = (q.cont || q.here ? 1.6 : 1) * (W < 700 ? .6 : 1), { sizes } = THEMES.quakes, paths = sizes.map(() => new Path2D());
  for (let i = 0; i < d.length; i += 3) { const b = d[i + 2] >= 80 ? 2 : d[i + 2] >= 70 ? 1 : 0; if (q.up.theme === 'quakes' && q.up.band >= 0 && q.up.band !== b) continue; const r = sizes[b][2] * near / k * (q.up.theme === 'quakes' ? 1 : .8); paths[b].moveTo(d[i] + r, d[i + 1]); paths[b].arc(d[i], d[i + 1], r, 0, 7); }
  sizes.forEach(([, c], b) => { g.lineWidth = (b ? 2.2 : 1.4) / k; g.strokeStyle = b ? '#fff8e8' : '#6b3a10'; g.stroke(paths[b]); g.fillStyle = c; g.fill(paths[b]); });
};
// The tectonic plates, from data/tectonics.json: a tint for each, the Ring of Fire if it is turned on, then the edges in the colour of their kind
let T4 = null;
const plateMap = (k, q) => {
  T4.paths ||= { shape: Object.fromEntries(Object.entries(T4.shapes).map(([i, d]) => [i, new Path2D(d)])), edge: Object.fromEntries(Object.entries(T4.edges).map(([i, d]) => [i, new Path2D(d)])), belt: RINGLINE.map(l => { const n = l.map(([x, y]) => project(x, y)), p = new Path2D(); p.moveTo(...n[0]); for (let i = 1; i < n.length - 1; i++) p.quadraticCurveTo(...n[i], (n[i][0] + n[i + 1][0]) / 2, (n[i][1] + n[i + 1][1]) / 2); p.lineTo(...n.at(-1)); return p; }) };
  const { shape, edge, belt } = T4.paths, one = PLATES[q.up.spot] && q.up.spot, kind = EDGES[q.up.spot] && q.up.spot;
  const [x0, y0, x1, y1] = WORLD; g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  g.save(); g.globalAlpha = .5; g.fillStyle = '#fffdf6'; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore();   // paler sea and land first, so the tints stay bright
  g.save(); for (const [i, p] of Object.entries(shape)) { const off = one && i !== one; g.globalCompositeOperation = off ? 'source-over' : 'multiply'; g.globalAlpha = off ? .55 : .85; g.fillStyle = off ? '#f3ead6' : T4.tints[i]; g.fill(p); } g.restore();
  g.lineCap = g.lineJoin = 'round';
  if (q.up.belt || q.up.spot === 'ring') { g.save(); for (const [w, c] of [[8200, '#ffd23fb0'], [5800, '#ff9a1fc0'], [3200, '#f0501fd0']]) { g.lineWidth = Math.min(w, 130 / k * w / 8200); g.strokeStyle = c; for (const p of belt) g.stroke(p); } g.restore(); }
  const w = Math.max(3, Math.min(7, 170 * k)) * (W < 700 ? .7 : 1);
  for (const i of ['wide', 'crash', 'slide', 'open', 'under']) { const dim = (kind && i !== kind) || q.up.spot === 'ring', z = i === kind ? w * 1.7 : dim ? w * .5 : w; g.setLineDash(i === 'wide' ? [9 / k, 9 / k] : []); g.lineWidth = (z + 3.5) / k; g.strokeStyle = '#fff8e8'; if (i !== 'wide') g.stroke(edge[i]); g.lineWidth = z / k; g.strokeStyle = i === 'wide' || dim ? '#7a6f66' : EDGES[i][2]; g.stroke(edge[i]); } g.setLineDash([]); g.restore();
  g.lineWidth = 3 / k; g.strokeStyle = INK; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
};
const plateAt = (x, y) => { const c = new OffscreenCanvas(1, 1).getContext('2d'); return Object.entries(T4.shapes).find(([, d]) => c.isPointInPath(new Path2D(d), x, y, 'evenodd'))?.[0]; };
let shapes = null;
const physical = (k, spot) => {
  shapes ||= { ranges: new Path2D(U.ranges), streams: new Path2D(U.streams), lakes: new Path2D(U.lakes), rivers: Object.fromEntries(Object.entries(U.rivers).map(([n, d]) => [n, new Path2D(d)])), coast: units.reduce((p, u) => (p.addPath(u.loP), p), new Path2D()) };
  g.save(); g.clip(shapes.coast); g.fillStyle = '#a8794a80'; g.fill(shapes.ranges); g.restore();
  g.lineCap = 'round'; const w = Math.max(1.6, Math.min(5, 150 * k));
  if (k > .012) { g.lineWidth = Math.min(2, w * .4) / k; g.strokeStyle = '#4b93b8'; g.stroke(shapes.streams); }
  g.fillStyle = '#8fd0d2'; g.fill(shapes.lakes); g.lineWidth = .8 / k; g.strokeStyle = INK; g.stroke(shapes.lakes);
  for (const [n, r] of Object.entries(shapes.rivers)) { const on = n === spot; if (on) { g.lineWidth = (w + 7) / k; g.strokeStyle = '#fff8e8'; g.stroke(r); } g.lineWidth = (on ? w + 2.5 : w) / k; g.strokeStyle = '#1f6f9c'; g.stroke(r); }
};
const globeLines = k => {
  for (const [name, lat] of GLOBE) { g.beginPath(); for (let l = -169; l <= 191; l += 4) g.lineTo(...project(l, lat)); g.lineWidth = (name === 'Equator' ? 3 : 2) / k; g.strokeStyle = '#b83a2e'; g.setLineDash(name === 'Equator' ? [] : [10 / k, 7 / k]); g.stroke(); }
  g.beginPath(); for (let l = -85; l <= 85; l += 5) g.lineTo(...project(0, l)); g.lineWidth = 2 / k; g.setLineDash([3 / k, 6 / k]); g.stroke(); g.setLineDash([]);
};
const SPOTS = Object.entries({ ...LANDFORMS, quake: QUAKES, plate: Object.fromEntries(Object.entries(PLATES).map(([k, p]) => [k, [p[0], p[1], p[2], '', p[3], []]])), edge: Object.fromEntries(Object.entries(EDGES).map(([k, e]) => [k, [e[0], 0, 0, '', e[3], []]])), ring: { ring: [RING[0], 0, 0, '', RING[1], []] } }).flatMap(([kind, l]) => Object.entries(l).map(([id, f]) => ({ id, kind, f, at: project(f[1], f[2]) })));
var KINDSOF = { physical: ['mountain', 'volcano', 'river', 'range'], quakes: ['quake'], tectonics: ['ring', 'edge', 'plate', 'volcano'] };   // what can be tapped on each map
const MORE = MOREVOLCANOES.map(([n, x, y]) => [n, project(x, y)]);
const spotOf = id => { if (BIOMES[id]) return ['biome', BIOMES[id], [0, 0]]; const s = SPOTS.find(s => s.id === id); return s && [s.kind, s.f, s.at]; };
let marks = [];
const labels = (k, big, free, taken, small) => {
  marks = []; const form = !BIOMES[upper.spot] && upper.spot, features = !!KINDSOF[upper.theme], tec = upper.theme === 'tectonics', mine = SPOTS.filter(s => KINDSOF[upper.theme]?.includes(s.kind) && s.kind !== 'edge' && s.kind !== 'ring' && !(tec && s.kind === 'volcano' && !upper.cones && s.id !== upper.spot) && (s.kind !== 'quake' || upper.band < 0 || s.id === upper.spot || upper.band === Math.max(0, Math.min(2, parseInt(s.f[3].slice(10)) - 6)))), zoomed = cont || here || form, chosen = [here, upper.pair].filter(Boolean); for (const p of places) p.shown = 0;
  if (upper.lines) { for (const [name, lat] of GLOBE) { a.font = `700 ${small}px Andika`; const y = scr(...project(11, lat))[1], w = a.measureText(name).width + 10, x = scr(...project(-150, lat))[0], X = Math.max(w / 2 + 22, Math.min(W - w / 2 - 22, x)); if (free(X - w / 2, y - small * .7, w, small * 1.4)) text(name, X, y, small, { bold: 1, c: '#8f2a22', halo: '#fff8e8' }); }
    const [x, y] = scr(...project(0, -48)), y1 = Math.max(110, Math.min(H - 40, y)), lon = 0; let X = x; for (let l = -80; l <= 80; l += 4) { const q = scr(...project(lon, l)); if (Math.abs(q[1] - y1) < 60) X = q[0]; } a.font = `700 ${small}px Andika`; const w = a.measureText('Prime Meridian').width; if (X > w / 2 && X < W - w / 2 && free(X - w / 2, y1 - small * .7, w, small * 1.4)) text('Prime Meridian', X, y1, small, { bold: 1, c: '#8f2a22', halo: '#fff8e8' }); }
  for (const id of chosen) { const p = byId[id], [x, y] = scr(...p.at), px = small * 1.7; a.font = `700 ${px}px Andika`; const w = a.measureText(p.name).width, wide = (p.box[2] - p.box[0]) * k > 60, Y = wide ? y : y + px; if (!wide) { a.beginPath(); a.arc(x, y, 9 * big, 0, 7); a.lineWidth = 4; a.strokeStyle = '#b83a2e'; a.stroke(); } taken.push([x - w / 2, Y - px * .6, w, px * 1.2]); text(p.name, x, Y, px, { bold: 1, halo: '#fff8e8' }); p.shown = 1; }
  if (features) {
    let moved = !tec; const close = here || cont || PLATES[upper.spot] || LANDFORMS.volcano[upper.spot];
    const order = { plate: -1, mountain: 1, volcano: 2, river: 3, range: 0, quake: 1 }, s = 11 * big, near = ({ at }) => { const [x, y] = scr(...at); return x > 10 && y > 10 && x < W - 10 && y < H - 10 ? [x, y] : null; };
    if (tec && upper.cones) for (const [n, at] of MORE) { const q = near({ at }); if (!q) continue; const [x, y] = q, z = (close ? 8 : 5) * big; a.beginPath(); a.moveTo(x - z, y + z * .7); a.lineTo(x, y - z); a.lineTo(x + z, y + z * .7); a.closePath(); a.fillStyle = '#d8402c'; a.fill(); a.lineWidth = 1.4; a.strokeStyle = '#fff8e8'; a.stroke(); if (close) { a.font = `${small * .85}px Andika`; const w = a.measureText(n).width + 6; if (free(x - w / 2, y + z, w, small)) text(n, x, y + z + small * .5, small * .85, { c: '#8f2a22', halo: '#fff8e8dd' }); } }
    for (const { id, kind, at } of mine) { const q = near({ at }); if (!q || kind === 'river' || kind === 'range' || kind === 'plate') continue; const [x, y] = q; if (kind === 'quake') { const me = id === upper.spot; for (const [r, w, c] of [[s, 6, '#fff8e8'], [s, 3, INK], ...(me ? [[s * 2, 5, '#fff8e8'], [s * 2, 2.5, '#8f2a22'], [s * 3, 5, '#fff8e8'], [s * 3, 2.5, '#8f2a22']] : [])]) { a.beginPath(); a.arc(x, y, r, 0, 7); a.lineWidth = w; a.strokeStyle = c; a.stroke(); } a.beginPath(); a.arc(x, y, 3.5, 0, 7); a.fillStyle = INK; a.fill(); taken.push([x - s, y - s, s * 2, s * 2]); marks.push([x, y, 26, id]); continue; } a.beginPath(); a.moveTo(x - s, y + s * .7); a.lineTo(x, y - s); a.lineTo(x + s, y + s * .7); a.closePath(); a.fillStyle = kind === 'volcano' ? '#d8402c' : '#5b4636'; a.fill(); a.lineWidth = id === upper.spot ? 4 : 2; a.strokeStyle = '#fff8e8'; a.stroke(); taken.push([x - s, y - s, s * 2, s * 1.7]); marks.push([x, y, 24, id]); }
    for (const { id, kind, f, at } of [...mine].sort((p, q) => (tec && (q.kind === 'plate') - (p.kind === 'plate')) || (q.id === upper.spot) - (p.id === upper.spot) || order[p.kind] - order[q.kind])) {
      if (!moved && kind !== 'plate') { moved = 1; movement(k, big, free, taken); }
      const [x, y] = scr(...at), me = id === upper.spot; if (kind === 'plate' && !close && /^(AT|JF)$/.test(id)) continue; if (x < 10 || y < 10 || x > W - 10 || y > H - 10) continue;
      const px = me ? small * 1.5 : small * .95, o = { mountain: { bold: 1 }, volcano: { bold: 1, c: '#8f2a22' }, river: { it: 1, fell: 1, c: '#0f4f75' }, range: { fell: 1, c: '#5b3818' }, quake: { bold: 1, c: '#6d1420' }, plate: { fell: 1, c: '#352a22' } }[kind], P = kind === 'plate' ? px * (W < 700 ? 1.05 : 1.45) : o.fell ? px * 1.25 : px, name = f[0].replace('River ', '');
      a.font = `${o.it ? 'italic ' : ''}${o.bold ? '700 ' : ''}${P}px ${o.fell ? 'Fell' : 'Andika'}`; const w = a.measureText(name).width + 6, tries = /mountain|volcano|quake/.test(kind) ? [[w / 2 + s + 2, 0], [-w / 2 - s - 2, 0], [0, s + P * .7], [0, -s - P * .7]] : [[0, 0], [0, P], [0, -P], [0, P * 1.9], [0, -P * 1.9], [w * .5, P], [-w * .5, -P]];
      for (const [ox, oy] of tries) if (free(x + ox - w / 2, y + oy - P * .55, w, P * 1.1)) { text(name, x + ox, y + oy, P, { ...o, halo: '#fff8e8dd' }); marks.push([x + ox, y + oy, 0, id, w / 2 + 6, Math.max(20, P * .7)]); break; }
    }
    if (!moved) movement(k, big, free, taken);
  }
  if (tec ? here || cont : zoomed || !features) {
    if (!form) for (const p of places) if (p.name && p.cont !== 'an' && p.real && !chosen.includes(p.id) && (!cont || p.cont === cont || here)) {
      const px = Math.max(p.box[2] - p.box[0], p.box[3] - p.box[1]) * k; if (px > 13) continue; const [x, y] = scr(...p.at); if (x < 0 || y < 0 || x > W || y > H) continue;
      const r = zoomed ? 7 * big : W < 700 ? 2 : 3.5 * big; a.beginPath(); a.arc(x, y, r, 0, 7); const cl = U.land[p.id]?.[upper.theme], hues = THEMES[upper.theme].hues; if (upper.theme === 'biomes' && upper.band >= 0 && !cl?.[upper.band]) continue; a.fillStyle = hues ? cl ? upper.band >= 0 && !cl[upper.band] ? css(PAPER) : hues[upper.band >= 0 ? upper.band : cl.indexOf(Math.max(...cl))] : css(NODATA) : css(wanted(p.units[0])); a.fill(); a.lineWidth = 1.8; a.strokeStyle = INK; a.stroke(); targets.push([x, y, zoomed ? 24 : 13, p, r + 3]);
    }
    for (const p of [...places].sort((p, q) => span(q) - span(p))) if (p.name && p.real && !p.shown && p.cont !== 'an') {
      const [x, y] = scr(...p.at), px = (p.box[2] - p.box[0]) * k, tiny = Math.max(px, (p.box[3] - p.box[1]) * k) <= 13; a.font = `${small}px Andika`; const w = a.measureText(p.name).width; if (tiny ? !zoomed : px < w * (zoomed ? .7 : 1.05)) continue;
      const Y = tiny ? y + small * 1.1 : y; if (free(x - w / 2, Y - small * .6, w, small * 1.2)) text(p.name, x, Y, small, { halo: '#fff8e8cc' });
    }
  }
};
// Arrows for each plate's own movement, longer for faster ones, and small pairs of arrows along the edges
const arrow = (x, y, r, l, w, c) => { a.save(); a.translate(x, y); a.rotate(r); a.lineCap = a.lineJoin = 'round'; for (const [z, s] of [[w + 4, '#fff8e8'], [w, c]]) { a.lineWidth = z; a.strokeStyle = s; a.beginPath(); a.moveTo(-l / 2, 0); a.lineTo(l / 2, 0); a.moveTo(l / 2 - w * 2.2, -w * 2); a.lineTo(l / 2, 0); a.lineTo(l / 2 - w * 2.2, w * 2); a.stroke(); } a.restore(); };
const movement = (k, big, free, taken) => {
  if (!upper.arrows) return; const small = W < 700 ? .6 : 1, kind = EDGES[upper.spot] && upper.spot, one = PLATES[upper.spot] && upper.spot;
  for (const [x, y, r, s, i] of T4.moves) { if (kind || (one && i !== one)) continue; if (x < WORLD[0] || x > WORLD[2]) continue; const [X, Y] = scr(x, y), l = (16 + s * .5) * big * small, z = l * .75; if (X < 0 || Y < 0 || X > W || Y > H || !free(X - z, Y - 16, z * 2, 32)) continue; arrow(X, Y, r, l, 3.4 * small * big, INK); }
  for (const [x, y, r, i, way] of T4.signs) { if (one || (kind && i !== kind)) continue; if (x < WORLD[0] || x > WORLD[2]) continue; const [X, Y] = scr(x, y), m = 24 * big * small; if (X < 0 || Y < 0 || X > W || Y > H || !free(X - m, Y - m, m * 2, m * 2)) continue; const c = EDGES[i][2], q = 13 * big * small, l = 15 * big * small, n = [-Math.sin(r), Math.cos(r)];
    for (const s of [1, -1]) arrow(X + n[0] * s * q, Y + n[1] * s * q, i === 'slide' ? r + (s * way > 0 ? 0 : Math.PI) : r + (s * (i === 'open' ? 1 : -1)) * Math.PI / 2, l, 3 * small * big, c); }
};
const reach = d => { const n = d.match(/M[^M]*/g).flatMap(s => { let x = 0, y = 0; const v = s.match(/-?\d+/g).map(Number), o = []; for (let i = 0; i < v.length; i += 2) { x += v[i]; y += v[i + 1]; o.push([x, y]); } return o; }); return [Math.min(...n.map(p => p[0])), Math.min(...n.map(p => p[1])), Math.max(...n.map(p => p[0])), Math.max(...n.map(p => p[1]))]; };
const extent = i => (T4.box ||= {})[i] ||= (b => [Math.max(b[0], WORLD[0]), Math.max(b[1], WORLD[1]), Math.min(b[2], WORLD[2]), Math.min(b[3], WORLD[3])])(reach(T4.shapes[i].replace(/z/g, '')));
const aim = () => {
  if (upper.spot) { const [kind, f, at] = spotOf(upper.spot); if (kind === 'biome') return frame(WORLD, 0); if (kind === 'edge' || kind === 'ring' || /^(PA|AN|NA|EU)$/.test(upper.spot)) return frame(WORLD, 0); if (kind === 'plate') return frame(extent(upper.spot), .12); const z = kind === 'range' ? f[6] * 700 : 7000; return frame(kind === 'river' ? reach(U.rivers[upper.spot]) : [at[0] - z, at[1] - z * .7, at[0] + z, at[1] + z * .7], .12); }
  if (here && upper.pair) { const p = grow(byId[here].box), q = grow(byId[upper.pair].box); return frame([Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])], .12); }
  return here ? frame(grow(byId[here].box), .3) : cont ? frame(VIEWS[cont], .02) : frame(WORLD, 0);
};
const address = () => upper ? THEMES[upper.theme].slug + (upper.spot ? '/' + (BIOMES[upper.spot] ? '' : spotOf(upper.spot)[0] + '-') + upper.spot : here ? '/' + slug(byId[here].name) : cont ? '/' + CONTINENTS[cont].slug : '') : '';
let coin = '€'; try { if (localStorage.getItem('atlas-coin') === '$') coin = '$'; } catch {}   // the World Bank gives dollars; euros are worked out with its own rate for the year
const money = v => coin + (+(coin === '€' ? v * U.world.euro[0] : v).toPrecision(3)).toLocaleString('en-GB'), count = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' billion' : n >= 1e6 ? +(n / 1e6).toPrecision(3) + ' million' : n >= 1e3 ? Math.round(n / 1e3) + ' thousand' : 'About ' + Math.round(n / 100) * 100;
const share = v => v === undefined ? 'No data' : !v ? 'None, or almost none' : v < .1 ? 'Less than 0.1%' : (v < 10 ? +v.toFixed(1) : Math.round(v)) + '%';
const mainZone = (id, theme) => { const c = U.land[id]?.[theme]; return c ? THEMES[theme].zones[c.indexOf(Math.max(...c))][0] : 'No data'; };
const show = (id, theme = upper.theme, src = upper.source) => { if (theme === 'energy') return share(power(id, src)); if (THEMES[theme].zones) return mainZone(id, theme); if (theme === 'tectonics') return and((T4.under[id] || []).map(i => PLATES[i][0])) || 'Not shown'; if (theme === 'make') return share(figure(id)); if (theme === 'quakes') return (n => n === undefined ? 'No data' : n ? `${n} since 2000` : 'None since 2000')(U.land[id]?.quakes?.[0]); const v = U.land[id]?.[theme]?.[0]; return v === undefined ? 'No data' : theme === 'income' ? money(v) : theme === 'people' ? count(v) : v + ' years'; };
const nations = () => places.filter(p => p.real && p.name);
const ranked = theme => nations().map(p => [theme === 'make' || theme === 'energy' ? figure(p.id) : U.land[p.id]?.[theme]?.[0], p]).filter(r => r[0] !== undefined && (theme !== 'make' || r[0] > 0)).sort((p, q) => q[0] - p[0]);
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

let entering = 0;
const enter = async (theme, c = '', id = '', spot = '') => {
  const turn = ++entering;
  if (!U) { $('hint').hidden = false; $('hint').textContent = 'Opening the Years 4–6 maps…';
    try { const [data] = await Promise.all([fetch('data/upper.json').then(r => { if (!r.ok) throw 0; return r.json(); })]); U = data; }
    catch { $('hint').textContent = 'The maps did not load. Check the internet and try again.'; return; }
    for (const n in late) { const img = new Image(); img.src = `data/plates/${n}.webp`; plates[n] = { box: late[n], img }; } }
  if (THEMES[theme].zones && !charts[theme]) await new Promise(ok => { const im = new Image(); im.onload = () => { charts[theme] = im; ok(); }; im.onerror = ok; im.src = `data/${theme}.webp`; });
  if (theme === 'tectonics' && !T4) try { T4 = await fetch('data/tectonics.json').then(r => { if (!r.ok) throw 0; return r.json(); }); } catch { $('hint').hidden = false; $('hint').textContent = 'The plates did not load. Check the internet and try again.'; return; }
  if (turn !== entering) return;
  if (quest) leave(); if (here === '?') here = '';
  upper = { good: 'wheat', source: 'renew', zone: '', order: 'top', lines: false, arrows: true, cones: true, shakes: false, belt: false, ...upper, theme, band: -1, pair: '', picking: false, spot }; mode = theme; dressCover(); listed = '';
  upper.lines = upper.linesSet ?? /climate|physical|biomes/.test(theme); $('lines').setAttribute('aria-pressed', upper.lines); key(); go(c, id);
};
const exit = () => { entering++; upper = null; mode = ''; listed = ''; cont = here = ''; dressCover(); $('key').hidden = true; $('hint').hidden = false; };
const dressCover = () => {
  const on = !!upper; document.body.classList.toggle('upper', on); $('lower').setAttribute('aria-pressed', !on); $('upper').setAttribute('aria-pressed', on); for (const i of ['themes', 'finder', 'lines']) $(i).hidden = !on; for (const i of ['modes', 'find', 'surprise']) $(i).hidden = on;
  $('themes').innerHTML = Object.entries(THEMES).map(([k, t]) => `<button data-t="${k}" aria-pressed="${upper?.theme === k}">${t.name}</button>`).join('');
  $('near').innerHTML = byName.filter(c => c !== 'an').map(c => `<button data-c="${c}" aria-label="${CONTINENTS[c].name}" title="${CONTINENTS[c].name}">${shape(c)}</button>`).join('');
};
const LAYERS = [['arrows', 'Movement'], ['cones', 'Volcanoes'], ['shakes', 'Earthquakes'], ['belt', 'Ring of Fire']];
const key = () => {
  const t = THEMES[upper.theme], T = upper.theme, year = T === 'energy' ? '' : T === 'make' ? U.make[upper.good].year : t.zones || KINDSOF[T] ? '' : U.world[T][1];
  const swatch = (c, l, i) => `<button data-band="${i}" aria-pressed="${upper.band === i}"><i style="background:${c}"></i>${l}</button>`;
  $('key').innerHTML = upper.picking ? `<h2>Now choose a country to compare with ${esc(the(byId[here].name))}</h2><p>Tap the map, or pick from the list.</p><button data-cancel>Cancel</button>`
    : `<h2>${T === 'make' ? `Who produces the most ${GOODS[upper.good].toLowerCase()}?` : T === 'energy' && upper.source !== 'renew' ? `How much electricity comes from ${POWER[upper.source][2]}?` : t.ask}</h2>${t.euros ? `<div class="coins" role="group" aria-label="Money">${[['€', 'Euros'], ['$', 'Dollars']].map(([c, n]) => `<button data-coin="${c}" aria-pressed="${c === coin}">${c} ${n}</button>`).join('')}</div>` : ''}<button data-explain>${T === 'quakes' ? 'How earthquakes happen' : T === 'tectonics' ? 'How plates move' : 'About this map'}</button>` + (T === 'make' ? `<div class="goods">${Object.entries(GOODS).map(([k, n]) => `<button data-good="${k}" aria-pressed="${k === upper.good}">${n}</button>`).join('')}</div>` : T === 'energy' ? `<div class="goods">${Object.entries(POWER).map(([k, [n]]) => `<button data-src="${k}" aria-pressed="${k === upper.source}">${n}</button>`).join('')}</div>` : '') +
      (T === 'tectonics' ? `<div class="goods" role="group" aria-label="Show on the map">${LAYERS.map(([l, n]) => `<button data-layer="${l}" aria-pressed="${upper[l]}">${n}</button>`).join('')}</div>` : '') +
      `<div class="bands${T === 'biomes' ? ' many' : ''}">${t.bands ? t.bands.map(([l], i) => swatch(t.ramp[i], t.euros && coin === '€' ? t.euros[i] : l, i)).join('') + '<span><i class="none"></i>No data</span>' : t.zones ? t.zones.map(([l], i) => swatch(t.hues[i], l, i)).join('') : t.sizes ? t.sizes.map(([l, c, r], i) => `<button data-band="${i}" aria-pressed="${upper.band === i}"><i class="dot" style="background:${c};width:${r * 2 + 6}px;height:${r * 2 + 6}px"></i>${l}</button>`).join('') : T === 'tectonics' ? Object.entries(EDGES).map(([k, e]) => `<button data-s="${k}" aria-pressed="${upper.spot === k}"><i class="edge" style="background:${e[2]}"></i>${e[1]}</button>`).join('') : `<span><i class="tri" style="--c:#5b4636"></i>Mountain</span><span><i class="tri" style="--c:#d8402c"></i>Volcano</span><span><i class="river"></i>River</span><span><i style="background:#bd9f6c"></i>Mountain range</span>`}</div>` +
      `<p>${T === 'biomes' ? '' : upper.band >= 0 && t.zones ? t.zones[upper.band][1] : `${t.note || ''}${T === 'make' ? 'Share of the world’s total. ' : ''}${year ? `Figures for ${year}` : ''}`}</p>`;
  $('key').hidden = false; const row = $('key').querySelector('.many'), on = row?.querySelector('[aria-pressed=true]'); if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 60;
};
const explain = () => {
  const t = THEMES[upper.theme]; $('explain').innerHTML = `<h2>${t.name}</h2><p>${t.about}</p>${t.euros ? `<p>The World Bank works it out in US dollars, so that countries can be compared. To show euros, this atlas uses the average exchange rate for ${U.world.euro[1]}, when one dollar was worth about €${U.world.euro[0].toFixed(2)}.</p>` : ''}${t.extra || ''}<h3>Think carefully</h3><p>${t.care}</p><h3>Talk about it</h3><ul>${t.talk.map(q => `<li>${q}</li>`).join('')}</ul><p class="src">Source: ${t.source}.${t.bands ? ' Striped countries have no recent figure.' : ''}</p><button class="gold">Close</button>`; $('explain').showModal(); $('explain').scrollTop = 0;
};
const ranking = () => {
  const T = upper.theme, word = $('search').value.trim().toLowerCase(), plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), has = n => plain(n).split(/[ -]/).some((_, i, w) => w.slice(i).join(' ').startsWith(plain(word)));
  const numbers = !!THEMES[T].bands || T === 'quakes', top = numbers && upper.order === 'top'; $('order').hidden = !numbers; $('order').textContent = top ? 'A to Z' : 'Highest first';
  let rows; const all = nations().sort((p, q) => p.name.localeCompare(q.name));
  if (top) { const r = ranked(T).map(([, p], i) => [p, i + 1]), got = new Set(r.map(x => x[0])); rows = [...r, ...(T === 'make' ? [] : all.filter(p => !got.has(p)).map(p => [p, '']))]; } else rows = all.map(p => [p, '']);
  rows = rows.filter(([p]) => (!cont || here || p.cont === cont || word) && (!word || has(p.name)));
  const land = KINDSOF[T] && !here ? KINDSOF[T].map(k => { const m = SPOTS.filter(s => s.kind === k).map(s => [s.id, s.f]).filter(([, f]) => !word || has(f[0].replace(/^(River|Mount) /, '')) || has(f[0])); return m.length ? `<h3>${{ quake: 'Famous earthquakes', edge: 'Plate boundaries', ring: 'The big pattern' }[k] || KINDS[k] + 's'}</h3>` + m.map(([id, f]) => `<button data-s="${id}" aria-current="${id === upper.spot}">${f[0]}</button>`).join('') : ''; }).join('') + (rows.length ? '<h3>Countries</h3>' : '') : '';
  const html = land + rows.map(([p, n]) => `<button data-p="${p.id}" aria-current="${p.id === here || p.id === upper.pair}">${n ? `<em>${n}</em>` : ''}${flag(p)}<span>${esc(p.name)}${T === 'physical' ? '' : `<small>${show(p.id)}</small>`}</span></button>`).join('') || '<p>No country has that name.</p>';
  if (listed !== html) { const y = $('list').scrollTop; $('list').innerHTML = html; listed = html; $('list').scrollTop = y; }
  for (const b of $('near').children) b.setAttribute('aria-pressed', b.dataset.c === cont && !here); for (const b of $('themes').children) b.setAttribute('aria-pressed', b.dataset.t === T);
};
const back4 = () => { if (upper.picking) { upper.picking = false; return key(); } upper.pair = ''; if (upper.spot) { upper.spot = ''; return go('', ''); } if (here) go(upper.zone, ''); else { upper.zone = ''; go('', ''); } };
const showSpot = id => { upper.spot = id; upper.pair = ''; go('', ''); };
const choosePlace = id => {
  $('search').value = '';
  if (upper.picking && id !== here) { upper.picking = false; upper.pair = id; return go(cont, here); }
  upper.pair = ''; upper.picking = false; upper.spot = ''; const p = byId[id]; go(p.id === 'RUS' && cont === 'as' ? 'as' : p.cont, id);
};
const pick = (x, y) => {
  if (KINDSOF[upper.theme] && !upper.picking) { let best = '', bd = 1e9; for (const [mx, my, r, id, w, h] of marks) { const d = Math.hypot(x - mx, y - my), on = r ? d < r : Math.abs(x - mx) < w && Math.abs(y - my) < h; if (on && d < bd) { bd = d; best = id; } } if (best) return showSpot(best); }
  if (upper.theme === 'tectonics' && !here && !cont && !upper.picking) { const i = plateAt(...unscr(x, y)); return i && i !== upper.spot ? showSpot(i) : undefined; }   // on this map a tap chooses a plate; countries are in the list
  const h = hit(x, y); if (!h || h.c === 'an' || !h.p.name) return;
  if (!cont && !here && !upper.spot && !upper.picking && span(h.p) * W / cam.w < 16) { upper.zone = h.c; return go(h.c, ''); }   // small countries are close together, so the map first flies nearer
  choosePlace(h.p.id);
};
// Every country in order, as a row of thin bars, with the chosen ones picked out
const parade = (theme, ids) => {
  const r = ranked(theme).reverse(), max = r.at(-1)[0], n = r.length, w = 400, h = 110, t = THEMES[theme], avg = U.world[theme]?.[0];
  const bar = ([v, p], i) => { const on = ids.includes(p.id), z = Math.max(1.5, v / max * h); return `<rect x="${(i * w / n).toFixed(1)}" y="${(h - z).toFixed(1)}" width="${Math.max(.8, w / n - .5).toFixed(1)}" height="${z.toFixed(1)}" fill="${on ? '#b83a2e' : t.ramp[Math.max(1, bandOf(p.id, { ...upper, theme }))]}"/>` + (on ? `<path d="M${((i + .5) * w / n).toFixed(1)} ${(h - z - 4).toFixed(1)}l-6-10h12z" fill="#b83a2e"/>` : ''); };
  return `<figure class="parade"><svg viewBox="0 -16 ${w} ${h + 18}" role="img" aria-label="${esc(ids.map(i => `${byId[i].name}: ${show(i, theme)}`).join('. '))}">${r.map(bar).join('')}${avg && theme !== 'people' ? `<path d="M0 ${h - avg / max * h}H${w}" stroke="${INK}" stroke-width="1.500" stroke-dasharray="5 4"/>` : ''}<path d="M0 ${h}H${w}" stroke="${INK}" stroke-width="1.500"/></svg><figcaption>Every country, lowest to highest.${avg && theme !== 'people' ? ` Dashed line: world average, ${theme === 'income' ? money(avg) : avg + ' years'}.` : ''}</figcaption></figure>`;
};
const topFor = id => Object.entries(GOODS).map(([k, n]) => { const l = nations().map(p => [U.make[k].share[p.id] || 0, p.id]).sort((p, q) => q[0] - p[0]), i = l.findIndex(r => r[1] === id); return [i + 1, n, k, U.make[k].share[id] || 0]; }).filter(r => r[0] <= 10 && r[3] > 0).sort((p, q) => p[0] - q[0]);
// How a country makes its electricity: one bar, then the sources sorted into renewable and non-renewable
const mixOf = id => {
  const m = U.land[id]?.mix; if (!m) return ''; const l = SOURCES.map((s, i) => [...s, m[i]]).filter(s => s[4] >= .1), part = r => l.filter(s => !!s[2] === r).sort((p, q) => q[4] - p[4]);
  const side = (h, r) => `<h4>${h}</h4>` + (part(r).map(([n, c, , , v]) => `<p><i style="background:${c}"></i>${n}<b>${share(v)}</b></p>`).join('') || '<p>None, or almost none</p>');
  return `<h3>Where its electricity comes from</h3><div class="zones" aria-hidden="true">${[...part(true), ...part(false)].map(([, c, , , v]) => `<i style="flex:${v};background:${c}"></i>`).join('')}</div><div class="mix">${side('Renewable', true)}${side('Non-renewable', false)}</div>`;
};
const zonesOf = (id, theme) => { const t = THEMES[theme], c = U.land[id]?.[theme], n = i => `${t.zones[i][0]}: ${c[i]}%`; if (!c) return '<p class="say">This country is too small to show on this map.</p>'; const l = c.map((v, i) => [v, i]).filter(r => r[0] > 0).sort((p, q) => q[0] - p[0]); return `<div class="zones" aria-hidden="true">${l.map(([v, i]) => `<i style="flex:${v};background:${t.hues[i]}"></i>`).join('')}</div><ul class="zonelist">${l.map(([v, i]) => `<li><i style="background:${t.hues[i]}"></i><div>${theme === 'biomes' ? `<button data-s="${Object.keys(BIOMES)[i]}">${n(i)}</button>` : `<b>${n(i)}</b>`} ${t.zones[i][1]}</div></li>`).join('')}</ul>`; };
const vocabulary = (s, more = []) => { const l = [...new Set([...terms(s), ...more])].filter(w => WORDS[w]).sort(); return l.length ? `<h3>Key vocabulary</h3><dl class="words">${l.map(w => `<div><dt>${w[0].toUpperCase() + w.slice(1)}</dt><dd>${WORDS[w]}</dd></div>`).join('')}</dl>` : ''; };
const shotOf = id => { const s = SHOTS[id]; return s ? `<button class="shot" data-look="photos/${s[0]}.jpg" data-name="${spotOf(id)[1][0]}" data-say="${s[1]}"><img src="photos/${s[0]}.jpg" alt=""><small>${s[1]}</small></button>` : ''; };
const study = () => {
  const el = $('card'), fresh = el.hidden || el.classList.contains('blank'), T = upper.theme, t = THEMES[T];
  if (!here && !upper.spot) { el.hidden = true; $('fold').hidden = true; pictures = null; return; }
  const top = back => `<div class="top"><button data-back>${back}</button>${'speechSynthesis' in window ? '<button data-read>Read to me</button>' : ''}<button data-shut aria-label="Close this page"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div>`, away = upper.zone ? `Back to ${CONTINENTS[upper.zone].name}` : 'Whole world';
  if (BIOMES[upper.spot]) {
    const f = BIOMES[upper.spot], i = Object.keys(BIOMES).indexOf(upper.spot), n = U.biomes.share[i], places = U.biomes.where[i].filter(c => c !== 'ATA');
    el.innerHTML = top('Whole world') + `<div class="title"><i class="chip" style="background:${t.hues[i]}"></i><div><h2>${f[0]}</h2><p>About ${n}% of the world’s land</p></div></div><p class="say">${f[1]}</p><button class="shot" data-look="photos/${f[5]}.jpg" data-name="${f[0]}" data-say="${f[6]}"><img src="photos/${f[5]}.jpg" alt=""><small>${f[6]}</small></button>${upper.spot === 'savanna' ? invite('giraffe', 'Feed the giraffe') : ''}` +
      `${facts([...BIOMEFACTS[upper.spot], ['Plants', f[2]], ['Animals', f[3]]])}<h3>How life is adapted here</h3><ul class="adapt">${f[4].map(x => `<li>${x}</li>`).join('')}</ul><h3>${places.length > 2 ? 'Countries with the most of it' : 'Find it in'}</h3><div class="names">${places.map(c => `<button data-p="${c}">${flag(byId[c])}${esc(byId[c].name)}</button>`).join('')}</div>`;
    speech = `${f[0]}. ${f[1]} ${BIOMEFACTS[upper.spot].map(r => r.join(': ')).join('. ')}. Plants: ${f[2]}. Animals: ${f[3]}. ${f[4].join(' ')}`;
  } else if (EDGES[upper.spot]) {
    const e = EDGES[upper.spot]; el.innerHTML = top('Whole world') + `<div class="title"><i class="chip" style="background:${e[2]}"></i><div><h2>${e[0]}</h2></div></div><p class="say">${rich(e[3])}</p>${moving[upper.spot]}${facts(e[4])}<h3>What happens here</h3><p class="say">${rich(e[5])}</p><h3>Examples</h3><ul class="adapt">${e[6].map(x => `<li>${x}</li>`).join('')}</ul>${vocabulary(e[3] + e[5])}`;
    speech = `${e[0]}. ${plain(e[3])} ${plain(e[5])} Examples: ${e[6].join('. ')}.`;
  } else if (upper.spot === 'ring') {
    el.innerHTML = top('Whole world') + `<div class="title"><div><h2>${RING[0]}</h2><p>${KINDS.ring}</p></div></div><p class="say">${RING[1]}</p>${facts(RING[2])}<h3>Why it is there</h3>${RING[3].map(x => `<p class="say">${rich(x)}</p>`).join('')}<h3>Look for the link</h3><p class="say">${rich(RING[4])}</p>${vocabulary(RING[3].join(' '))}`;
    speech = `${RING[0]}. ${RING[1]} ${RING[3].map(plain).join(' ')}`;
  } else if (PLATES[upper.spot]) {
    const p = PLATES[upper.spot], [size, speed] = T4.plates[upper.spot], on = nations().filter(c => T4.under[c.id]?.[0] === upper.spot), cones = SPOTS.filter(s => s.kind === 'volcano' && plateAt(...s.at) === upper.spot);
    el.innerHTML = top('Whole world') + `<div class="title"><i class="chip" style="background:${T4.tints[upper.spot]}"></i><div><h2>${p[0]}</h2><p>${KINDS.plate}</p></div></div><p class="say">${rich(p[3])}</p>${facts([['Area', `About ${size < 10 ? size : Math.round(size)} million km²`], ['Average speed', speed ? `About ${speed} cm a year` : 'About 2 cm a year']])}<h3>How it moves</h3><p class="say">${rich(p[4])}</p><h3>What it causes</h3><p class="say">${rich(p[5])}</p>` +
      (cones.length ? `<h3>Volcanoes to explore</h3><div class="names">${cones.map(s => `<button data-s="${s.id}">${s.f[0]}</button>`).join('')}</div>` : '') + (on.length ? `<h3>${on.length > 12 ? 'Some countries on it' : 'Countries on it'}</h3><div class="names">${on.sort((a, b) => span(b) - span(a)).slice(0, 12).map(c => `<button data-p="${c.id}">${flag(c)}${esc(c.name)}</button>`).join('')}</div>` : '') + vocabulary(p.slice(3).join(' '), ['tectonic plate']);
    speech = `${p[0]}. ${p.slice(3).map(plain).join(' ')}`;
  } else if (upper.spot) {
    const [kind, f] = spotOf(upper.spot), belt = Math.abs(f[2]) < 23.44 ? 'In the Tropics' : Math.abs(f[2]) > 66.56 ? 'In the polar region' : 'In the mid-latitudes', long = kind === 'river' || kind === 'range';
    el.innerHTML = top('Whole world') + `<div class="title"><div><h2>${f[0]}</h2><p>${KINDS[kind]}</p></div></div>${f[3] ? `<p class="big">${f[3][0].toUpperCase() + f[3].slice(1)}</p>` : ''}<p class="say">${f[4]}</p>${shotOf(upper.spot)}${kind === 'volcano' && !/nyiragongo|erebus/.test(upper.spot) ? invite('volcano', 'See inside a volcano', /kilauea|fagradalsfjall/.test(upper.spot) ? 'runny' : 'thick') : ''}${FILES[upper.spot] ? facts(FILES[upper.spot][0]) + FILES[upper.spot].slice(1).map(([h, x]) => `<h3>${h}</h3><p class="say">${rich(x)}</p>`).join('') + vocabulary(FILES[upper.spot].slice(1).map(x => x[1]).join(' '), kind === 'quake' ? ['epicentre', 'magnitude'] : []) : ''}` +
      `<details><summary>Where is it?</summary><ul><li>${f[2] > 0 ? 'Northern' : 'Southern'} Hemisphere</li><li>${f[1] > 0 ? 'East' : 'West'} of the Prime Meridian</li><li>${belt}</li></ul>${kind === 'quake' ? '<p>This is the epicentre.</p>' : ''}${long ? '<p>This is for the middle of it. Look at the map to see how far it stretches.</p>' : ''}</details>` + (f[5].length ? `<h3>${kind === 'river' ? 'Flows through or along' : kind === 'quake' ? 'Countries to explore' : 'Found in'}</h3><div class="names">${f[5].map(i => `<button data-p="${i}">${flag(byId[i])}${esc(byId[i].name)}</button>`).join('')}</div>` : '');
    speech = `${f[0]}. ${KINDS[kind]}. ${f[3]}. ${f[4]} ${(FILES[upper.spot] || []).slice(1).map(([h, x]) => `${h}. ${plain(x)}`).join(' ')}`;
  } else if (upper.pair) {
    const ids = [here, upper.pair], P = ids.map(i => byId[i]);
    const bars = ['people', 'income', 'life', 'energy'].map(k => { const v = ids.map(i => U.land[i]?.[k]?.[0]), m = k === 'energy' ? 100 : Math.max(...v.map(x => x || 0)); return `<h3>${THEMES[k].one}</h3>${ids.map((i, n) => `<div class="versus"><span>${esc(P[n].name)}</span><b>${show(i, k, 'renew')}</b><i style="width:${v[n] === undefined ? 0 : Math.max(1, v[n] / m * 100)}%;background:${n ? '#2d7f93' : '#b83a2e'}"></i></div>`).join('')}`; }).join('');
    const two = (h, fn) => `<h3>${h}</h3><div class="two">${ids.map(i => `<p>${fn(i)}</p>`).join('')}</div>`;
    el.innerHTML = top(away) + `<div class="two heads">${P.map(p => `<div>${flag(p)}<h2>${esc(p.name)}</h2></div>`).join('')}</div>${bars}${two('Main climate', i => mainZone(i, 'climate'))}${two('Main biome', i => mainZone(i, 'biomes'))}${two('Strong earthquakes', i => show(i, 'quakes'))}${two('Capital city', i => esc((CAPITALS[i] ?? byId[i].cap) || 'Not shown'))}${two('World’s top ten for', i => topFor(i).map(r => r[1]).join(', ') || 'None of our products')}<button data-compare class="wide">Compare with a different country</button><button data-alone class="wide">Stop comparing</button>`;
    speech = `${P[0].name} and ${P[1].name}. ` + ['people', 'income', 'life', 'energy'].map(k => `${THEMES[k].one}: ${P[0].name}, ${show(ids[0], k, 'renew')}. ${P[1].name}, ${show(ids[1], k, 'renew')}.`).join(' ');
  } else {
    const p = byId[here], d = U.land[here] || {}, q = PAGES[here], r = t.bands ? ranked(T) : [], at = r.findIndex(x => x[1].id === here), good = GOODS[upper.good], made = topFor(here), forms = SPOTS.filter(s => (KINDSOF[T] || KINDSOF.physical).includes(s.kind) && s.f[5].includes(here)), shot = PHOTOS[here]?.place;
    const old = t.bands && d[T]?.[1] && d[T][1] !== U.world[T]?.[1] ? ` This figure is from ${d[T][1]}.` : '', place = at >= 0 && !(T === 'energy' && !r[at][0]) ? T === 'make' ? `${at ? nth(at + 1) + ' biggest' : 'Biggest'} of the ${r.length} countries that produce it.` : `${at ? nth(at + 1) + ' highest' : 'Highest'} of ${r.length} countries with figures.` : '';
    const shook = d.quakes, near = shook && `strong earthquakes from 2000 to 2025, in ${esc(the(p.name))} or within about 100 km of it.${shook[0] ? ` The strongest was magnitude ${shook[1]}, in ${shook[2]}.` : ' Smaller or earlier ones may have happened.'}`;
    const lead = t.zones ? zonesOf(here, T) : T === 'quakes' ? `<p class="big">${shook[0] || 'None'}</p><p class="say">${shook[0] === 1 ? near.replace('earthquakes', 'earthquake').replace('The strongest', 'It') : near}</p>${forms.length ? `<div class="names forms">${forms.map(s => `<button data-s="${s.id}">${s.f[0]}<small>${s.f[3][0].toUpperCase() + s.f[3].slice(1)}</small></button>`).join('')}</div>` : ''}` : T === 'tectonics' ? `<div class="names">${(T4.under[here] || []).map(i => `<button data-s="${i}"><i class="dab" style="background:${T4.tints[i]}"></i>${PLATES[i][0]}</button>`).join('')}</div>${T4.under[here]?.length > 1 ? '<p class="say">A plate boundary crosses this country.</p>' : ''}${forms.length ? `<h3>Volcanoes to explore</h3><div class="names">${forms.map(s => `<button data-s="${s.id}">${s.f[0]}</button>`).join('')}</div>` : ''}<p class="say">It has had ${shook?.[0] || 'no'} strong earthquake${shook?.[0] === 1 ? '' : 's'} since 2000.</p>` : T === 'physical' ? (forms.length ? `<div class="names forms">${forms.map(s => `<button data-s="${s.id}">${s.f[0]}<small>${KINDS[s.kind]}</small></button>`).join('')}</div>` : '<p class="say">None of the famous features on this map are here. Can you find out about its mountains and rivers?</p>')
      : `<p class="big">${show(here)}</p><p class="say">${T === 'make' ? `of the world’s ${good.toLowerCase()}. ` : T === 'energy' && at >= 0 ? `of the electricity it generates${upper.source === 'renew' ? ' is renewable' : ''}. ` : ''}${place}${old}</p>${T === 'energy' ? mixOf(here) : at >= 0 && T !== 'make' ? parade(T, [here]) : ''}`;
    const rows = [['Capital city', CAPITALS[here] ?? p.cap], ['Languages', q ? q[1] : and(p.lang) + (p.more ? ' and more' : '')], ...['people', 'income', 'life', 'climate', 'biomes'].filter(k => k !== T).map(k => [k === 'climate' ? 'Main climate' : k === 'biomes' ? 'Main biome' : THEMES[k].one, show(here, k)])];
    el.innerHTML = top(away) + `<div class="title">${flag(p)}<div><h2>${esc(p.name)}</h2><p>${esc(NOTES[here] || (p.of ? `Part of: ${p.of}` : `In ${CONTINENTS[cont].name}`))}</p></div></div><h3>${T === 'make' ? good : T === 'energy' && upper.source !== 'renew' ? `Electricity from ${POWER[upper.source][2]}` : t.one}</h3>${lead}${facts(rows)}` +
      (made.length ? `<h3>In the world’s top ten for</h3><div class="names forms">${made.map(m => `<button data-good="${m[2]}">${m[1]}<small>${m[0] === 1 ? 'Biggest' : nth(m[0]) + ' biggest'}</small></button>`).join('')}</div>` : '') +
      `<button data-compare class="wide">Compare with another country</button>${invites(here)}` + (shot ? `<div class="story"><div class="lead">${plate('Famous landmark', q[4][0], `photos/${here}-place.jpg`, q[4][1])}</div></div>` : '');
    speech = `${p.name}. ${T === 'quakes' ? (shook[0] || 'No') + ' ' + near : T === 'make' ? `${good}: ${show(here)} of the world’s total` : T === 'energy' && d.mix ? `Its electricity comes from: ${SOURCES.map((s, i) => [s[0], d.mix[i]]).filter(s => s[1] >= .1).sort((p, q) => q[1] - p[1]).map(s => `${s[0]}, ${share(s[1])}`).join('. ')}` : T === 'physical' ? forms.map(s => s.f[0]).join(', ') : `${t.one}: ${show(here)}`}. ${place} ` + rows.filter(x => x[1]).map(x => `${x[0]}: ${x[1]}.`).join(' ');
  }
  if (!calm.matches) dressCard(fresh); el.hidden = false; el.scrollTop = 0;
};
const cardTap = b => {
  const d = b.dataset; if ('back' in d) back4(); else if ('compare' in d) { upper.picking = true; upper.pair = ''; if (!roomy()) page(false); key(); go(cont, here); } else if ('alone' in d) { upper.pair = ''; go(cont, here); } else if (d.good) { upper.good = d.good; enter('make', cont, here); }
  else if (d.s) showSpot(d.s); else if (d.p) choosePlace(d.p); else return false; return true;
};
$('upper').onclick = () => { if (!upper) enter('income'); }; $('lower').onclick = () => { if (upper) { exit(); go('', ''); } };
$('themes').onclick = e => { const b = e.target.closest('button'); if (b) enter(b.dataset.t, cont, here); };
$('near').onclick = e => { const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c === cont && !here ? '' : b.dataset.c; Object.assign(upper, { zone: c, pair: '', picking: false, spot: '' }); go(c, ''); $('list').scrollTop = 0; };
$('search').oninput = () => { ranking(); $('list').scrollTop = 0; }; $('order').onclick = () => { upper.order = upper.order === 'top' ? 'az' : 'top'; ranking(); $('list').scrollTop = 0; };
$('lines').onclick = () => { upper.linesSet = upper.lines = !upper.lines; $('lines').setAttribute('aria-pressed', upper.lines); recolour(); };
$('key').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.coin) { coin = d.coin; try { localStorage.setItem('atlas-coin', coin); } catch {} key(); ranking(); if (!$('card').hidden) study(); } else if (d.band && upper.theme === 'biomes') { const s = Object.keys(BIOMES)[d.band]; if (upper.spot === s) { upper.spot = ''; go('', ''); } else showSpot(s); } else if (d.band) { upper.band = upper.band === +d.band ? -1 : +d.band; key(); recolour(); } else if (d.good) { upper.good = d.good; upper.band = -1; go(cont, here); } else if (d.layer) { upper[d.layer] = !upper[d.layer]; key(); recolour(); } else if (d.s) { if (upper.spot === d.s) { upper.spot = ''; go('', ''); } else showSpot(d.s); } else if (d.src) { upper.source = d.src; upper.band = -1; go(cont, here); } else if ('cancel' in d) { upper.picking = false; key(); } else explain(); };
$('explain').onclick = e => { if (e.target === $('explain') || e.target.closest('button')) $('explain').close(); };

/* ---------- open the atlas ---------- */
const CENTRES = { af: [19, 13], an: [30, -81], as: [88, 50], eu: [20, 54], na: [-103, 46], oc: [136, -31], sa: [-59, -14] };
for (const c in CENTRES) CONTINENTS[c].at = project(...CENTRES[c]);
RELIEFS = Object.entries(RELIEF).flatMap(([k, l]) => l.map(([x, y]) => [k, ...project(x, y)])).sort((p, q) => p[2] - q[2]);
SEANAMES = SEAS.map(([s, x, y]) => [s, ...project(x, y)]);
Promise.all([fetch('data/map.json').then(r => { if (!r.ok) throw 0; return r.json(); }), fetch('data/pictures.json').then(r => r.json()).then(o => Object.assign(sheet, o)), fetch('data/animals.json').then(r => r.json()).then(o => Object.assign(cuts, o)), fetch('data/plates.json').then(r => r.json()).then(o => { for (const [n, box] of Object.entries(o)) { if (THEMES[n.split('-')[1]]) { late[n] = box; continue; } const img = new Image(); img.src = `data/plates/${n}.webp`; plates[n] = { box, img }; } }).catch(() => {}), new Promise((ok, no) => { herd.onload = ok; herd.onerror = no; herd.src = 'data/animals.webp'; }), document.fonts.load('20px Fell'), document.fonts.load('italic 20px Fell'), document.fonts.load('700 20px Andika'), document.fonts.load('20px Andika')]).then(([rows]) => {
  const tone = (t, f) => t.map((v, i) => v + ([255, 244, 218][i] - v) * f);
  for (const p of rows) {
    p.hiP = new Path2D(p.hi); p.loP = new Path2D(p.lo); byId[p.id] = p; const tint = rgb(TINTS[p.tint]);
    p.units = (p.hiParts ? Object.keys(p.hiParts) : [p.cont]).map(c => { const whole = !p.hiParts, hi = whole ? p.hi : p.hiParts[c], lo = whole ? p.lo : p.loParts[c]; return { p, cont: c, whole, lo, hiP: new Path2D(hi), loP: new Path2D(lo), tint: c === 'an' ? rgb(CONTINENTS.an.colour) : tint, pale: tone(tint, .55), lit: rgb(CONTINENTS[c].colour), now: PAPER.slice(), to: PAPER }; });
    units.push(...p.units);
  }
  places = rows; codes = [...new Set(rows.map(p => p.a2).filter(Boolean))].sort(); document.documentElement.style.setProperty('--rows', Math.ceil(codes.length / 16)); ready = true; size(); cam = frame(WORLD, 0); hint(); list();
  const [c, i] = fromHash(); if (wish) enter(wish, c, i, spotWish); else if (c) go(c, i);
  new ResizeObserver(size).observe($('map'));
}).catch(() => { $('hint').textContent = 'The map did not load. Check the internet and open the page again.'; });
requestAnimationFrame(loop);
}
