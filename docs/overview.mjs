// Draws the picture of the whole set for the README, in a light and a dark version.
//   node docs/overview.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), icons = path.join(here, '..', 'icons');
const names = fs.readFileSync(path.join(here, '..', 'site', 'tags.txt'), 'utf8').split(/\r?\n/).map(l => l.match(/^([\w-]+): /)?.[1]).filter(n => n && fs.existsSync(path.join(icons, n + '.svg')));
const cols = 24, step = 52, pad = 24, rows = Math.ceil(names.length / cols), w = cols * step - 20 + pad * 2, h = rows * step - 20 + pad * 2;
const body = names.map((n, i) => `<g transform="translate(${pad + i % cols * step} ${pad + Math.floor(i / cols) * step})">${fs.readFileSync(path.join(icons, n + '.svg'), 'utf8').replace(/<\/?svg[^>]*>/g, '').trim()}</g>`).join('\n');
for (const [name, color] of [['light', '#06292e'], ['dark', '#e6f4f3']]) fs.writeFileSync(path.join(here, `overview-${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" color="${color}">\n${body}\n</svg>\n`);
console.log(`${names.length} icons in the overview`);
