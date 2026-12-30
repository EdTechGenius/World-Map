// Draws the whole world and each continent once, as pictures, so that slow smart boards only have to show them.
// Run it again after any change to the borders, the colours or the way the land is drawn:  npm run plates
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(import.meta.dirname, '..'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const hook = `requestAnimationFrame(loop);
window.PLATE = (name, wide) => {
  const cont = VIEWS[name] ? name : '', q = { here: '', cont, mode: name.split('-')[1] || '', plain: true, up: THEMES[name.split('-')[1]] && { theme: name.split('-')[1], good: 'wheat', source: 'renew', shakes: false, belt: false, band: -1, lines: /climate|physical|biomes/.test(name) } }, keep = [W, H, dpr, cam]; let box = null;
  // every map size it must serve: smart boards, laptops and iPads, with and without the page beside the map (an upright tablet draws its own)
  if (!cont) { const [x0, y0, x1, y1] = WORLD; box = [x0 - 6000, y0 - 5000, x1 + 6000, y1 + 5000]; W = 1570; H = 1080; }
  else for (const [w, h] of [[1574, 1080], [1574, 940], [1590, 900], [1120, 720], [1120, 768], [964, 820], [840, 768]]) for (const open of [true, false]) { [W, H] = [w, h]; const v = frame(VIEWS[cont], .02, open), t = v.w * h / w, b = [v.x - v.w / 2, v.y - t / 2, v.x + v.w / 2, v.y + t / 2]; box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b; }
  // drawn at the scale of a smart board, so that lines have the right thickness there
  [W, H] = [1574, 1080]; const k = W / (cont ? frame(VIEWS[cont], .02, true) : frame(WORLD, 0, false)).w; W = (box[2] - box[0]) * k; H = (box[3] - box[1]) * k; dpr = Math.min(1.25, wide / W);
  cam = { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, w: box[2] - box[0] }; const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); g = c.getContext('2d'); for (const _ of drawLand(q, 1e9)); [W, H, dpr, cam] = keep;
  return [box.map(Math.round), c.toDataURL('image/webp', .86).split(',')[1], c.width + ' x ' + c.height];
}; }`;
const server = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
  let d = fs.readFileSync(f); if (f.endsWith('js/atlas.js')) d = String(d).replace(/requestAnimationFrame\(loop\);\s*\}\s*$/, () => hook); a.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); a.end(d); }).listen(0);
await new Promise(ok => server.once('listening', ok));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }), out = {}; p.on('pageerror', e => console.error(e.message));
await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction(() => window.PLATE && !/Unrolling/.test(document.getElementById('hint').textContent));
fs.mkdirSync(path.join(root, 'data/plates'), { recursive: true });
for (const n of ['world', 'world-continents', 'world-countries', 'af', 'an', 'as', 'eu', 'na', 'oc', 'sa', 'world-income', 'world-people', 'world-climate', 'world-biomes', 'world-quakes', 'world-tectonics', 'world-physical', 'world-energy', 'world-life']) {
  if (n === 'world-income') { await p.click('#upper'); await p.waitForFunction(() => !document.getElementById('key').hidden); for (const t of ['climate', 'biomes', 'tectonics']) { await p.click(`[data-t=${t}]`); await p.waitForFunction(t => document.querySelector(`#themes [data-t=${t}]`).getAttribute('aria-pressed') === 'true', t); await p.waitForTimeout(1500); } } // loads the figures for years 4 to 6
  const [box, img, size] = await p.evaluate(n => PLATE(n, 2600), n); out[n] = box; fs.writeFileSync(path.join(root, `data/plates/${n}.webp`), Buffer.from(img, 'base64')); console.log(n, size, Math.round(img.length * .75 / 1024) + ' KB'); }
fs.writeFileSync(path.join(root, 'data/plates.json'), JSON.stringify(out)); await b.close(); server.close();
