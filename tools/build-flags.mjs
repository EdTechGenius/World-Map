// Makes data/flags.webp: every flag on one sheet, 16 across, in the order the atlas works out from data/map.json.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const codes = [...new Set(JSON.parse(fs.readFileSync('data/map.json')).map(p => p.a2).filter(Boolean))].sort();
const rows = Math.ceil(codes.length / 16), b = await chromium.launch(), page = await b.newPage();
const url = await page.evaluate(async ([svgs, rows]) => {
  const c = document.createElement('canvas'); c.width = 16 * 144; c.height = rows * 108; const x = c.getContext('2d');
  await Promise.all(svgs.map(async (s, i) => { const im = new Image(); im.src = 'data:image/svg+xml;base64,' + s; await im.decode(); x.drawImage(im, i % 16 * 144, (i / 16 | 0) * 108, 144, 108); }));
  return c.toDataURL('image/webp', .9);
}, [codes.map(c => fs.readFileSync(`node_modules/flag-icons/flags/4x3/${c}.svg`).toString('base64')), rows]);
fs.writeFileSync('data/flags.webp', Buffer.from(url.split(',')[1], 'base64')); await b.close();
console.log(codes.length, 'flags');
