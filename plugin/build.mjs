// Puts the icons and their search words into the plugin window.
//   node plugin/build.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const turkish = JSON.parse(read('site/text.json')).tr.groups, groups = [];
const left = new Set(fs.readdirSync(path.join(root, 'icons')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4))), total = left.size;
const icon = (name, tags) => { left.delete(name); return [name, tags, read(`icons/${name}.svg`).trim()]; };
for (const line of read('site/tags.txt').split(/\r?\n/)) {
  if (line.startsWith('=')) { const en = line.slice(1).trim(); groups.push({ en, tr: turkish[en] || en, icons: [] }); }
  const m = line.match(/^([\w-]+): (.*)$/);
  if (m && left.has(m[1])) groups.at(-1).icons.push(icon(m[1], m[2]));
}
if (left.size) groups.push({ en: 'New', tr: turkish.New, icons: [...left].map(n => icon(n, '')) });
fs.writeFileSync(path.join(here, 'ui.html'), read('plugin/ui.template.html').replace('__GROUPS__', () => JSON.stringify(groups).replace(/</g, '\\u003c')));
console.log(`${total} icons in the Figma plugin`);
