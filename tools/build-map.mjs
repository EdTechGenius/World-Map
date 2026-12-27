// Turns Natural Earth borders into the small, pre-projected data/map.json the atlas draws.
// Usage: npm install && npm run map   (needs internet the first time, to fetch the borders)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { topology } from 'topojson-server';
import { mergeArcs, feature } from 'topojson-client';
import { presimplify } from 'topojson-simplify';
import { geoNaturalEarth1Raw } from 'd3-geo';
import pc from 'polygon-clipping';
const require = createRequire(import.meta.url);
const info = Object.fromEntries(require('world-countries').map(c => [c.cca3, c]));
const SRC = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson';
const cache = process.env.NE_FILE || 'tools/ne_10m.json';
if (!fs.existsSync(cache)) fs.writeFileSync(cache, await (await fetch(SRC)).text());
const ne = JSON.parse(fs.readFileSync(cache));

const SCALE = 40000, LON0 = 11, rad = Math.PI / 180;
const project = ([lon, lat]) => { const [x, y] = geoNaturalEarth1Raw((lon - LON0) * rad, lat * rad); return [Math.round(x * SCALE), Math.round(-y * SCALE)]; };

// Drawn as one country: the whole island of Cyprus; Somalia with Somaliland.
const JOIN = { CYN: 'CYP', CNM: 'CYP', ESB: 'CYP', WSB: 'CYP', SOL: 'SOM', USG: 'CUB', BRT: 'SDN' };
const CODE = { KOS: 'UNK', PSX: 'PSE', SDS: 'SSD', SAH: 'ESH' };
const CONT = { CYP: 'eu', MUS: 'af', SYC: 'af', SHN: 'af', IOT: 'as', MDV: 'as', HMD: 'an', ATF: 'an', SGS: 'an' };
const NAMES = { Africa: 'af', Europe: 'eu', Asia: 'as', 'North America': 'na', 'South America': 'sa', Oceania: 'oc', Antarctica: 'an' };
const centre = r => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of r) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [(a + b) / 2, (c + d) / 2]; };
// West of this line Russia is in Europe, east of it in Asia (Ural mountains and river).
const URAL = [[70, 85], [68, 69], [60.5, 66], [59, 61], [60, 56], [58.5, 52], [50, 50], [46, 40], [10, 40], [10, 85], [70, 85]];

const units = new Map(); // key "ISO|continent" -> polygons
const meta = {};
const add = (iso, cont, polys) => { const k = iso + '|' + cont; units.set(k, (units.get(k) || []).concat(polys)); };
for (const f of ne.features) {
  const p = f.properties; let a = p.ADM0_A3; a = JOIN[a] || CODE[a] || a;
  if (!info[a] && info[p.ISO_A3_EH]) a = p.ISO_A3_EH;
  let polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const cont = CONT[a] || NAMES[p.CONTINENT] || 'as';
  if (!JOIN[p.ADM0_A3] && (!meta[a] || p.TYPE !== 'Dependency' && p.POP_EST > meta[a].p.POP_EST)) meta[a] = { p, cont };
  if (a === 'RUS') {
    const crimea = polys.filter(r => { const [x, y] = centre(r[0]); return x > 32 && x < 36.8 && y > 44 && y < 46.4; });
    add('UKR', 'eu', crimea); polys = polys.filter(r => !crimea.includes(r));
    const west = [], east = [];
    for (const r of polys) { const [x] = centre(r[0]);
      if (r[0].every(q => q[0] > 71 || q[0] < 0)) east.push(r); else if (r[0].every(q => q[0] < 50 && q[0] > 0)) west.push(r);
      else { west.push(...pc.intersection(r, [URAL])); east.push(...pc.difference(r, [URAL])); } }
    add(a, 'eu', west); add(a, 'as', east);
  } else if (a === 'FRA') {
    for (const r of polys) { const [x, y] = centre(r[0]); add(a, y > 40 ? 'eu' : x < -58 ? 'na' : x < -50 ? 'sa' : 'af', [r]); }
  } else if (a === 'MAR') { // the United Nations lists Western Sahara separately, south of 27°40'N
    const south = [[[-20, 20], [-8.67, 20], [-8.67, 27.667], [-20, 27.667], [-20, 20]]];
    add('ESH', 'af', pc.intersection(polys, south)); add(a, 'af', pc.difference(polys, south));
  } else add(a, cont, polys);
}
const feats = [...units].map(([k, polys]) => {
  const [iso, cont] = k.split('|');
  const shifted = polys.map(poly => { const x = centre(poly[0])[0];
    const wrap = (iso === 'RUS' && x < 0) || (cont === 'oc' && x < -165);
    return poly.map(r => r.map(([lo, la]) => project([wrap ? lo + 360 : lo, la]))); });
  return { type: 'Feature', properties: { iso, cont }, geometry: { type: 'MultiPolygon', coordinates: shifted } };
});
const topo = presimplify(topology({ u: { type: 'FeatureCollection', features: feats } }));
const geoms = topo.objects.u.geometries;

// Small countries keep more detail, because the atlas zooms further in on them.
const area = new Map();
const ringArea = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] * r[i][1] - r[i][0] * r[j][1]); return Math.abs(s / 2); };
for (const g of geoms) { const f = feature(topo, g); const A = f.geometry.coordinates.reduce((s, p) => s + ringArea(p[0]), 0); area.set(g.properties.iso, (area.get(g.properties.iso) || 0) + A); }
const arcMin = new Array(topo.arcs.length).fill(Infinity);
for (const g of geoms) g.arcs.flat(2).forEach(i => { const k = i < 0 ? ~i : i; arcMin[k] = Math.min(arcMin[k], area.get(g.properties.iso)); });
const lods = {
  lo: k => 9000,
  hi: k => Math.min(1500, Math.max(3, arcMin[k] / 60000)),
};
const out = {};
for (const [lod, th] of Object.entries(lods)) {
  const arcs = topo.arcs.map((a, k) => { const t = th(k); return a.filter((p, i) => i === 0 || i === a.length - 1 || p[2] >= t).map(p => [p[0], p[1]]); });
  const T = { ...topo, arcs, transform: undefined };
  const enc = (gs, minA) => { const m = mergeArcs(T, gs); const c = feature(T, m).geometry.coordinates; let d = '', best = -1, box = null;
    const all = c.map(p => [p, ringArea(p[0])]).sort((a, b) => b[1] - a[1]);
    for (const [i, [p, A]] of all.entries()) { if (i && A < minA) break;
      p.forEach(r => { if (r.length < 4) return; const start = r[0]; let [x, y] = start; const s = []; for (let j = 1; j < r.length - 1; j++) { const [u, v] = r[j]; if (u === x && v === y) continue; s.push((u - x) + ' ' + (v - y)); x = u; y = v; } if (s.length > 1) d += 'M' + start.join(' ') + 'l' + s.join(' ').replace(/ -/g, '-') + 'z'; }); }
    return d; };
  for (const iso of new Set(geoms.map(g => g.properties.iso))) {
    const gs = geoms.filter(g => g.properties.iso === iso); const o = out[iso] ||= { gs };
    const mn = lod === 'lo' ? 25000 : Math.min(3000, area.get(iso) / 4000);
    o[lod] = enc(gs, mn);
    if (iso === 'RUS' || iso === 'FRA') (o[lod + 'Parts'] = Object.fromEntries(gs.map(g => [g.properties.cont, enc([g], mn)])));
  }
}
// Neighbouring countries never share a colour.
const users = new Map(); geoms.forEach(g => g.arcs.flat(2).forEach(i => { const k = i < 0 ? ~i : i; (users.get(k) || users.set(k, new Set()).get(k)).add(g.properties.iso); }));
const nb = {}; for (const s of users.values()) for (const a of s) for (const b of s) if (a !== b) (nb[a] ||= new Set()).add(b);
const tint = {}, used = [0, 0, 0, 0, 0, 0];
for (const iso of Object.keys(out).sort((a, b) => (nb[b]?.size || 0) - (nb[a]?.size || 0))) {
  const bad = new Set([...(nb[iso] || [])].map(n => tint[n]));
  const pick = [0, 1, 2, 3, 4, 5].filter(i => !bad.has(i)).sort((a, b) => used[a] - used[b])[0] ?? 0; tint[iso] = pick; used[pick]++;
}
const rows = [];
for (const [iso, o] of Object.entries(out)) {
  const m = meta[iso], c = info[iso]; if (!m) continue;
  // the box to zoom to: the mainland plus anything reasonably near it
  const polys = o.gs.flatMap(g => feature(topo, g).geometry.coordinates).map(p => { const xs = p[0].map(q => q[0]), ys = p[0].map(q => q[1]); return { A: ringArea(p[0]), b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; }).sort((a, b) => b.A - a.A);
  const full = polys.reduce((b, p) => [Math.min(b[0], p.b[0]), Math.min(b[1], p.b[1]), Math.max(b[2], p.b[2]), Math.max(b[3], p.b[3])], [1e9, 1e9, -1e9, -1e9]);
  let b = [...polys[0].b];
  for (const p of polys.slice(1)) { if (p.A < polys[0].A * .02) continue; const w = Math.max(b[2] - b[0], b[3] - b[1]) * .6;
    if (p.b[0] < b[2] + w && p.b[2] > b[0] - w && p.b[1] < b[3] + w && p.b[3] > b[1] - w) b = [Math.min(b[0], p.b[0]), Math.min(b[1], p.b[1]), Math.max(b[2], p.b[2]), Math.max(b[3], p.b[3])]; }
  const wrap = m.cont === 'oc' && m.p.LABEL_X < -165;
  const lab = iso === 'CYP' ? project([33.05, 34.98]) : project([m.p.LABEL_X + (wrap ? 360 : 0), m.p.LABEL_Y]);
  const real = c && (c.independent || c.unMember);
  const langs = c ? Object.values(c.languages) : [];
  rows.push({ id: iso, name: c ? (iso === 'TUR' ? 'Türkiye' : c.name.common) : '', a2: c && !['UNK'].includes(iso) ? c.cca2.toLowerCase() : c ? 'xk' : '', cont: m.cont, real: real || ['PSE', 'UNK', 'TWN', 'ESH'].includes(iso) ? 1 : 0,
    of: real || !c || m.p.SOVEREIGNT === c.name.common ? '' : m.p.SOVEREIGNT, cap: c?.capital?.[0] || '', lang: langs.slice(0, 3), more: langs.length > 3 ? 1 : 0, pop: m.p.POP_EST,
    tint: tint[iso], at: lab, box: b, full, hi: o.hi, lo: o.lo, ...(o.hiParts ? { hiParts: o.hiParts, loParts: o.loParts } : {}) });
}
rows.sort((a, b) => a.name.localeCompare(b.name));
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/map.json', '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(rows.length, 'places;', (fs.statSync('data/map.json').size / 1024 | 0) + ' KB; lo', rows.reduce((s, r) => s + r.lo.length, 0) >> 10, 'hi', rows.reduce((s, r) => s + r.hi.length, 0) >> 10);
