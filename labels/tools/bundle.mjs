// Puts the whole website in one file, for trying it out: node labels/tools/bundle.mjs out.html
import fs from 'fs';
const R = new URL('..', import.meta.url), rd = (f, e = 'utf8') => fs.readFileSync(new URL(f, R), e), uri = (f, t) => `data:${t};base64,${rd(f, 'base64')}`;
const js = s => s.replace(/<\/script/g, '<\\/script'), flags = Object.fromEntries(fs.readdirSync(new URL('flags', R)).map(f => [f.slice(0, -4), uri('flags/' + f, 'image/svg+xml')]));
const app = rd('app.js').replaceAll(/flags\/\$\{([\w.]+)\}\.svg/g, '${FLAGS[$1]}').replaceAll('href="wear.webp"', `href="${uri('wear.webp', 'image/webp')}"`);
const css = rd('style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(${uri(f, 'font/woff2')})`);
let h = rd('index.html').replace(/<link rel="preload"[^>]*>\n/, '').replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`).replace(/<script src=.*<\/script>/, () => `<script>${js([rd('world.js'), rd('icons.js'), rd('words.js'), 'const FLAGS=' + JSON.stringify(flags) + ';', app].join('\n'))}</script>`);
fs.writeFileSync(process.argv[2], h);
