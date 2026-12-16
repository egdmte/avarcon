// Builds the website from icons/ and site/tags.txt into site/dist.
//   node site/build.mjs          build once
//   node site/build.mjs --serve  build, serve on http://localhost:4828 and rebuild when icons or site files change
import fs from 'fs';
import http from 'http';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), dist = path.join(here, 'dist');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-');

function zip(files) { // plain, uncompressed zip
  const parts = [], index = []; let at = 0;
  for (const [name, text] of files) {
    const n = Buffer.from(name), d = Buffer.from(text), h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x0800, 2); h.writeUInt16LE(0x21, 8); h.writeUInt32LE(zlib.crc32(d), 10); h.writeUInt32LE(d.length, 14); h.writeUInt32LE(d.length, 18); h.writeUInt16LE(n.length, 22);
    const tail = Buffer.alloc(14); tail.writeUInt32LE(at, 10);
    parts.push(Buffer.from('PK\x03\x04'), h, n, d); index.push(Buffer.from('PK\x01\x02\x14\x00'), h, tail, n); at += 30 + n.length + d.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(22);
  end.write('PK\x05\x06'); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}

export function build() {
  const names = fs.readdirSync(path.join(root, 'icons')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4));
  const svg = Object.fromEntries(names.map(n => [n, fs.readFileSync(path.join(root, 'icons', n + '.svg'), 'utf8').trim()]));
  const groups = [], seen = new Set();
  for (const line of fs.readFileSync(path.join(here, 'tags.txt'), 'utf8').split(/\r?\n/)) {
    if (line.startsWith('=')) groups.push({ title: line.slice(1).trim(), icons: [] });
    const m = line.match(/^([\w-]+): (.*)$/);
    if (m && svg[m[1]]) { groups.at(-1).icons.push([m[1], m[2]]); seen.add(m[1]); }
  }
  const rest = names.filter(n => !seen.has(n));
  if (rest.length) groups.push({ title: 'New', icons: rest.map(n => [n, '']) });
  const inline = n => svg[n].replace(' xmlns="http://www.w3.org/2000/svg"', '').replace('<svg', '<svg aria-hidden="true"');
  const drawn = n => inline(n).replaceAll('<path ', '<path pathLength="1" '); // lets CSS draw the lines, see style.css
  const tile = ([n, tags]) => `<li><button class="tile" type="button" id="${n}" data-tags="${esc(tags)}">${inline(n)}<span>${n}</span></button></li>`;
  // One page per language: English at the root, Turkish in tr/. The words are in text.json.
  const text = JSON.parse(fs.readFileSync(path.join(here, 'text.json'), 'utf8')), page = fs.readFileSync(path.join(here, 'page.html'), 'utf8');
  const local = ['mosque', 'simit', 'dolmus', 'tea', 'ferry', 'turkish-coffee', 'tower', 'baklava'].filter(n => svg[n]);
  for (const [lang, base, other, otherUrl, otherName] of [['en', '', 'tr', 'tr/', 'Türkçe'], ['tr', '../', 'en', '../', 'English']]) {
    const t = text[lang], name = g => t.groups[g.title] || g.title;
    const fill = {
      ...Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v.replaceAll('{n}', names.length).replaceAll('{base}', base)])),
      LANG: lang, BASE: base, OTHER: other, OTHERURL: otherUrl, OTHERNAME: otherName, DARK: t.script.dark, SCRIPT: JSON.stringify(t.script).replace(/</g, '\\u003c'),
      LOGO: svg.home ? drawn('home') : '',
      NAV: groups.map(g => `<li><a href="#c-${slug(g.title)}">${name(g)} <span>${g.icons.length}</span></a></li>`).join(''),
      STREET: local.map((n, i) => `<li><button type="button" class="draw" style="--wait:${i * 90}ms" data-open="${n}" aria-label="${t.names[n]}">${drawn(n)}</button></li>`).join(''),
      GROUPS: groups.map(g => `<section id="c-${slug(g.title)}" aria-labelledby="h-${slug(g.title)}"><h2 id="h-${slug(g.title)}">${name(g)}</h2><ul class="tiles">${g.icons.map(tile).join('')}</ul></section>`).join('\n')
    };
    const dir = lang === 'en' ? dist : path.join(dist, lang);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in fill)) throw new Error(`No "${k}" in text.json for ${lang}`); return fill[k]; }));
  }
  const license = fs.readFileSync(path.join(root, 'LICENSE'), 'utf8');
  fs.cpSync(path.join(here, 'fonts'), path.join(dist, 'fonts'), { recursive: true });
  for (const f of ['style.css', 'app.js']) fs.copyFileSync(path.join(here, f), path.join(dist, f));
  fs.writeFileSync(path.join(dist, 'favicon.svg'), svg.home.replace('<svg', '<svg color="#0a6f73"'));
  fs.writeFileSync(path.join(dist, 'license.txt'), license);
  fs.writeFileSync(path.join(dist, 'avarcon-icons.zip'), zip([['avarcon/LICENSE.txt', license], ...names.map(n => [`avarcon/${n}.svg`, svg[n] + '\n'])]));
  return `${names.length} icons in ${groups.length} categories` + (rest.length ? `, without tags: ${rest.join(', ')}` : '');
}

console.log(build());
if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8' };
  let timer; const again = () => { clearTimeout(timer); timer = setTimeout(() => { try { console.log(build()); } catch (e) { console.error(e.message); } }, 400); };
  fs.watch(path.join(root, 'icons'), again); fs.watch(here, (e, f) => f && !f.startsWith('dist') && again());
  http.createServer((q, r) => {
    const f = path.join(dist, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/[\\/]$/, '/index.html'));
    if (!f.startsWith(dist) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return r.writeHead(404).end('Not found');
    r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
  }).listen(4828, '127.0.0.1', () => console.log('http://localhost:4828'));
}
