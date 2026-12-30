{
const $ = i => document.getElementById(i), INK = '#26323a', TEAL = '#1f4e5f', PAPER = '#f3e3bf', QUIET = '#e6e2d3', SEA = '#b4d2cb';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const pick = l => l[Math.floor(Math.random() * l.length)], mix = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const the = n => /^(United|Netherlands|Philippines|Maldives|Bahamas|Gambia|Seychelles|Comoros|Marshall|Solomon|Dominican|Central African|Republic|Czech)/.test(n) ? 'the ' + n : n, cap = s => s[0].toUpperCase() + s.slice(1);

// ---- the map ----
const project = (lon, lat) => { const l = (lon - 11) * Math.PI / 180, p = lat * Math.PI / 180, q = p * p, r = q * q; return [40000 * l * (.8707 - .131979 * q + r * (-.013791 + r * (.003971 * q - .001529 * r))), -40000 * p * (1.007226 + q * (.015085 + r * (-.044475 + .028874 * q - .005916 * r)))]; };
const WORLD = [-101000, -56000, 104000, 57000], real = PLACES.filter(p => p.r), byId = Object.fromEntries(real.map(p => [p.i, p]));
// Kiribati is spread across the whole Pacific, so its dot goes at the capital
{ const k = byId.KIR, [x, y] = k.x; k.a = [x, y]; k.b = [x - 300, y - 300, x + 300, y + 300]; }
for (const i of ['SLB', 'BHS', 'VUT']) byId[i].a = byId[i].x;   // island groups whose middle is open sea
const units = i => PLACES.filter(p => p.i === i && (p.r || !p.n)), conts = p => [...new Set(units(p.i).filter(u => u.r || p.i === 'RUS').map(u => u.c))];
const FRAME = Object.fromEntries(Object.entries(CONTINENTS).map(([k, { frame: [a, b, c, d] }]) => { const q = []; for (let t = 0; t <= 4; t++) for (let u = 0; u <= 4; u++) q.push(project(a + (c - a) * t / 4, b + (d - b) * u / 4)); const x = q.map(v => v[0]), y = q.map(v => v[1]); return [k, [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]]; }));
const CAT = Object.fromEntries(Object.entries(CONTINENTS).map(([k, c]) => [k, project(...c.at)]));
const grid = []; for (let i = 0; i < SEAS.rle.length; i += 2) for (let n = SEAS.rle[i + 1]; n--;) grid.push(SEAS.rle[i]);
const lonlat = (x, y) => { let a = -90, b = 90; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; project(11, m)[1] > y ? a = m : b = m; } const [w] = project(12, a), lon = x / w + 11; return [lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon, a]; };
const seaAt = (x, y) => { const [lon, lat] = lonlat(x, y), r = Math.min(179, Math.max(0, Math.floor(90 - lat))), c = Math.min(359, Math.max(0, Math.floor(lon + 180))), s = SEAS.list[grid[r * 360 + c]]; return s ? { name: s[0], ocean: s[1] } : { name: '', ocean: 'Pacific' }; };
const oceanPath = {}; const water = o => oceanPath[o] ||= (() => { const p = new Path2D(); for (let r = 0; r < 180; r++) for (let c = 0; c < 360;) { const hit = q => SEAS.list[grid[r * 360 + q]]?.[1] === o; if (!hit(c)) { c++; continue; } let e = c; while (e < 360 && hit(e) && e - c < 30) e++; for (const w of c < 22 ? [0, 360] : [0]) { const [a, t] = project(c - 180 + w, 90 - r), [b] = project(e - 180 + w, 90 - r), [d, u] = project(e - 180 + w, 88.9 - r), [f] = project(c - 180 + w, 88.9 - r); p.moveTo(a, t); p.lineTo(b, t); p.lineTo(d, u); p.lineTo(f, u); p.closePath(); } c = e; } return p; })();

let [cur, nxt] = $('stage').children, view = { x: 0, y: 0, k: .005 }, flying = null, big = 1;
let look = { focus: '', found: '', tried: [], ring: null, ocean: '', town: null, names: false, sea: true, title: true };   // what the map shows
const path = (p, fine) => fine ? p.H ||= new Path2D(p.h) : p.L ||= new Path2D(p.l), span = p => Math.max(p.b[2] - p.b[0], p.b[3] - p.b[1]);
const zoomedIn = () => look.focus && look.focus !== 'an';
const paint = (c, V) => {
  const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'), k = V.k, X = x => (x - V.x) * k + w / 2, Y = y => (y - V.y) * k + h / 2, seen = p => X(p.b[2]) > -20 && X(p.b[0]) < w + 20 && Y(p.b[3]) > -20 && Y(p.b[1]) < h + 20, fine = k > .009;
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = SEA; g.fillRect(0, 0, w, h); const land = () => g.setTransform(d * k, 0, 0, d * k, d * (w / 2 - V.x * k), d * (h / 2 - V.y * k)); land(); g.lineJoin = 'round';
  if (look.ocean) { g.fillStyle = '#e9f5ee'; g.fill(water(look.ocean)); }
  const top = p => p.i === look.found ? 2 : look.tried.includes(p.i) ? 1 : 0, list = PLACES.filter(seen).sort((a, b) => top(a) - top(b));
  for (const p of list) { const t = top(p), q = path(p, fine); g.fillStyle = t === 2 ? '#fffaf0' : !look.focus || p.c === look.focus || (p.i === look.found) ? CONTINENTS[p.c].colour : QUIET; g.fill(q); g.lineWidth = (t ? 2 + t / 2 : 1.2) * big / k; g.strokeStyle = t ? INK : '#fbf4e2'; g.stroke(q); }
  g.setTransform(d, 0, 0, d, 0, 0); g.strokeStyle = TEAL; g.lineWidth = 1.5 * big; g.setLineDash([7, 7]); g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(w, Y(0)); g.stroke(); g.setLineDash([]);
  if (zoomedIn()) for (const p of list) if (p.r && p.c === look.focus && span(p) * k < 16) { const t = top(p); g.beginPath(); g.arc(X(p.a[0]), Y(p.a[1]), (t ? 10 : 7) * big, 0, 7); g.fillStyle = t === 2 ? '#fffaf0' : CONTINENTS[p.c].colour; g.fill(); g.lineWidth = (t ? 3 : 2) * big; g.strokeStyle = INK; g.stroke(); }
  if (look.town) { const [x, y] = look.town; g.beginPath(); g.arc(X(x), Y(y), 7 * big, 0, 7); g.fillStyle = TEAL; g.fill(); g.lineWidth = 3 * big; g.strokeStyle = '#fff'; g.stroke(); }
  if (look.ring) { const p = look.ring; g.beginPath(); g.arc(X(p.a[0]), Y(p.a[1]), Math.max(34 * big, span(p) * k * .62), 0, 7); g.lineWidth = 9 * big; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 4 * big; g.strokeStyle = INK; g.stroke(); }
};
const scr = ([x, y]) => [(x - view.x) * view.k + innerWidth / 2, (y - view.y) * view.k + innerHeight / 2], un = (X, Y) => [(X - innerWidth / 2) / view.k + view.x, (Y - innerHeight / 2) / view.k + view.y];
const pane = () => { const w = innerWidth, h = innerHeight; if (at === 'home') return w > 599 ? { l: 20, r: w - 20, t: w > 900 ? 80 : 90, b: h - Math.max(250, h * .36) } : { l: 8, r: w - 8, t: 60, b: h - 470 };
  return w > 900 ? { l: w >= 1700 ? 480 : 364, t: w >= 1700 ? 120 : 92, r: w - 26, b: h - $('say').offsetHeight - 50 } : { l: 12, t: $('side').offsetHeight + 18, r: w - 12, b: h - $('say').offsetHeight - 90 }; };
const frame = b => { const p = pane(), k = Math.min((p.r - p.l) / (b[2] - b[0]), Math.max(60, p.b - p.t) / (b[3] - b[1])); return { x: (b[0] + b[2]) / 2 - ((p.l + p.r) / 2 - innerWidth / 2) / k, y: (b[1] + b[3]) / 2 - ((p.t + p.b) / 2 - innerHeight / 2) / k, k }; };
const around = (p, m) => { const s = Math.max(span(p), 900) * m, b = p.b; return frame([b[0] - s, b[1] - s, b[2] + s, b[3] + s]); };

// Words on the map
const ruler = document.createElement('canvas').getContext('2d'), wide = (t, f) => { ruler.font = f; return ruler.measureText(t).width; };
const words = () => {
  const N = $('names'), taken = []; N.replaceChildren(); const add = (t, xy, c) => { const s = document.createElement('span'), [x, y] = scr(xy); s.textContent = t; s.className = c; s.style.left = x + 'px'; s.style.top = y + 'px'; N.append(s); return s; };
  const free = (x, y, w, h) => { const S = $('side').getBoundingClientRect(), B = $('say').firstElementChild.getBoundingClientRect(), T = $('tools').getBoundingClientRect(); if ([S, B, T].some(r => r.width && x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + h > r.top - 4)) return false; if (taken.some(r => x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1])) return false; taken.push([x, y, w, h]); return true; };
  if (!look.focus && look.title) { for (const c in CAT) if (at !== 'home' || c !== 'an') add(CONTINENTS[c].name, CAT[c], ''); if (look.sea) for (const o in OCEANS) for (const q of OCEANS[o].at) add(OCEANS[o].name, project(...q), 'sea' + (o === look.ocean || at === 'game' ? ' must' : '')); }
  for (const i of [...look.tried, look.found]) if (byId[i]) { const p = byId[i], s = add(p.n, p.a, 'place'), r = s.getBoundingClientRect(); taken.push([r.x, r.y, r.width, r.height]); }
  if (look.town && look.town[2]) { const s = add(look.town[2], look.town, 'town'), r = s.getBoundingClientRect(); taken.push([r.x, r.y, r.width, r.height]); }
  if (look.focus === 'af' || look.focus === 'sa') { const q = [look.focus === 'af' ? -9500 : -33500, 0], [x, y] = scr(q); if (free(x - 40, y - 30, 80, 26)) add('Equator', q, 'sea line must'); }
  if (look.names && look.focus) { const f = (innerWidth >= 1700 ? 23 : innerWidth < 600 ? 15 : 17), F = f + 'px Andika';
    for (const p of real.filter(p => p.c === look.focus && p.i !== look.found).sort((a, b) => span(b) - span(a))) { const [x, y] = scr(p.a), w = wide(p.n, F) + 14, dot = span(p) * view.k < 16; if (x < 0 || y < 0 || x + (dot ? w + 12 : w / 2) > innerWidth || y > innerHeight) continue;
      if (dot ? free(x + 12, y - f * .6, w, f * 1.2) : w < (p.b[2] - p.b[0]) * view.k * 1.25 && free(x - w / 2, y - f * .6, w, f * 1.2)) add(p.n, p.a, 'land' + (dot ? ' side' : '')); } }
};
// Each move uses two finished pictures, where we are and where we are going, so that slow whiteboards only have to slide and stretch them.
const settle = () => { if (!flying) return; const f = flying; flying = null; f.forEach(a => a.cancel()); [cur, nxt] = [nxt, cur]; cur.style.opacity = 1; nxt.style.opacity = 0; $('names').style.opacity = 1; words(); };
const redraw = () => { settle(); paint(cur, view); words(); };
const fly = to => {
  settle(); const from = view; view = to; big = innerWidth >= 1700 ? 1.5 : 1;
  if (still() || document.hidden) { paint(cur, view); words(); return; }
  paint(nxt, to); $('names').style.opacity = 0; const inward = to.k >= from.k; cur.style.zIndex = inward ? 0 : 1; nxt.style.zIndex = inward ? 1 : 0;
  const N = 30, r = Math.log(to.k / from.k), A = [], B = [], cx = innerWidth / 2, cy = innerHeight / 2;
  for (let i = 0; i <= N; i++) { const q = i / N, e = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2, k = from.k * Math.exp(r * e), m = Math.abs(r) < .01 ? e : (1 / k - 1 / from.k) / (1 / to.k - 1 / from.k), x = from.x + (to.x - from.x) * m, y = from.y + (to.y - from.y) * m, f = Math.min(1, Math.max(0, (q - .3) / .4));
    const T = V => `translate(${cx * (1 - k / V.k) + (V.x - x) * k}px,${cy * (1 - k / V.k) + (V.y - y) * k}px) scale(${k / V.k})`; A.push({ transform: T(from), opacity: inward ? 1 : 1 - f }); B.push({ transform: T(to), opacity: inward ? f : 1 }); }
  nxt.style.opacity = 1; const o = { duration: 950, fill: 'both' }, a = cur.animate(A, o), b = nxt.animate(B, o), mine = flying = [a, b]; b.onfinish = () => { if (flying === mine) settle(); };
};
const under = (x, y) => { const g = nxt.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const l = PLACES.filter(p => x >= p.b[0] && x <= p.b[2] && y >= p.b[1] && y <= p.b[3] && g.isPointInPath(path(p, true), x, y)); g.restore(); return l.sort((a, b) => span(a) - span(b))[0]; };
// The land within a few pixels of a tap, nearest first, for islands and thin countries
const reach = (x, y, px) => { const l = []; for (let d = 6; d <= px; d += 6) for (let t = 0; t < 12; t++) { const p = under(x + Math.cos(t * .5236) * d / view.k, y + Math.sin(t * .5236) * d / view.k); if (p && !l.includes(p)) l.push(p); } return l; };
// Which country was meant? Small ones are given room, and the map moves closer where several are crowded together.
const choose = (X, Y) => {
  const [x, y] = un(X, Y), hit = under(x, y) || reach(x, y, 26)[0], size = p => span(p) * view.k, far = p => Math.hypot(p.a[0] - x, p.a[1] - y) * view.k, near = real.filter(p => p.c === look.focus && size(p) < 44 && far(p) < 38).sort((a, b) => far(a) - far(b)), first = near[0];
  if (!first) return { hit }; if (hit?.r && size(hit) >= 44 && far(first) > 15) return { hit };
  const crowd = near.length > 1 || (hit?.r && hit !== first);
  if (crowd && view.k < .1 && !(hit === first && size(hit) > 24)) { const p = pane(), k = Math.min(.13, view.k * 3.5), [a, b] = first.a; return { closer: { k, x: (a + x) / 2 - ((p.l + p.r) / 2 - innerWidth / 2) / k, y: (b + y) / 2 - ((p.t + p.b) / 2 - innerHeight / 2) / k } }; }
  return { hit: far(first) < 24 || !hit?.r ? first : hit };
};

// ---- the labels ----
const SHAPES = ['M160 0Q170 0 180 7L304 84Q320 94 320 112V540Q320 560 300 560H20Q0 560 0 540V112Q0 94 16 84L140 7Q150 0 160 0Z', 'M0 132A160 132 0 0 1 320 132V530L290 560H30L0 530Z', 'M62 0H258L320 62V424A13 13 0 0 0 320 450V540Q320 560 300 560H20Q0 560 0 540V450A13 13 0 0 0 0 424V62Z',
  'M24 0H296Q320 0 320 24V500Q320 560 260 560H60Q0 560 0 500V24Q0 0 24 0Z', 'M34 0H286A34 34 0 0 0 320 34V526A34 34 0 0 0 286 560H34A34 34 0 0 0 0 526V34A34 34 0 0 0 34 0Z', 'M90 0H230Q250 0 262 16L320 90V540L300 560H20L0 540V90L58 16Q70 0 90 0Z'];
const PRINTS = ['<path d="M-9 0L9 18M-9 -18L27 18M9 -18L27 0" stroke="#f3e3bf" stroke-width="5"/>', '<circle cx="5" cy="5" r="2.2" fill="#f3e3bf"/><circle cx="14" cy="14" r="2.2" fill="#f3e3bf"/>', '<path d="M0 4H18M0 13H18" stroke="#f3e3bf" stroke-width="2.4"/>', '<path d="M0 0H9V9H18V18H9V9H0Z" fill="#f3e3bf"/>', '<path d="M0 14L9 5L18 14" fill="none" stroke="#f3e3bf" stroke-width="3"/>', '<path d="M4 0V18M13 0V18" stroke="#f3e3bf" stroke-width="3"/>'];
const PLANE = 'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z';
let uid = 0; const SLAB = '800 100px Rokkitt', shapeOf = s => [...s].reduce((n, c) => n * 7 + c.charCodeAt(0), 3) % 6;
const outline = (c, x, y, w, h) => { const b = FRAME[c], k = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])); return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${b[0]} ${b[1]} ${b[2] - b[0]} ${b[3] - b[1]}">${`<path d="${PLACES.filter(p => p.c === c && span(p) > 700).map(p => p.l).join('')}" fill="${TEAL}" stroke="${TEAL}" stroke-width="${1 / k}"/>`}</svg>`; };
const picture = (l, x, y, w, h) => l.flag ? `<image href="flags/${l.flag}.svg" x="${x}" y="${y}" width="${w}" height="${h}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${INK}" stroke-width="1.5"/>`
  : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e4efe6" stroke="${INK}" stroke-width="1.5"/>` + (l.cont ? outline(l.cont, x + 8, y + 8, w - 16, h - 16) : `<g transform="translate(${x + w / 2 - h * .36} ${y + h * .14}) scale(${h * .03})" fill="none" stroke="${TEAL}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICON[l.icon]}</g>`);
const title = (t, mid, base, room, size, F = 'middle') => { let z = Math.min(size, room * 100 / wide(t, SLAB)); const w = t.split(' '); if (z > size * .6 || w.length < 2) return `<text class="name" x="${mid}" y="${base - (size - z) * .3}" font-size="${z}" text-anchor="${F}">${esc(t)}</text>`;
  const two = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).sort((a, b) => Math.max(...a.map(s => s.length)) - Math.max(...b.map(s => s.length)))[0]; z = Math.min(size * .56, room * 100 / Math.max(...two.map(s => wide(s, SLAB)))); return two.map((s, i) => `<text class="name" x="${mid}" y="${base + (i - 1) * z * .92 + z * .12}" font-size="${z}" text-anchor="${F}">${esc(s)}</text>`).join(''); };
const pen = (t, x, y, room, size) => t ? `<text class="pen" x="${x}" y="${y}" font-size="${Math.min(size, room * 20 / wide(t, '20px "Patrick Hand"'))}">${esc(t)}</text>` : '';
const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="23" fill="${PAPER}"/><circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#b98a2e" stroke-width="5"/><circle cx="${x}" cy="${y}" r="14" fill="#5c4a36"/>`;
const postmark = (l, x, y, s, waves) => { if (!l.mark) return ''; const [a, b] = l.mark.map(t => t.toUpperCase()), u = ++uid, z = (t, r) => Math.min(18, r * 100 / wide(t, SLAB)); return `<g transform="translate(${x} ${y}) rotate(-13) scale(${s})"><g class="mark" fill="none" stroke="${TEAL}" stroke-width="3"><circle r="60" fill="#f6e8c8e8"/><circle r="54" stroke-width="1.5"/><path d="M-57 -16H57M-57 16H57" stroke-width="2"/>${waves ? '<path d="M66 -24q9 -9 18 0t18 0 18 0M66 -8q9 -9 18 0t18 0 18 0M66 8q9 -9 18 0t18 0 18 0M66 24q9 -9 18 0t18 0 18 0" stroke-width="2.5"/>' : ''}<g stroke="none" fill="${TEAL}" text-anchor="middle" class="name"><text y="9" font-size="26">Delivered</text><path id="u${u}" d="M-39 0A39 39 0 0 1 39 0" fill="none"/><path id="v${u}" d="M-50 0A50 50 0 0 0 50 0" fill="none"/><text font-size="${z(a, 108)}"><textPath href="#u${u}" startOffset="50%">${esc(a)}</textPath></text><text font-size="${z(b, 120)}"><textPath href="#v${u}" startOffset="50%">${esc(b)}</textPath></text></g></g></g>`; };
// l: { seed, colour, flag | cont | icon, title, rows: [[name, value], [name, value]], foot: [name, big], mark, told }
const tall = (l, string = true) => {
  const s = l.shape ?? shapeOf(l.seed), d = SHAPES[s], u = ++uid, c = l.colour || TEAL, on = l.colour ? INK : '#f6e8c8', sides = s === 2 ? 20 : s === 1 || s === 4 ? 12 : 0;
  const row = (y, [a, b]) => `<text x="28" y="${y + 28}" font-size="17">${esc(a)}</text>${pen(b, 136, y + 30, 158, 26)}`;
  return `<svg class="label" viewBox="0 0 320 560" role="img" aria-label="${esc(l.told)}"><defs><clipPath id="c${u}"><path d="${d}"/></clipPath><pattern id="p${u}" width="18" height="18" patternUnits="userSpaceOnUse">${PRINTS[s]}</pattern></defs>
${string ? '<path d="M160 40C142 8 150 -30 154 -64M160 40C180 6 170 -34 164 -64" fill="none" stroke="#8a6a3c" stroke-width="3.5"/>' : ''}<path d="${d}" fill="${PAPER}" stroke="#fdf8ea" stroke-width="11" stroke-linejoin="round"/><g clip-path="url(#c${u})"><path d="M0 0H320V104H0ZM0 516H320V560H0Z" fill="${c}"/>${sides ? `<path d="M0 0H${sides}V560H0ZM${320 - sides} 0H320V560H${320 - sides}Z" fill="${c}"/>` : ''}<path d="M0 84H320V104H0Z" fill="url(#p${u})"/><image href="wear.webp" width="320" height="560"/></g><path d="${d}" fill="none" stroke="#a98c58" stroke-width="1.5"/>${eye(160, 44)}
${[0, 1].map(i => `<path d="${PLANE}" transform="translate(${i ? 202 : 94} 50) scale(${i ? 1 : -1} 1) translate(${i ? 0 : -24} 0)" fill="${on}"/>`).join('')}
${l.title ? picture(l, 62, 118, 196, 147) : picture(l, 36, 122, 248, 186)}<g fill="${INK}">${l.title ? title(l.title, 160, 320, 272, 62) : ''}${l.lines ? l.lines.map((t, i) => `<text class="pen" x="160" y="${372 + i * 40}" font-size="42" text-anchor="middle">${esc(t)}</text>`).join('') : `<path d="M26 338H294M26 382H294M128 338V426" stroke="${INK}" stroke-width="2"/>`}${s === 2 ? `<path d="M16 437H304" stroke="${INK}" stroke-width="5" stroke-dasharray="0 11" stroke-linecap="round"/>` : `<path d="M26 426H294" stroke="${INK}" stroke-width="2"/>`}${l.lines ? '' : row(339, l.rows[0]) + row(383, l.rows[1])}
${l.foot ? `${l.foot[0].split(' ').map((w, i) => `<text x="28" y="${468 + i * 20}" font-size="17">${w}</text>`).join('')}<text class="name" x="288" y="505" font-size="${Math.min(84, 188 * 100 / wide(l.foot[1], SLAB))}" text-anchor="end">${esc(l.foot[1])}</text>` : ''}</g><text class="name" x="160" y="545" font-size="23" text-anchor="middle" fill="${on}">Luggage label</text>${postmark(l, 232, 178, .95, true)}</svg>`;
};
const flat = l => { const d = 'M30 0H352Q360 0 360 8V132Q360 140 352 140H30L0 110V30Z', u = ++uid, c = l.colour || TEAL, s = shapeOf(l.seed), rows = l.title ? l.rows : l.rows, y = l.title ? 52 : 32;
  return `<svg class="label" viewBox="0 0 360 140" role="img" aria-label="${esc(l.told)}"><defs><clipPath id="c${u}"><path d="${d}"/></clipPath><pattern id="p${u}" width="18" height="18" patternUnits="userSpaceOnUse">${PRINTS[s]}</pattern></defs><path d="${d}" fill="${PAPER}" stroke="#fdf8ea" stroke-width="7" stroke-linejoin="round"/><g clip-path="url(#c${u})"><path d="M0 0H60V140H0Z" fill="${c}"/><path d="M50 0H60V140H50Z" fill="url(#p${u})"/><image href="wear.webp" width="360" height="630"/></g><path d="${d}" fill="none" stroke="#a98c58" stroke-width="1.5"/>${eye(25, 70)}${picture(l, 70, 35, 94, 70)}<g fill="${INK}">${l.title ? title(l.title, 176, 40, 172, 34, 'start') : ''}${rows.map(([a, b], i) => `<path d="M176 ${y + i * 41}H346" stroke="${INK}"/><text x="176" y="${y + 15 + i * 41}" font-size="13">${esc(a)}</text>${pen(b, 176, y + 36 + i * 41, 168, 21)}`).join('')}</g>${postmark(l, 112, 72, .66)}</svg>`; };
const contName = p => and(conts(p).sort((a, b) => (b === p.c) - (a === p.c)).map(c => CONTINENTS[c].name));
const code = p => p.t ? ['Airport code', p.t] : ['Country code', p.i === 'UNK' ? 'XKX' : p.i];
const countryLabel = (p, know = true, mark) => ({ seed: p.i, colour: know && CONTINENTS[p.c].colour, flag: p.f, title: p.n, rows: [['Capital city', p.q || 'Not shown'], ['Continent', know ? contName(p) : '']], foot: code(p), mark: mark && [p.q || p.n, p.q ? p.n : 'Delivered'], told: `Label for ${p.n}. ${p.q ? `Capital city: ${p.q}. ` : ''}${know ? `Continent: ${contName(p)}.` : ''}${mark ? ' Delivered.' : ''}` });
const contLabel = (c, know = true, mark) => ({ seed: c, colour: know && CONTINENTS[c].colour, cont: c, title: CONTINENTS[c].name, rows: [['What is it?', 'A continent'], ['Size', know ? CONTINENTS[c].size : '']], foot: ['Out of', '7'], mark: mark && [CONTINENTS[c].name, 'Continent'], told: `Label for ${CONTINENTS[c].name}, a continent.` });
const oceanLabel = (o, know = true, mark) => ({ seed: o, colour: know && '#8fbfc4', icon: 'waves', title: OCEANS[o].name, rows: [['What is it?', 'An ocean'], ['Size', know ? OCEANS[o].size : '']], foot: ['Out of', '5'], mark: mark && [OCEANS[o].name, 'Ocean'], told: `Label for the ${OCEANS[o].name}.` });
const jobLabel = () => { const j = job, w = game.won; if (j.type === 'cont') return contLabel(j.id, w, w); if (j.type === 'ocean') return oceanLabel(j.id, w, w); const p = byId[j.id]; if (w || j.type === 'name') return countryLabel(p, w || game.knows, w);
  const know = game.knows, base = { seed: p.i, colour: know && CONTINENTS[p.c].colour, foot: ['Airport code', '?'] }, rows = [['Country', ''], ['Continent', know ? contName(p) : '']]; return j.type === 'flag' ? { ...base, flag: p.f, title: '', rows, told: 'A label with only a flag on it. Find the country.' } : { ...base, icon: 'landmark', title: p.q, rows, told: `A label for the capital city ${p.q}. Find the country.` }; };
const hang = l => { $('tag').innerHTML = l ? innerWidth > 900 ? tall(l) : flat(l) : ''; };

// ---- what children have collected, kept on this device only ----
const KEY = 'luggage-labels'; let got = []; try { got = JSON.parse(localStorage.getItem(KEY)) || []; } catch {} if (!Array.isArray(got)) got = [];
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(got)); } catch {} };

// ---- the screens ----
let at = 'home', year = 1, where = '', game = {}, job = null, showNames = true, chosen = null;
const button = (i, t, f, only) => ({ i, t, f, only }), put = (el, l) => { el.replaceChildren(...l.map(b => { const e = document.createElement('button'); e.className = 'go' + (b.only ? ' icon' : ''); e.innerHTML = b.i === 'arrow-right' ? esc(b.t) + icon(b.i) : (b.i ? icon(b.i) : '') + (b.only ? '' : `<span>${esc(b.t)}</span>`); if (b.only) e.setAttribute('aria-label', b.t); e.onclick = b.f; return e; })); };
const hush = () => window.speechSynthesis?.cancel();
const read = () => { if (!window.speechSynthesis) return; hush(); const u = new SpeechSynthesisUtterance([at === 'game' && !game.won ? jobLabel().told : '', $('words').textContent].join(' ')); u.lang = 'en-GB'; u.rate = .9; speechSynthesis.speak(u); };
const say = (t, l = [], flag = '') => { hush(); $('words').textContent = t; $('mini').hidden = !flag; if (flag) $('mini').src = `flags/${flag}.svg`; put($('acts'), [button('volume-2', 'Read aloud', read, 1), ...l]); $('say').hidden = false; document.documentElement.style.setProperty('--sayh', $('say').offsetHeight + 'px'); };
const zoom = f => { settle(); const p = pane(), X = (p.l + p.r) / 2, Y = (p.t + p.b) / 2, [x, y] = un(X, Y), k = Math.min(.16, Math.max(frame(WORLD).k, view.k * f)); fly({ k, x: x - (X - innerWidth / 2) / k, y: y - (Y - innerHeight / 2) / k }); };
const plus = () => [button('plus', 'Zoom in', () => zoom(1.8), 1), button('minus', 'Zoom out', () => zoom(1 / 1.8), 1)];
const screen = (s, t) => { at = s; hush(); document.body.className = 'at-' + s + (s === 'rack' || s === 'end' ? ' paged' : ''); $('home').hidden = s !== 'home'; $('page').hidden = s !== 'rack' && s !== 'end'; $('side').hidden = !/game|where|explore/.test(s); $('names').hidden = $('stage').hidden = s === 'rack' || s === 'end'; $('say').hidden = true; $('title').textContent = t; $('done').textContent = ''; hang(null); look = { focus: '', found: '', tried: [], ring: null, ocean: '', town: null, names: false, sea: true, title: true }; };
const homeButton = () => button('house', 'Home', home, innerWidth < 600);

const home = () => {
  screen('home', ''); look.sea = false; const T = [['Years 1 and 2', 'Continents', 'and oceans', { icon: 'globe' }, 0], ['Years 3 and 4', 'Countries', 'and capitals', { flag: 'ke' }, 1], ['Years 5 and 6', 'Flags and', 'capitals', { icon: 'landmark' }, 2]];
  const small = innerWidth < 600; $('home').innerHTML = '<h1>Luggage labels</h1><div>' + T.map(([y, a, b, l, s]) => `<button>${small ? flat({ ...l, seed: y, title: y, rows: [['Find', a + ' ' + b]], told: `${y}: ${a} ${b}` }) : tall({ ...l, seed: y, shape: s, title: y, lines: [a, b], foot: null, told: `${y}: ${a} ${b}` }, false).replace('</svg>', `<text class="name" x="160" y="488" font-size="50" text-anchor="middle" fill="${INK}">Start</text></svg>`)}</button>`).join('') + '</div>';
  [...$('home').querySelectorAll('button')].forEach((b, i) => b.onclick = () => { year = i; i ? destination() : begin(''); });
  put($('tools'), [button('map', 'Explore the map', explore), button('luggage', 'My labels', rack)]); fly(frame(WORLD));
};

const destination = () => { screen('where', 'Where shall we go?'); put($('tools'), [homeButton()]); say('Tap a continent for its suitcases, or take suitcases from all over the world.', [button('globe', 'Whole world', () => begin(''))]); fly(frame(WORLD)); };

const begin = c => {
  where = c; let l;
  if (!year) l = mix([...mix(Object.keys(CONTINENTS)).slice(0, 3).map(id => ({ type: 'cont', id })), ...mix(Object.keys(OCEANS)).slice(0, 2).map(id => ({ type: 'ocean', id }))]);
  else { const pool = (year === 1 ? FIRST.map(i => byId[i]) : real.filter(p => !NOT_ASKED.includes(p.i))).filter(p => !c || conts(p).includes(c)), fresh = [...mix(pool.filter(p => !got.includes(p.i))), ...mix(pool.filter(p => got.includes(p.i)))].slice(0, 5);
    l = fresh.map((p, n) => ({ type: year === 1 ? 'name' : (n % 2 || TWINS.includes(p.i)) && p.q && !p.q.startsWith(p.n) ? 'capital' : TWINS.includes(p.i) ? 'name' : 'flag', id: p.i })); }
  game = { list: l, n: 0, first: 0 }; next();
};
const next = () => {
  job = game.list[game.n]; Object.assign(game, { won: false, wrong: 0, clues: 0, knows: false }); screen('game', job.type === 'capital' ? 'Whose capital is this?' : job.type === 'flag' ? 'Whose flag is this?' : 'Where does this suitcase go?');
  look.title = showNames || year > 0; if (where) { look.focus = where; game.knows = true; } show(); say(ask(), tips()); fly(frame(where ? FRAME[where] : WORLD));
};
const ask = () => ({ cont: 'Read the label, then tap the continent.', ocean: 'Read the label, then tap the ocean.', name: look.focus ? `Find ${the(byId[job.id].n)} on the map.` : 'Tap the continent this suitcase is going to.', flag: look.focus ? 'Tap the country that flies this flag.' : 'Tap the continent this flag belongs to.', capital: look.focus ? `Tap the country with the capital ${byId[job.id].q}.` : `Tap the continent where you would find ${byId[job.id]?.q}.` })[job.type];
const tips = () => [button('lightbulb', 'Clue', clue)];
const show = () => {
  hang(jobLabel()); $('done').textContent = `Suitcase ${game.n + 1} of ${game.list.length}`; const T = [homeButton(), ...plus()];
  if (year && look.focus && !where && !game.won) T.push(button('globe', 'World', () => { look.focus = ''; look.tried = []; look.ring = null; show(); say(ask(), tips()); fly(frame(WORLD)); }, innerWidth < 600));
  if (!year && !game.won) T.push(button(showNames ? 'eye-off' : 'eye', showNames ? 'Hide names' : 'Show names', () => { showNames = !showNames; look.title = showNames; show(); redraw(); }, innerWidth < 600)); put($('tools'), T);
};
const side = p => { const l = p.g.map(i => the(byId[i].n)); return l.length > 5 ? `It shares a border with ${l.length} countries, including ${and(mix(l).slice(0, 2))}.` : l.length ? `It shares a border with ${and(l)}.` : 'The sea is all around it.'; };
const town = p => { if (!p.q || !p.x || p.q.startsWith(p.n) || span(p) < 900 || under(...p.x)?.i !== p.i) return ''; const b = p.b, x = (p.x[0] - (b[0] + b[2]) / 2) / (b[2] - b[0]) * 2, y = (p.x[1] - (b[1] + b[3]) / 2) / (b[3] - b[1]) * 2, w = p.i in CAPITAL_IS ? CAPITAL_IS[p.i] : [y < -.4 ? 'north' : y > .4 ? 'south' : '', x < -.4 ? 'west' : x > .4 ? 'east' : ''].filter(Boolean).join('-'); return w && `Its capital, ${p.q}, is ${w === 'middle' ? 'near the middle' : 'in the ' + w} of the country.`; };
const facts = p => [town(p), p.k ? 'It is landlocked, which means it has no sea coast.' : '', side(p), `It is in ${p.s}.`].filter(Boolean);
const clue = () => { const j = job, n = game.clues++; if (j.type === 'cont') return say(CONTINENTS[j.id].clue, tips()); if (j.type === 'ocean') return say(OCEANS[j.id].clue, tips()); const p = byId[j.id], who = j.type === 'name' ? cap(the(p.n)) : 'This country';
  if (!look.focus) return say(n ? `Look in ${contName(p)}. It is ${CONTINENTS[p.c].where}.` : `${who} is in ${p.s}.`, tips());
  const l = [`${who} is in ${p.s}.`, side(p).replace('It shares', who + ' shares').replace('around it', 'around ' + who.replace('This', 'this')), ...(p.k ? [`${who} is landlocked, which means it has no sea coast.`] : []), ...(j.type === 'name' ? [] : [`The country is ${the(p.n)}.`])]; say(l[n % l.length], tips()); };
const way = (a, b) => { const x = b[0] - a[0], y = a[1] - b[1]; return ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'][(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8]; };
const no = n => pick(NO.filter(s => s !== game.said)).replace('X', n), target = () => job.type === 'cont' ? CAT[job.id] : job.type === 'ocean' ? OCEANS[job.id].at.map(q => project(...q))[0] : byId[job.id].a;
const win = t => { game.won = true; if (!game.wrong) game.first++; got = [...new Set([...got, job.id])]; keep(); look.ring = null; look.tried = []; look.title = true; const last = game.n + 1 === game.list.length; show(); document.body.classList.add('stamped'); say(t, [button('arrow-right', last ? 'Finish' : 'Next', () => { game.n++; last ? finish() : next(); })]); };
const yes = n => pick(YES).replace('X', n);

const play = (X, Y) => {
  if (game.won) return; settle(); const [x, y] = un(X, Y), j = job;
  if (!year) { const hit = under(x, y), sea = !hit && seaAt(x, y); if (Math.abs(y) > 57500) return;
    if (j.type === 'cont') { const c = CONTINENTS[j.id]; if (hit?.c === j.id) { look.focus = j.id; win(`${yes(c.name)} ${c.why}`); fly(frame(FRAME[j.id])); return; } game.wrong++; const s = hit ? `${no(CONTINENTS[hit.c].name)} ` : `That is water: the ${OCEANS[sea.ocean].name}. A continent is a very large area of land. `; return say(s + (game.wrong > 1 ? c.clue : hit ? `${c.name} is ${c.where}.` : `Look for ${c.name}.`), tips()); }
    const o = OCEANS[j.id]; if (sea && sea.ocean === j.id) { look.ocean = j.id; win(`${cap(yes('the ' + o.name))} ${sea.name ? `You tapped the ${sea.name}, which joins it. ` : ''}${o.why}`); return redraw(); } game.wrong++;
    return say((hit ? `That is land: ${CONTINENTS[hit.c].name}. An ocean is a very large area of salt water. ` : `${no('the ' + OCEANS[sea.ocean].name)} `) + (game.wrong > 1 || !hit ? o.clue : `Look for the ${o.name}.`), tips()); }
  const p = byId[j.id];
  if (!look.focus) { const hit = under(x, y); if (!hit) return say(`That is the ${seaAt(x, y).name || OCEANS[seaAt(x, y).ocean].name}. Tap one of the coloured continents.`, tips());
    if (conts(p).includes(hit.c)) { game.knows = true; look.focus = hit.c; show(); say(`Yes, it is going to ${CONTINENTS[hit.c].name}. ${ask()}`, tips()); return fly(frame(FRAME[hit.c])); }
    game.wrong++; return say(`${no(CONTINENTS[hit.c].name)} ${j.type === 'name' ? cap(the(p.n)) : 'This country'} is ${game.wrong > 1 ? `in the continent ${CONTINENTS[p.c].where}` : 'in a different continent'}.`, tips()); }
  const thin = Math.min(p.b[2] - p.b[0], p.b[3] - p.b[1]) * view.k < 60, on = under(x, y), sure = on?.i === p.i || ((thin || !on) && reach(x, y, on ? 14 : 26).some(q => q.i === p.i));
  const { hit, closer } = sure ? { hit: p } : choose(X, Y); if (closer) { say(`The countries here are small, so the map has moved closer. ${ask()}`, tips()); return fly(closer); }
  if (!hit) { const s = seaAt(x, y); return say(`That is the ${s.name || OCEANS[s.ocean].name}. ${ask()}`, tips()); }
  if (hit.i === p.i) { look.found = p.i; look.town = p.x && !p.q?.startsWith(p.n) ? [...p.x, p.q] : null; const f = facts(p); win(`${j.type === 'capital' ? `Yes, ${p.q} is the capital of ${the(p.n)}.` : j.type === 'flag' ? `Yes, this is the flag of ${the(p.n)}.` : cap(yes(the(p.n)))} ${pick(f.slice(0, -1))} ${f.at(-1)}`.replace(/ +/g, ' ')); return fly(around(units(p.i).filter(u => u.c === look.focus)[0] || p, span(p) < 900 ? 3 : .8)); }
  if (hit.c !== look.focus) return say(`${no(the(hit.n || byId[hit.i]?.n || 'part of another country'))} It is in ${CONTINENTS[hit.c].name}, so stay in the coloured continent.`, tips());
  if (!hit.r) return say(`That is ${hit.n ? `${the(hit.n)}, which belongs to ${the(hit.of)}` : 'part of ' + the(byId[hit.i]?.n || 'another country')}. ${ask()}`, tips());
  game.wrong++; look.tried = [hit.i]; const d = way(hit.a, p.a), next = p.g.includes(hit.i), n = the(hit.n); let t = no(n);
  if (game.wrong > 2) { look.ring = p; t += ` The circle shows where to look.`; if (scr(p.a).some((v, i) => v < 40 || v > [innerWidth, innerHeight][i] - 40)) { say(t, tips()); redraw(); return fly(frame(FRAME[look.focus])); } }
  else { if (j.type === 'capital' && hit.q) t += ` Its capital is ${hit.q}, not ${p.q}.`; if (j.type === 'flag') t += ' Compare its flag with the one on the label.'; t += next ? ` You are very close. Look ${d}.` : ` Look further ${d}.`; }
  redraw(); say(t, tips(), j.type === 'flag' ? hit.f : '');
};

const finish = () => {
  screen('end', ''); put($('tools'), [button('house', 'Home', home)]); const l = game.list.map(j => j.type === 'cont' ? contLabel(j.id) : j.type === 'ocean' ? oceanLabel(j.id) : countryLabel(byId[j.id])), spots = [[132, 150, -5], [306, 134, 3], [480, 156, -2], [654, 132, 4], [828, 152, -4]];
  const c = '#9a5a33', D = '#6d3c20'; $('page').innerHTML = `<div class="end"><h1 style="margin-right:0">Every suitcase has arrived</h1><svg class="case" viewBox="0 0 960 590" role="img" aria-label="A leather suitcase covered with the labels you delivered"><path d="M380 74V38Q380 14 406 14H554Q580 14 580 38V74" fill="none" stroke="${D}" stroke-width="24"/><rect x="20" y="70" width="920" height="490" rx="44" fill="${c}"/><rect x="20" y="70" width="920" height="490" rx="44" fill="none" stroke="${D}" stroke-width="8"/><rect x="42" y="92" width="876" height="446" rx="30" fill="none" stroke="#e2b98a" stroke-width="3" stroke-dasharray="12 9"/>${[[20, 70, 0], [940, 70, 90], [940, 560, 180], [20, 560, 270]].map(([x, y, r]) => `<path d="M0 44Q0 0 44 0H112Q104 104 0 112Z" transform="translate(${x} ${y}) rotate(${r})" fill="${D}"/>`).join('')}<path d="M20 500H940" stroke="${D}" stroke-width="6"/>${[250, 690].map(x => `<rect x="${x - 34}" y="478" width="68" height="50" rx="8" fill="#d9b25a" stroke="${D}" stroke-width="4"/><circle cx="${x}" cy="500" r="7" fill="${D}"/><path d="M${x} 502V514" stroke="${D}" stroke-width="5"/>`).join('')}${l.map((q, i) => `<g transform="translate(${spots[i][0]} ${spots[i][1] + 160}) rotate(${spots[i][2]}) translate(-77 -135)">${tall(q, false).replace('<svg class="label"', '<svg class="label" width="154" height="270"')}</g>`).join('')}</svg><p>${game.first === l.length ? 'You found all five on the first try.' : game.first ? `You found ${game.first} of ${l.length} without a wrong turn.` : 'You kept looking until you found them all.'}</p><div class="row"></div></div>`;
  put($('page').querySelector('.row'), [button('rotate-ccw', 'Five more', () => begin(where)), button('luggage', 'My labels', rack)]); $('page').scrollTop = 0; $('page').focus();
};

const rack = () => {
  screen('rack', ''); put($('tools'), [button('house', 'Home', home), button('map', 'Explore', explore, innerWidth < 600)]); const n = real.filter(p => got.includes(p.i)).length, P = $('page');
  P.innerHTML = `<h1>My labels</h1><p>${n ? `You have delivered to ${n} of ${real.length - NOT_ASKED.length} countries.` : 'Labels appear here when you deliver a suitcase.'} Tap a place to see it on the map.</p>` + [['', 'Continents and oceans'], ...Object.entries(CONTINENTS).filter(c => c[0] !== 'an').map(([k, c]) => [k, c.name])].map(([k, name]) => { const l = k ? real.filter(p => p.c === k).sort((a, b) => a.n.localeCompare(b.n)).map(p => [p.i, p.n, p.f]) : [...Object.entries(CONTINENTS), ...Object.entries(OCEANS)].map(([i, c]) => [i, c.name, '']); return `<h2>${k ? `<i style="background:${CONTINENTS[k].colour}"></i>` : ''}${name}<small>${l.filter(q => got.includes(q[0])).length} of ${l.filter(q => !NOT_ASKED.includes(q[0])).length}</small></h2><div class="rack">${l.map(([i, t, f]) => `<button data-i="${i}"${got.includes(i) ? '' : ' class="not"'} aria-label="${esc(t)}${got.includes(i) ? ', delivered' : ', not delivered yet'}">${got.includes(i) ? f ? `<img src="flags/${f}.svg" alt="" loading="lazy">` : icon('check') : ''}<span>${esc(t)}</span></button>`).join('')}</div>`; }).join('') + (got.length ? '<div class="row" style="margin-top:34px"></div>' : '');
  if (got.length) put(P.lastElementChild, [button('x', 'Clear all labels', () => $('sure').showModal())]); P.querySelectorAll('.rack svg').forEach(s => s.style.width = '26px'); P.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = b.dataset.i; explore(); visit(i); }); P.scrollTop = 0; P.focus();
};
$('sure-no').onclick = () => $('sure').close(); $('sure-yes').onclick = () => { got = []; keep(); $('sure').close(); rack(); };

const explore = () => { screen('explore', 'Explore the map'); look.names = true; chosen = null; put($('tools'), [homeButton(), ...plus()]); say('Tap a continent or an ocean to find out about it.'); fly(frame(WORLD)); };
const visit = i => { chosen = i; look.found = ''; look.town = null; look.ocean = ''; put($('tools'), [homeButton(), ...plus(), button('globe', 'World', explore, innerWidth < 600)]);
  if (OCEANS[i]) { look.focus = ''; hang(oceanLabel(i)); look.ocean = i; say(OCEANS[i].why); return fly(frame(WORLD)); }
  if (CONTINENTS[i]) { look.focus = i; hang(contLabel(i)); say(CONTINENTS[i].why + (i === 'an' ? '' : ' Tap a country.')); return fly(frame(FRAME[i])); }
  const p = byId[i]; look.focus = p.c; look.found = i; look.town = p.x && !p.q?.startsWith(p.n) ? [...p.x, p.q] : null; hang(countryLabel(p)); say(facts(p).slice(-3).reverse().join(' ')); fly(around(p, span(p) < 900 ? 3 : .8)); };
const wander = (X, Y) => { settle(); const [x, y] = un(X, Y); if (!look.focus) { const hit = under(x, y); return visit(hit ? hit.c : seaAt(x, y).ocean); }
  const { hit, closer } = choose(X, Y); if (closer) { say('The countries here are small, so the map has moved closer. Tap one.'); return fly(closer); } if (!hit) { const s = seaAt(x, y); return say(`This is the ${s.name ? s.name + '. It is joined to the ' + OCEANS[s.ocean].name : OCEANS[s.ocean].name}.`); }
  if (hit.c !== look.focus) return visit(hit.c); if (hit.r) return visit(hit.i); say(hit.i === 'ATA' ? CONTINENTS.an.why : `This is ${hit.n ? `${the(hit.n)}, which belongs to ${the(hit.of)}` : 'part of ' + the(byId[hit.i]?.n || 'another country')}.`); };

$('stage').addEventListener('click', e => { const X = e.clientX, Y = e.clientY; if (at === 'game') return play(X, Y); if (at === 'explore') return wander(X, Y); settle(); const hit = under(...un(X, Y)); if (at === 'where') { if (hit && hit.c !== 'an') begin(hit.c); else say(hit ? 'Antarctica has no countries. Tap another continent, or choose the whole world.' : 'That is the sea. Tap a coloured continent, or choose the whole world.', [button('globe', 'Whole world', () => begin(''))]); } });
let size; addEventListener('resize', () => { clearTimeout(size); size = setTimeout(() => { if (at === 'home') return home(); if (at === 'rack' || at === 'end') return; if (at === 'game') { hang(jobLabel()); show(); } else if (chosen) hang(OCEANS[chosen] ? oceanLabel(chosen) : CONTINENTS[chosen] ? contLabel(chosen) : countryLabel(byId[chosen])); settle(); view = look.found ? around(byId[look.found], .8) : frame(look.focus ? FRAME[look.focus] : WORLD); redraw(); }, 150); });
big = innerWidth >= 1700 ? 1.5 : 1; Promise.all(['800 40px Rokkitt', '26px "Patrick Hand"', '20px Andika', '700 20px Andika'].map(f => document.fonts.load(f))).catch(() => {}).then(() => { screen('home', ''); view = frame(WORLD); look.sea = false; paint(cur, view); nxt.style.opacity = 0; home(); });
window.ATLAS = { state: () => ({ at, job, game, look, view, chosen, got }), scr: i => scr(byId[i] ? byId[i].a : CAT[i] || project(...OCEANS[i].at[0])), byId, real, town, side, set: l => { game.list = l; game.n = 0; next(); }, begin: (y, c) => { year = y; begin(c); }, visit, explore };   // for the tests
}
