// Builds labels/world.js (map, facts, capitals, airports, seas) and copies the flags.
// Usage: node labels/tools/build-world.mjs FOLDER
// FOLDER holds: pop.json (Natural Earth 10m populated places), marine50.json (Natural Earth 50m marine areas),
// air.csv (OurAirports airports.csv), world-countries/ and flag-icons/ (the npm packages, unpacked).
import fs from 'node:fs'; import path from 'node:path';
const G = process.argv[2], L = path.join(import.meta.dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(G, f)));
const M = Object.values(JSON.parse(fs.readFileSync(path.join(L, '../data/map.json')))), W = Object.fromEntries(read('world-countries/package/countries.json').map(c => [c.cca3, c]));
export const project = (lon, lat) => { const l = (lon - 11) * Math.PI / 180, p = lat * Math.PI / 180, q = p * p, r = q * q; return [40000 * l * (.8707 - .131979 * q + r * (-.013791 + r * (.003971 * q - .001529 * r))), -40000 * p * (1.007226 + q * (.015085 + r * (-.044475 + .028874 * q - .005916 * r)))]; };
const km = (a, b, c, d) => { const r = Math.PI / 180, s = Math.sin((d - b) * r / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin((c - a) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); };
const plain = s => s.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
// Names and choices that differ from the country list. ISR and PSE show no capital, because the status of Jerusalem is disputed.
const CAP = { ISR: '', PSE: '', NRU: '', LKA: 'Sri Jayawardenepura Kotte', MNG: 'Ulaanbaatar', SWZ: 'Mbabane', KIR: 'Tarawa', LUX: 'Luxembourg City', USA: 'Washington, D.C.', SMR: 'San Marino', ESH: '', GRD: 'St George’s', ATG: 'St John’s' };
const REGION = { 'South-Eastern Asia': 'South-East Asia', 'Southeast Europe': 'South-East Europe', 'Middle Africa': 'Central Africa', Caribbean: 'the Caribbean', 'Australia and New Zealand': 'the south-west Pacific' };
const pops = read('pop.json').features.map(f => f.properties).filter(p => /Admin-0/.test(p.featurecla) || p.adm0cap);
const csv = fs.readFileSync(path.join(G, 'air.csv'), 'utf8').split('\n').map(l => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(m => m[2] ?? m[1])), H = csv[0];
const air = csv.slice(1).map(r => Object.fromEntries(H.map((h, i) => [h, r[i]]))).filter(a => a.iata_code?.length === 3 && a.scheduled_service === 'yes' && /large|medium/.test(a.type));
// Where a capital has more than one large airport, or its main airport is nearer another town: checked by hand
const AIR = { GBR: 'LHR', FRA: 'CDG', JPN: 'HND', USA: 'IAD', CHN: 'PEK', RUS: 'SVO', KOR: 'ICN', ITA: 'FCO', BRA: 'BSB', ARG: 'EZE', IRN: 'IKA', IDN: 'CGK', THA: 'BKK', MYS: 'KUL', SWE: 'ARN', BEL: 'BRU', CYP: 'LCA', ROU: 'OTP', ZAF: 'JNB', JOR: 'AMM', TWN: 'TPE', LKA: 'CMB', CIV: 'ABJ', UKR: 'KBP', UNK: 'PRN', ISR: 'TLV', NRU: 'INU' };
// Capitals that Natural Earth has not caught up with
const PLACE = { BDI: [29.93, -3.43], UNK: [21.17, 42.67] };
const report = [], out = [];
const nice = s => s.replace(/'/g, '’');
const real = M.filter(p => p.real && p.name), names = Object.fromEntries(real.map(p => [p.id, nice(p.name)]));
for (const p of M) {
  const o = { i: p.id, n: nice(p.name || ''), c: p.cont, r: p.real && p.name ? 1 : 0, a: p.at, b: p.box, l: p.lo, h: p.hi }; if (p.of) o.of = p.of; out.push(o); if (!o.r) continue;
  const w = W[p.id]; o.f = p.a2; o.s = REGION[w.subregion] || w.subregion; o.k = w.landlocked ? 1 : 0; o.m = w.area; o.g = p.id === 'LKA' ? [] : w.borders.map(b => b === 'UNK' || names[b] ? b : '').filter(b => names[b]);
  const cap = CAP[p.id] ?? nice(p.cap), here = pops.filter(q => q.adm0_a3 === p.id || q.iso_a2 === w.cca2 || q.sov_a3 === p.id);
  if (AIR[p.id]) o.t = AIR[p.id];
  if (!cap) continue; o.q = cap;
  const hit = here.find(q => [q.name, q.nameascii, q.namealt].some(n => n && plain(n) === plain(cap))) || here.find(q => plain(cap).includes(plain(q.nameascii)) || plain(q.nameascii).includes(plain(cap)));
  if (!hit) { report.push(`${p.name}: list says ${cap}, Natural Earth says ${here.map(q => q.name + ' (' + q.featurecla + ')').join(', ') || 'nothing'}`); }
  const at = PLACE[p.id] ? { longitude: PLACE[p.id][0], latitude: PLACE[p.id][1] } : hit || here.find(q => q.adm0cap) || here[0]; if (!at) continue; o.x = project(at.longitude, at.latitude).map(Math.round);
  const near = air.map(a => [a, km(at.longitude, at.latitude, +a.longitude_deg, +a.latitude_deg)]).filter(([a, d]) => d < 75 && a.iso_country === w.cca2).sort((a, b) => (/large/.test(b[0].type) - /large/.test(a[0].type)) || a[1] - b[1]);
  if (!o.t && near[0]) o.t = near[0][0].iata_code; o.near = near.slice(0, 3).map(([a, d]) => a.iata_code + ' ' + Math.round(d)).join(', ');
}
// Seas: a one-degree grid, each square holding the Natural Earth sea it lies in
const PARENT = [['Southern', /southern ocean|weddell|ross|scotia|bellings|amundsen sea|drake/i], ['Arctic', /arctic|beaufort|chukchi|kara|laptev|barents|white sea|greenland sea|baffin|melville|amundsen gulf|north western|hudson|james bay|ungava/i], ['Indian', /indian|arabian|bengal|red sea|persian|aden|oman|andaman|laccadive|mozambique|mannar|kutch|australian bight|timor/i], ['Pacific', /pacific|philippine|tasman|china|alaska|okhotsk|coral|japan|celebes|sulu|banda|java|yellow|arafura|thailand|bering|carpentaria|california|barrier|plenty|molucca|bismarck|solomon|tonkin|malacca|singapore|makassar|ceram|inner sea$|taiwan|luzon|cook|bristol bay|shelikhova|bo hai|panam|korea/i], ['Atlantic', /./]];
const seas = read('marine50.json').features.filter(f => !/river|caspian/i.test(f.properties.name)), list = [], idx = {};
const inside = (x, y, r) => { let n = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) n ^= 1; } return n; };
const EN = { 'Golfo de California': 'Gulf of California', 'Bahía de Campeche': 'Bay of Campeche', 'Golfe du Lion': 'Gulf of Lion', 'Golfo San Jorge': 'San Jorge Gulf', 'Golfo de Panamá': 'Gulf of Panama', 'Río de la Plata': 'River Plate', 'Inner Seas': 'sea off the west coast of Scotland', 'The North Western Passages': 'North-West Passage' };
const boxes = seas.map(f => { const P = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, v = P.flat(2); return { P, n: f.properties.name, a: Math.min(...v.map(q => q[0])), b: Math.min(...v.map(q => q[1])), c: Math.max(...v.map(q => q[0])), d: Math.max(...v.map(q => q[1])) }; });
const grid = Array.from({ length: 180 }, (_, r) => Array.from({ length: 360 }, (_, c) => { const x = c - 179.5, y = 89.5 - r, got = boxes.filter(b => x >= b.a && x <= b.c && y >= b.b && y <= b.d && b.P.some(p => p.reduce((s, k) => s ^ inside(x, y, k), 0))).sort((p, q) => (p.c - p.a) * (p.d - p.b) - (q.c - q.a) * (q.d - q.b))[0]; if (!got) return -1; const n = got.n; if (!(n in idx)) { idx[n] = list.length; const t = PARENT.find(p => p[1].test(n))[0]; list.push([/ocean/i.test(n) ? '' : EN[n] || n, t]); } return idx[n]; }));
for (let k = 0; k < 40; k++) { const old = grid.map(r => [...r]); let left = 0; for (let r = 0; r < 180; r++) for (let c = 0; c < 360; c++) if (old[r][c] < 0) { const g = [[r, (c + 1) % 360], [r, (c + 359) % 360], [r + 1, c], [r - 1, c]].map(([a, b]) => old[a]?.[b] ?? -1).find(v => v >= 0); if (g !== undefined) grid[r][c] = g; else left = 1; } if (!left) break; }
const rle = grid.flat().reduce((s, v) => { const e = s.at(-1); e && e[0] === v ? e[1]++ : s.push([v, 1]); return s; }, []).flat();
fs.writeFileSync(path.join(L, 'world.js'), '// Made by tools/build-world.mjs. Do not edit by hand.\nconst PLACES=' + JSON.stringify(out.map(({ near, ...o }) => o)) + ';\nconst SEAS=' + JSON.stringify({ list, rle }) + ';\n');
for (const o of out) if (o.r) fs.copyFileSync(path.join(G, `flag-icons/package/flags/4x3/${o.f}.svg`), path.join(L, `flags/${o.f}.svg`));
console.log('capitals that do not match:\n' + report.join('\n')); console.log('no airport:', out.filter(o => o.r && !o.t).map(o => o.n).join(', '));
console.log(out.filter(o => o.t).map(o => `${o.q} ${o.t} [${o.near}]`).join('; ')); console.log('no place for capital:', out.filter(o => o.q && !o.x).map(o => o.n).join()); console.log(fs.statSync(path.join(L, 'world.js')).size >> 10, 'KB', list.length, 'seas');
