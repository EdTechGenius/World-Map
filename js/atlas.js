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
let mode = '', cont = '', here = '';          // what is lit, which continent, which country
let cam = { x: 0, y: 0, w: 220000 }, flight = null, dirty = true, W = 1, H = 1, dpr = 1;
const land = $('land'), life = $('life'), g = land.getContext('2d'), a = life.getContext('2d');
const pics = {}, sheet = {}, links = {}, cuts = {}, herd = new Image(); let codes = [];
const art = name => name.startsWith('photos/') ? name : links[name] ||= URL.createObjectURL(new Blob([sheet[name]], { type: 'image/svg+xml' }));
const pic = (name, px = 320) => {               // drawings are turned into bitmaps once, so zooming stays smooth
  if (!pics[name]) { const p = pics[name] = {}, im = new Image(); im.onload = () => { for (const n of [320, 160, 80]) { const c = p[n] = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(im, 0, 0, n, n); } dirty = true; }; im.src = art(name); }
  return pics[name][px * dpr <= 80 ? 80 : px * dpr <= 160 ? 160 : 320];
};

/* ---------- camera ---------- */
const roomy = () => innerWidth > 900;
const frame = (b, pad = .1) => {     // centre a box in the part of the map the card leaves free
  const open = !$('card').hidden, cr = $('card').getBoundingClientRect(), mr = $('map').getBoundingClientRect();
  const right = open && roomy() ? mr.right - cr.left + 14 : 0, bottom = open && !roomy() ? mr.bottom - cr.top + 10 : open ? 66 : 0; // clear of the page, or of the zoom buttons
  const fw = W - right - 40, fh = H - bottom - 40, bw = (b[2] - b[0]) * (1 + pad * 2), bh = (b[3] - b[1]) * (1 + pad * 2);
  const k = Math.min(fw / bw, fh / bh);
  return { x: (b[0] + b[2]) / 2 + right / 2 / k, y: (b[1] + b[3]) / 2 + bottom / 2 / k, w: W / k };
};
const fly = to => {
  const from = { ...cam };
  if (calm.matches) { cam = to; flight = null; dirty = true; return; }
  // One continuous swoop: out, across and in (van Wijk and Nuij's smooth zoom)
  const rho = 1.25, dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy), w0 = from.w, w1 = to.w; let S, at;
  if (d < w0 * 1e-4) { S = Math.log(w1 / w0) / rho; at = s => ({ x: from.x + dx * s / (S || 1), y: from.y + dy * s / (S || 1), w: w0 * Math.exp(rho * s) }); }
  else {
    const r2 = rho * rho, b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d * d) / (2 * w1 * r2 * d);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1); S = (r1 - r0) / rho;
    at = s => { const c = Math.cosh(r0), u = w0 / (r2 * d) * (c * Math.tanh(rho * s + r0) - Math.sinh(r0)); return { x: from.x + u * dx, y: from.y + u * dy, w: w0 * c / Math.cosh(rho * s + r0) }; };
  }
  flight = { at, S, to, t0: performance.now(), ms: Math.min(2600, 700 + Math.abs(S) * 620) };
};
const scr = (x, y) => { const k = W / cam.w; return [(x - cam.x) * k + W / 2, (y - cam.y) * k + H / 2]; };
const unscr = (x, y) => { const k = W / cam.w; return [(x - W / 2) / k + cam.x, (y - H / 2) / k + cam.y]; };

/* ---------- colour ---------- */
const wanted = u => {
  if (here) return u.p.id === here ? u.tint : u.cont === cont || u.p.cont === cont ? u.pale : FADED;
  if (cont) return u.cont !== cont ? FADED : cont === 'an' ? u.lit : u.tint;
  return mode === 'continents' ? u.lit : mode === 'countries' ? u.tint : PAPER;
};
const recolour = origin => {         // the wash spreads outwards from where you tapped
  const now = performance.now(), o = origin || [cam.x, cam.y];
  for (const u of units) { u.from = u.now.slice(); u.to = wanted(u); u.t0 = now + (calm.matches ? 0 : Math.min(900, Math.hypot(u.p.at[0] - o[0], u.p.at[1] - o[1]) / 110000 * 900)); u.busy = true; }
  dirty = true;
};

/* ---------- drawing the land ---------- */
const relief = {
  peak(c, s) { c.beginPath(); c.moveTo(-s, .5 * s); c.lineTo(-.1 * s, -.8 * s); c.lineTo(.9 * s, .5 * s); c.closePath(); c.fillStyle = '#c9b391'; c.fill(); c.beginPath(); c.moveTo(-.1 * s, -.8 * s); c.lineTo(.9 * s, .5 * s); c.lineTo(.15 * s, .5 * s); c.fillStyle = '#8f7660'; c.fill(); c.beginPath(); c.moveTo(-.1 * s, -.8 * s); c.lineTo(-.45 * s, -.28 * s); c.lineTo(-.15 * s, -.4 * s); c.lineTo(.02 * s, -.22 * s); c.lineTo(.3 * s, -.28 * s); c.closePath(); c.fillStyle = '#fffaf0'; c.fill(); c.beginPath(); c.moveTo(-s, .5 * s); c.lineTo(-.1 * s, -.8 * s); c.lineTo(.9 * s, .5 * s); c.stroke(); },
  fir(c, s) { for (const d of [-.45, .45]) { c.beginPath(); c.moveTo(d * s, -.7 * s); c.lineTo((d + .38) * s, .4 * s); c.lineTo((d - .38) * s, .4 * s); c.closePath(); c.fillStyle = '#4a7a5b'; c.fill(); c.stroke(); } },
  tree(c, s) { for (const [x, y] of [[-.4, 0], [.42, .05], [0, -.3]]) { c.beginPath(); c.arc(x * s, y * s, .42 * s, 0, 7); c.fillStyle = '#6d9a54'; c.fill(); c.stroke(); } },
  dune(c, s) { c.beginPath(); c.moveTo(-s, .25 * s); c.quadraticCurveTo(-.4 * s, -.5 * s, .1 * s, .1 * s); c.quadraticCurveTo(.5 * s, -.3 * s, s, .25 * s); c.stroke(); },
};
let RELIEFS = [], SEANAMES = [];
let fine = false, nudged = -1e9; const ghost = $('ghost');
const drawLand = () => {
  const k = W / cam.w, t = performance.now(); let busy = false;
  // While the map is moving, draw a lighter version; the fine detail fades in on landing
  const moving = !!flight || t - nudged < 160 || units.some(u => u.busy && t - u.t0 < 560), close = k > (moving ? .06 : .021);
  if (moving) { fine = false; busy = true; }
  else if (!fine) {
    fine = true;
    if (!calm.matches) { const c = ghost.getContext('2d'); ghost.width = land.width; ghost.height = land.height; c.drawImage(land, 0, 0); ghost.getAnimations().forEach(x => x.cancel()); ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }); }
  }
  const L = cam.x - W / 2 / k, R = cam.x + W / 2 / k, T = cam.y - H / 2 / k, B = cam.y + H / 2 / k, m = 30 / k;
  const seen = places.filter(p => p.full[0] < R + m && p.full[2] > L - m && p.full[1] < B + m && p.full[3] > T - m);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = SEA; g.fillRect(0, 0, W, H);
  const M = () => g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - cam.x * k), dpr * (H / 2 - cam.y * k));
  M(); g.lineJoin = 'round';
  for (const [w, c] of [[30, '#88cbcb'], [18, '#9dd6d3'], [8, '#bfe6df']]) { if (moving && w === 18) continue; g.lineWidth = w / k; g.strokeStyle = c; for (const p of seen) g.stroke(close ? p.hiP : p.loP); }
  for (const u of units) {
    if (u.busy) { const f = Math.max(0, Math.min(1, (t - u.t0) / (calm.matches ? 1 : 520))), e = f * f * (3 - 2 * f); u.now = u.from.map((v, i) => v + (u.to[i] - v) * e); if (f === 1) u.busy = false; else busy = true; }
  }
  const lift = here && byId[here];
  const paint = (p, up) => {
    const near = close || up, path = near ? p.hiP : p.loP;   // the chosen country always gets its best coastline
    // Around the chosen country: one clean ink line, with inlets too narrow to see filled in, like a puzzle piece
    if (up) { g.lineWidth = 9 / k; g.strokeStyle = INK; g.stroke(path); }
    for (const u of p.units) { const part = u.whole ? path : near ? u.hiP : u.loP; g.fillStyle = css(u.now); if (up) { g.lineWidth = 4.5 / k; g.strokeStyle = g.fillStyle; g.stroke(part); } g.fill(part); }
    g.fillStyle = grain; g.fill(path);
    if (fine && (close || (p.full[2] - p.full[0]) * k > 60)) {   // darker wash just inside the border, as if tinted by hand
      g.save(); g.clip(path); g.lineWidth = (up ? 26 : 13) / k; g.strokeStyle = css(p.units[0].now.map(v => v * .8), .38); g.stroke(path); g.restore();
    }
    if (up) { g.lineWidth = .9 / k; g.strokeStyle = css(p.units[0].now.map(v => v * .62), .55); } else { g.lineWidth = (close ? 1.3 : .8) / k; g.strokeStyle = INK; }
    g.stroke(path);
  };
  for (const p of seen) if (p !== lift) paint(p);
  if (lift) { g.save(); g.shadowColor = '#17424d99'; g.shadowBlur = 18 * dpr; g.shadowOffsetY = 9 * dpr; g.fillStyle = '#fff'; g.fill(lift.hiP); g.restore(); paint(lift, true); }
  const s = Math.max(6, Math.min(26, 900 * k)) * (W < 700 ? .75 : 1);
  g.strokeStyle = INK; g.lineCap = 'round'; g.globalAlpha = lift ? .55 : .9;
  for (const [kind, x, y] of RELIEFS) { const [sx, sy] = scr(x, y); if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue; g.setTransform(dpr, 0, 0, dpr, dpr * sx, dpr * sy); g.lineWidth = Math.max(.7, s / 14); relief[kind](g, s); }
  g.globalAlpha = 1;
  return busy;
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
// Beside a big continent name an animal may move over, but it never leaves its own country
const AROUND = [[0, 0]]; for (const d of [30, 50, 70, 95]) for (let i = 0; i < 12; i++) AROUND.push([d * Math.sin(i * Math.PI / 6), d * Math.cos(i * Math.PI / 6)]);
const inside = (p, x, y) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const ok = g.isPointInPath(p.loP, ...unscr(x, y)); g.restore(); return ok; };
const drawLife = t => {
  const k = W / cam.w; a.setTransform(dpr, 0, 0, dpr, 0, 0); a.clearRect(0, 0, W, H); targets = [];
  const edge = $('card').hidden || !roomy() ? W : $('card').offsetLeft, taken = [], big = Math.max(.8, Math.min(1.5, W / 1250));
  const free = (x, y, w, h) => { if (x < 14 || y < 14 || x + w > edge - 14 || y + h > H - 14) return false; for (const r of taken) if (x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]) return false; taken.push([x, y, w, h]); return true; };
  const small = Math.max(16, 17 * big);
  if (!here) for (const [s, x, y] of SEANAMES) { const [sx, sy] = scr(x, y), px = Math.min(34, Math.max(W < 700 ? 11 : 17, 2100 * k)); if (sx > 90 && sx < edge - 90 && sy > 24 && sy < H - 24) text(s, sx, sy, px, { fell: 1, it: 1, c: '#1f5f6b' }); }
  if (!cont && !here && W > 600) {
    const still = calm.matches, p = ((still ? 20000 : t) / 90000) % 1, [x, y] = project(-60 + 44 * p, 40 - 6 * Math.sin(p * 6)), [sx, sy] = scr(x, y), bob = still ? 0 : Math.sin(t / 700) * 1.5, z = 20 * big;
    a.save(); a.translate(sx, sy + bob); a.rotate(still ? 0 : Math.sin(t / 900) * .05); a.lineWidth = 1.3; a.strokeStyle = INK; a.lineJoin = 'round';
    a.fillStyle = '#fff8e8'; for (const [dx, h] of [[-.45, .95], [.3, 1.2]]) { a.beginPath(); a.moveTo(dx * z, -h * z); a.quadraticCurveTo((dx + .75) * z, -.55 * z, dx * z, -.1 * z); a.closePath(); a.fill(); a.stroke(); }
    a.fillStyle = '#b83a2e'; a.beginPath(); a.moveTo(-z, 0); a.lineTo(z, 0); a.quadraticCurveTo(.8 * z, .5 * z, .4 * z, .5 * z); a.lineTo(-.6 * z, .5 * z); a.closePath(); a.fill(); a.stroke(); a.restore();
    const w = project(-118, -34), [wx, wy] = scr(...w), ws = 84 * big; whale = [wx, wy, ws];
    // a whale's tail stands out of the sea, and slaps down under the water when it is tapped
    const [ww, wh] = fit('WHA', ws), sea = wy + ws * .4, up = t < spout ? Math.sin((spout - t) / 1600 * Math.PI) : 0, low = wh * (.12 + up) + (still ? 0 : Math.sin(t / 1100) * 2);
    a.save(); a.beginPath(); a.rect(wx - ws, sea - ws * 2, ws * 2, ws * 2); a.clip(); beast('WHA', wx, sea - wh / 2 + low, ws); a.restore();
    a.lineWidth = 1.6; a.strokeStyle = '#fff8e8'; a.lineCap = 'round'; for (const [n, q] of [[.62, 0], [.4, 5 * big]]) { a.beginPath(); a.ellipse(wx, sea + q, ww * n, 5 * big, 0, .15, Math.PI - .15); a.stroke(); }
    const c = scr(...project(-100, -52)), rr = 34 * big; a.save(); a.translate(c[0], c[1]); a.lineWidth = 1.2; a.strokeStyle = INK;
    for (let i = 0; i < 8; i++) { const q = i % 2 ? .55 : 1; a.save(); a.rotate(i * Math.PI / 4); for (const [sd, f] of [[-1, '#fff8e8'], [1, i ? INK : '#b83a2e']]) { a.beginPath(); a.moveTo(0, 0); a.lineTo(sd * rr * .15, -rr * .24); a.lineTo(0, -rr * q); a.closePath(); a.fillStyle = f; a.fill(); a.stroke(); } a.restore(); }
    text('N', 0, -rr - 11, 17 * big, { fell: 1 }); a.restore();
  } else whale = null;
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
    const r = cont ? 7 * big : 3.5 * big; a.beginPath(); a.arc(x, y, r, 0, 7); a.fillStyle = css(p.units[0].now); a.fill(); a.lineWidth = 1.8; a.strokeStyle = INK; a.stroke(); targets.push([x, y, cont ? 24 : 13, p]);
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
    targets.push([x, y, Math.max(zw, zh) / 2, p]);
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
let lifeAt = 0;
const loop = t => {
  requestAnimationFrame(loop); if (!ready) return;
  if (flight) { const f = Math.min(1, (t - flight.t0) / flight.ms), e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2; cam = f >= 1 ? flight.to : flight.at(Math.max(0, e) * flight.S); if (f >= 1) flight = null; dirty = true; }
  const was = dirty;
  if (dirty) { dirty = false; if (drawLand()) dirty = true; }
  if (was || (!cont && !here && !calm.matches && t - lifeAt > 40)) { lifeAt = t; drawLife(t); }
};
const size = () => { const r = $('map').getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(2, devicePixelRatio || 1); for (const c of [land, life]) { c.width = W * dpr; c.height = H * dpr; } if (ready) { flight = null; cam = target(); } dirty = true; };
const target = () => here ? frame(grow(byId[here].box), .2) : cont ? frame(VIEWS[cont], .02) : frame(WORLD, 0);
const grow = b => { const min = 700, w = Math.max(min, b[2] - b[0]), h = Math.max(min * .7, b[3] - b[1]), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; return [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; };

/* ---------- going places ---------- */
const go = (c, id, origin) => {
  hush(); cont = c; here = id; if (!mode && c) mode = id ? 'countries' : 'continents';
  card(); list(); $('home').hidden = !c; $('about-place').hidden = true; document.body.classList.toggle('has-card', !!c);
  $('hint').hidden = !!c; if (!c) hint();
  recolour(origin || (id ? byId[id].at : c ? CONTINENTS[c].at : null)); fly(target());
  const h = id ? slug(byId[id].name) : c ? CONTINENTS[c].slug : ''; try { if (location.hash.slice(1) !== h) location.hash = h; } catch {}
};
// The page can be put away to leave the whole map clear, and brought back. Choosing any place opens it again.
const page = open => {
  hush(); $('card').hidden = !open; $('about-place').hidden = open; $('about-place').textContent = `About ${here ? byId[here].name : CONTINENTS[cont].name}`;
  document.body.classList.toggle('has-card', open); fly(target()); (open ? $('card') : $('about-place')).focus({ preventScroll: true });
};
const visit = id => go(byId[id].id === 'RUS' && cont === 'as' ? 'as' : byId[id].cont, id);
const light = m => { mode = m; if (cont || here) go('', ''); else { recolour(); list(); hint(); } };
const hint = () => { $('hint').textContent = mode === 'continents' ? 'Tap a continent' : mode === 'countries' ? 'Tap a country' : 'Tap Continents or Countries to colour the map'; };

/* ---------- the red cover ---------- */
const shape = id => { const b = id === 'an' ? [-90000, 40000, 90000, 58000] : id === 'oc' ? box(112, -48, 180, 0) : id === 'na' ? [-92000, -56000, -20000, -10000] : id === 'as' ? box(26, -11, 175, 78) : VIEWS[id], z = Math.max(b[2] - b[0], (b[3] - b[1]) * 1.150);
  return `<svg viewBox="${(b[0] + b[2]) / 2 - z / 2} ${(b[1] + b[3]) / 2 - z / 2.3} ${z} ${z / 1.150}" aria-hidden="true"><path d="${units.filter(u => u.cont === id).map(u => u.lo).join('')}" fill="${CONTINENTS[id].colour}" stroke="${id === 'an' ? INK : CONTINENTS[id].colour}" stroke-width="${z / 90}"/></svg>`; };
const flag = p => { const i = codes.indexOf(p.a2); return i < 0 ? '' : `<span class="flag" style="background-position:${i % 16 / 15 * 100}% ${(i / 16 | 0) / (Math.ceil(codes.length / 16) - 1) * 100}%"></span>`; };
const byName = Object.keys(CONTINENTS).sort((x, y) => CONTINENTS[x].name.localeCompare(CONTINENTS[y].name));
let listed = '';
const list = () => {
  $('mode-continents').setAttribute('aria-pressed', mode === 'continents'); $('mode-countries').setAttribute('aria-pressed', mode === 'countries');
  if (listed !== mode) {
    listed = mode;
    $('list').innerHTML = mode === 'continents' ? byName.map(id => `<button data-c="${id}">${shape(id)}${CONTINENTS[id].name}</button>`).join('')
      : mode === 'countries' ? byName.filter(c => c !== 'an').map(c => `<h3>${CONTINENTS[c].name}</h3>` + places.filter(p => p.cont === c && PAGES[p.id]).map(p => `<button data-p="${p.id}">${flag(p)}${esc(p.name)}</button>`).join('')).join('') : '';
  }
  for (const b of $('list').querySelectorAll('button')) { const on = b.dataset.c ? b.dataset.c === cont : b.dataset.p === here; b.setAttribute('aria-current', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
};

/* ---------- the page that slides in ---------- */
const people = n => { if (n < 50) return 'Hardly anyone'; const r = v => v < 10 ? Math.round(v) : Math.round(v / (v < 100 ? 1 : 10)) * (v < 100 ? 1 : 10);
  if (n >= 9.500e5) { const v = r(n / 1e6); return `About ${v} million`; } return n >= 1000 ? `About ${r(n / 1000)} thousand` : `About ${Math.round(n / 100) * 100 || Math.round(n / 10) * 10}`; };
const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const facts = rows => `<dl class="facts">${rows.filter(r => r[1]).map(([t, d]) => `<div><dt>${t}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`;
const plate = (kind, name, img, say) => `<button class="plate" data-look="${img}" data-name="${esc(name)}" data-say="${esc(say)}"><img src="${art(img)}" alt="${esc(name)}">${kind ? `<i>${kind}</i>` : ''}<b>${esc(name)}</b><small>${esc(say)}</small></button>`;
let speech = '';
const card = () => {
  const el = $('card'); if (!cont) { el.hidden = true; return; }
  const c = CONTINENTS[cont], top = back => `<div class="top"><button data-back>${back}</button>${'speechSynthesis' in window ? '<button data-read>Read to me</button>' : ''}<button data-shut aria-label="Close this page"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button></div>`;
  if (here) {
    const p = byId[here], q = PAGES[here], n = q ? q[0] : people(p.pop), lang = q ? q[1] : and(p.lang) + (p.more ? ' and more' : '');
    const note = NOTES[here] || (p.of ? `Part of: ${p.of}` : `In ${c.name}`);
    const shots = q && PHOTOS[here], info = facts([['People', p.pop || q ? n : ''], ['Language', lang], ['Capital city', CAPITALS[here] ?? p.cap]]);
    if (shots) {
      const words = { place: ['Famous place', q[4][0], 'place-' + here, q[4][1]], animal: ['Animal', ...q[2]], food: ['Food', ...q[3]] };
      const [lead, ...rest] = Object.keys(shots).filter(k => words[k]).map(k => { const w = [...words[k]]; if (shots[k]) w[2] = `photos/${here}-${k}.jpg`; return plate(...w); });
      el.innerHTML = top(`Back to ${c.name}`) + `<div class="title">${flag(p)}<div><h2>${esc(p.name)}</h2><p>${esc(note)}</p></div></div><div class="story${shots.tall ? ' tall' : ''}"><div class="lead">${lead}</div>${info}<div class="rest">${rest.join('')}</div></div>`;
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
  el.hidden = false; el.scrollTop = 0; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
};
const hush = () => { try { speechSynthesis.cancel(); } catch {} };
const read = () => { hush(); try { const u = new SpeechSynthesisUtterance(speech); u.lang = 'en-GB'; u.rate = .85; const v = speechSynthesis.getVoices().find(v => /en.GB/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch {} };

/* ---------- touch, mouse and keys ---------- */
const hit = (x, y) => {
  let best = null, bd = 1e9; for (const [tx, ty, r, p] of targets) { const d = Math.hypot(x - tx, y - ty); if (d < r && d < bd) { bd = d; best = p; } }
  if (best) return { p: best, c: best.cont };
  const w = unscr(x, y); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const u of units) if (u.p.full[0] <= w[0] && u.p.full[2] >= w[0] && u.p.full[1] <= w[1] && u.p.full[3] >= w[1] && g.isPointInPath(u.hiP, ...w)) return { p: u.p, c: u.cont };
};
const tap = (x, y) => {
  if (whale && Math.hypot(x - whale[0], y - whale[1]) < whale[2] * .6) { spout = performance.now() + 1600; return; }
  const h = hit(x, y); if (!h) return; const o = unscr(x, y);
  if (h.c === 'an') return go('an', '', o);
  if (!cont && mode !== 'countries') return go(h.c, '', o);
  if (cont && !here && h.c !== cont && h.p.cont !== cont) return go(h.c, '', o);
  if (h.p.name) go(cont === h.c ? cont : h.p.cont, h.p.id, o);
};
const zoom = (f, x = W / 2, y = H / 2) => { const p = unscr(x, y), w = Math.max(900, Math.min(260000, cam.w * f)), r = w / cam.w; return { x: p[0] + (cam.x - p[0]) * r, y: p[1] + (cam.y - p[1]) * r, w }; };
const clampCam = () => { cam.x = Math.max(-110000, Math.min(110000, cam.x)); cam.y = Math.max(-60000, Math.min(60000, cam.y)); };
const fingers = new Map(); let moved = 0, pinched = false;
life.addEventListener('pointerdown', e => { life.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (fingers.size === 1) { moved = 0; pinched = false; } else pinched = true; });
life.addEventListener('pointermove', e => {
  const was = fingers.get(e.pointerId); if (!was) return; const now = [e.offsetX, e.offsetY], k = W / cam.w;
  moved += Math.hypot(now[0] - was[0], now[1] - was[1]); if (moved < 12) return;
  flight = null;
  if (fingers.size === 2) { const o = [...fingers].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(was[0] - o[0], was[1] - o[1]), d1 = Math.hypot(now[0] - o[0], now[1] - o[1]); if (d1 > 5) cam = zoom(d0 / d1, (now[0] + o[0]) / 2, (now[1] + o[1]) / 2); }
  else if (fingers.size === 1) { cam = { ...cam, x: cam.x - (now[0] - was[0]) / k, y: cam.y - (now[1] - was[1]) / k }; }
  clampCam(); $('home').hidden = false; nudged = performance.now(); fingers.set(e.pointerId, now); dirty = true;
});
const up = e => { if (!fingers.delete(e.pointerId)) return; if (e.type === 'pointerup' && !fingers.size && moved < 12 && !pinched) tap(e.offsetX, e.offsetY); };
life.addEventListener('pointerup', up); life.addEventListener('pointercancel', up);
life.addEventListener('wheel', e => { e.preventDefault(); flight = null; cam = zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004), e.offsetX, e.offsetY); clampCam(); $('home').hidden = false; nudged = performance.now(); dirty = true; }, { passive: false });
$('in').onclick = () => fly(zoom(.55)); $('out').onclick = () => fly(zoom(1.8));
$('home').onclick = () => go('', ''); $('about-place').onclick = () => page(true);
$('mode-continents').onclick = () => light('continents'); $('mode-countries').onclick = () => light('countries');
$('list').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.c ? go(b.dataset.c, '') : visit(b.dataset.p); };
let last = '';
$('surprise').onclick = () => { const l = ORDER.filter(i => i !== here && i !== last), id = l[Math.random() * l.length | 0]; last = id; mode = 'countries'; visit(id); };
$('card').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('back' in b.dataset) here ? go(cont, '') : go('', ''); else if ('shut' in b.dataset) page(false); else if ('read' in b.dataset) read(); else if (b.dataset.p) visit(b.dataset.p);
  else if (b.dataset.look) { $('look-img').src = art(b.dataset.look); $('look-img').alt = $('look-name').textContent = b.dataset.name; $('look-text').textContent = b.dataset.say; $('look').classList.toggle('scene', b.dataset.look.startsWith('place-')); $('look').classList.toggle('photo', b.dataset.look.startsWith('photos/')); $('look').showModal(); }
};
$('credits').onclick = () => $('about').showModal(); $('about').onclick = () => $('about').close();
$('look').onclick = e => { if (e.target === $('look') || e.target === $('look-close')) $('look').close(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('look').open && !$('about').open && cont) here ? go(cont, '') : go('', ''); });
if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); document.addEventListener('fullscreenchange', () => $('full').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'); }
const fromHash = () => { const h = location.hash.slice(1); const c = Object.keys(CONTINENTS).find(i => CONTINENTS[i].slug === h), p = places.find(p => p.name && slug(p.name) === h); return c ? [c, ''] : p ? [p.cont, p.id] : ['', '']; };
addEventListener('hashchange', () => { if (!ready) return; const [c, i] = fromHash(); if (i !== here || (!i && c !== cont)) go(c, i); });

/* ---------- open the atlas ---------- */
const CENTRES = { af: [19, 13], an: [30, -81], as: [88, 50], eu: [20, 54], na: [-103, 46], oc: [136, -31], sa: [-59, -14] };
for (const c in CENTRES) CONTINENTS[c].at = project(...CENTRES[c]);
RELIEFS = Object.entries(RELIEF).flatMap(([k, l]) => l.map(([x, y]) => [k, ...project(x, y)])).sort((p, q) => p[2] - q[2]);
SEANAMES = SEAS.map(([s, x, y]) => [s, ...project(x, y)]);
Promise.all([fetch('data/map.json').then(r => { if (!r.ok) throw 0; return r.json(); }), fetch('data/pictures.json').then(r => r.json()).then(o => Object.assign(sheet, o)), fetch('data/animals.json').then(r => r.json()).then(o => Object.assign(cuts, o)), new Promise((ok, no) => { herd.onload = ok; herd.onerror = no; herd.src = 'data/animals.webp'; }), document.fonts.load('20px Fell'), document.fonts.load('italic 20px Fell'), document.fonts.load('700 20px Andika'), document.fonts.load('20px Andika')]).then(([rows]) => {
  const tone = (t, f) => t.map((v, i) => v + ([255, 244, 218][i] - v) * f);
  for (const p of rows) {
    p.hiP = new Path2D(p.hi); p.loP = new Path2D(p.lo); byId[p.id] = p; const tint = rgb(TINTS[p.tint]);
    p.units = (p.hiParts ? Object.keys(p.hiParts) : [p.cont]).map(c => { const whole = !p.hiParts, hi = whole ? p.hi : p.hiParts[c], lo = whole ? p.lo : p.loParts[c]; return { p, cont: c, whole, lo, hiP: new Path2D(hi), loP: new Path2D(lo), tint: c === 'an' ? rgb(CONTINENTS.an.colour) : tint, pale: tone(tint, .55), lit: rgb(CONTINENTS[c].colour), now: PAPER.slice(), to: PAPER }; });
    units.push(...p.units);
  }
  places = rows; codes = [...new Set(rows.map(p => p.a2).filter(Boolean))].sort(); document.documentElement.style.setProperty('--rows', Math.ceil(codes.length / 16)); ready = true; size(); cam = frame(WORLD, 0); hint(); list();
  const [c, i] = fromHash(); if (c) go(c, i);
  new ResizeObserver(size).observe($('map'));
}).catch(() => { $('hint').textContent = 'The map did not load. Check the internet and open the page again.'; });
requestAnimationFrame(loop);
}
