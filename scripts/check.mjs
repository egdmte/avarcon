#!/usr/bin/env node
// Checks the icon set: drawing rules, search words, counts in the READMEs, and near-copies.
// node scripts/check.mjs          errors stop the run (exit code 1), warnings are listed
// node scripts/check.mjs --strict warnings count as errors too
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const strict = process.argv.includes('--strict');
const errors = [], warnings = [];
const error = (where, what) => errors.push(`${where}: ${what}`);
const warn = (where, what) => warnings.push(`${where}: ${what}`);

const SIZE = 32;        // every icon is drawn on a 32 × 32 frame
const MARGIN = 2;       // artwork, including the stroke, stays this far from the edge
const SAME = 0.9;       // two icons that overlap this much are near-copies

const names = fs.readdirSync(path.join(root, 'icons')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();

// ---------- geometry: sample every shape into points, so we can measure and compare ----------
const num = s => (s.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) || []).map(Number);
function pathPoints(d) {
  const pts = [], at = (x, y) => pts.push([x, y]);
  let c = [0, 0], start = [0, 0], prev = null;
  const line = (q) => { for (let t = 1 / 8; t <= 1.0001; t += 1 / 8) at(c[0] + (q[0] - c[0]) * t, c[1] + (q[1] - c[1]) * t); c = q; };
  const curve = (p1, p2, q) => { for (let t = 1 / 16; t <= 1.0001; t += 1 / 16) { const u = 1 - t;
    at(u ** 3 * c[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * q[0], u ** 3 * c[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * q[1]); } prev = p2; c = q; };
  for (const [, k, args] of d.matchAll(/([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g)) {
    const v = num(args), rel = k === k.toLowerCase() && k !== 'z' && k !== 'Z', o = rel ? c : [0, 0], K = k.toUpperCase();
    const P = (x, y) => [o[0] + x, o[1] + y];
    if (K === 'M') { for (let i = 0; i < v.length; i += 2) { const q = rel ? [c[0] + v[i], c[1] + v[i + 1]] : [v[i], v[i + 1]]; if (i === 0) { c = start = q; at(...q); } else line(q); } }
    else if (K === 'L') for (let i = 0; i < v.length; i += 2) line(rel ? [c[0] + v[i], c[1] + v[i + 1]] : [v[i], v[i + 1]]);
    else if (K === 'H') for (const x of v) line([rel ? c[0] + x : x, c[1]]);
    else if (K === 'V') for (const y of v) line([c[0], rel ? c[1] + y : y]);
    else if (K === 'C') for (let i = 0; i < v.length; i += 6) { const b = rel ? c : [0, 0]; curve([b[0] + v[i], b[1] + v[i + 1]], [b[0] + v[i + 2], b[1] + v[i + 3]], [b[0] + v[i + 4], b[1] + v[i + 5]]); }
    else if (K === 'S') for (let i = 0; i < v.length; i += 4) { const b = rel ? c : [0, 0], p1 = prev ? [2 * c[0] - prev[0], 2 * c[1] - prev[1]] : c; curve(p1, [b[0] + v[i], b[1] + v[i + 1]], [b[0] + v[i + 2], b[1] + v[i + 3]]); }
    else if (K === 'Q' || K === 'T') { const step = K === 'Q' ? 4 : 2; for (let i = 0; i < v.length; i += step) { const b = rel ? c : [0, 0], q = [b[0] + v[i + step - 2], b[1] + v[i + step - 1]]; line(q); } }
    else if (K === 'A') for (let i = 0; i < v.length; i += 7) line(rel ? [c[0] + v[i + 5], c[1] + v[i + 6]] : [v[i + 5], v[i + 6]]);
    else if (K === 'Z') line(start);
    if (K !== 'C' && K !== 'S') prev = null;
    void P;
  }
  return pts;
}
const attr = (tag, a) => { const m = tag.match(new RegExp(`\\s${a}="([^"]*)"`)); return m ? m[1] : null; };
function shapes(svg) {
  const out = [];
  for (const m of svg.matchAll(/<(path|circle|ellipse|rect|line|polyline|polygon)\b[^>]*>/g)) {
    const t = m[0], kind = m[1];
    let pts = [];
    if (kind === 'path') pts = pathPoints(attr(t, 'd') || '');
    else if (kind === 'circle' || kind === 'ellipse') { const cx = +attr(t, 'cx'), cy = +attr(t, 'cy'), rx = +(attr(t, 'r') ?? attr(t, 'rx')), ry = +(attr(t, 'r') ?? attr(t, 'ry'));
      for (let a = 0; a < 64; a++) pts.push([cx + rx * Math.cos(a / 32 * Math.PI), cy + ry * Math.sin(a / 32 * Math.PI)]); }
    else if (kind === 'rect') { const x = +(attr(t, 'x') || 0), y = +(attr(t, 'y') || 0), w = +attr(t, 'width'), h = +attr(t, 'height');
      pts = pathPoints(`M${x} ${y}H${x + w}V${y + h}H${x}Z`); }
    else if (kind === 'line') pts = pathPoints(`M${attr(t, 'x1')} ${attr(t, 'y1')}L${attr(t, 'x2')} ${attr(t, 'y2')}`);
    else pts = pathPoints('M' + (attr(t, 'points') || '') + (kind === 'polygon' ? 'Z' : ''));
    const stroke = attr(t, 'stroke'), fill = attr(t, 'fill');
    out.push({ tag: t, kind, pts, stroked: !!stroke && stroke !== 'none', filled: !!fill && fill !== 'none', inClip: false });
  }
  return out;
}
// Marks the cells of a fine grid that the icon covers (strokes as 2 px wide lines, fills as their outline area)
const GRID = 64, cell = SIZE / GRID;
function cover(list) {
  const on = new Uint8Array(GRID * GRID);
  for (const s of list) {
    const r = s.stroked ? 1 : 0.5;
    for (const [x, y] of s.pts) for (let gx = Math.floor((x - r) / cell); gx <= Math.floor((x + r) / cell); gx++) for (let gy = Math.floor((y - r) / cell); gy <= Math.floor((y + r) / cell); gy++)
      if (gx >= 0 && gy >= 0 && gx < GRID && gy < GRID && Math.hypot((gx + .5) * cell - x, (gy + .5) * cell - y) <= r + cell / 2) on[gy * GRID + gx] = 1;
    if (s.filled && s.pts.length > 2) { // fill the inside, row by row (even-odd)
      for (let gy = 0; gy < GRID; gy++) { const y = (gy + .5) * cell, xs = [];
        for (let i = 0; i < s.pts.length; i++) { const a = s.pts[i], b = s.pts[(i + 1) % s.pts.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) for (let gx = Math.max(0, Math.ceil(xs[i] / cell - .5)); gx <= Math.min(GRID - 1, Math.floor(xs[i + 1] / cell - .5)); gx++) on[gy * GRID + gx] = 1; }
    }
  }
  return on;
}

// ---------- each file ----------
const art = {};
for (const n of names) {
  const where = `icons/${n}.svg`, svg = read(where);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)) error(where, 'name must be lowercase words joined by hyphens (a-z, 0-9)');
  const head = svg.match(/<svg\b[^>]*>/);
  if (!head) { error(where, 'not an SVG file'); continue; }
  if (attr(head[0], 'width') !== String(SIZE) || attr(head[0], 'height') !== String(SIZE) || attr(head[0], 'viewBox') !== `0 0 ${SIZE} ${SIZE}`) error(where, `must be ${SIZE} × ${SIZE} with viewBox "0 0 ${SIZE} ${SIZE}"`);
  // colors: only currentColor or none, so the icon takes the color of the text around it
  for (const m of svg.matchAll(/\b(fill|stroke|stop-color|color)="([^"]*)"/g)) if (!['currentColor', 'none'].includes(m[2]) && !(m[1] === 'fill' && /<clipPath|<mask/.test(svg) && m[2] === 'white')) error(where, `fixed color ${m[1]}="${m[2]}" (use currentColor)`);
  if (/style="[^"]*(fill|stroke|color)\s*:/.test(svg)) error(where, 'colors set in a style attribute (use currentColor attributes)');
  if (/<text\b|<image\b|<foreignObject\b|<script\b/.test(svg)) error(where, 'contains text, images or scripts; outline them in Figma');
  const body = svg.replace(/<defs>[\s\S]*?<\/defs>/g, '').replace(/<clipPath[\s\S]*?<\/clipPath>/g, '').replace(/<mask[\s\S]*?<\/mask>/g, '');
  const list = shapes(body);
  if (!list.length) { error(where, 'draws nothing'); continue; }
  for (const s of list) {
    if (!s.stroked && !s.filled) error(where, `a ${s.kind} has no stroke and no fill, so it is invisible`);
    if (s.stroked) {
      const w = attr(s.tag, 'stroke-width');
      if (w !== '2') error(where, `stroke width ${w ?? 'missing (1)'}; the set uses 2`);
      if (attr(s.tag, 'stroke-linecap') !== 'round') warn(where, 'a stroke without round caps');
      if (attr(s.tag, 'stroke-linejoin') !== 'round') warn(where, 'a stroke without round joins');
    }
  }
  if (/clip-path=|mask=/.test(svg)) warn(where, 'uses a clip path or mask (fine when on purpose, e.g. art that runs past the frame)');
  // extents, including half the stroke
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99;
  for (const s of list) { const r = s.stroked ? 1 : 0; for (const [x, y] of s.pts) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); } }
  const clipped = /clip-path=/.test(svg), e = v => v.toFixed(1);
  if (!clipped && (x0 < -0.05 || y0 < -0.05 || x1 > SIZE + 0.05 || y1 > SIZE + 0.05)) error(where, `artwork runs past the frame (${e(x0)}, ${e(y0)} to ${e(x1)}, ${e(y1)}) and gets cut off`);
  else if (!clipped && (x0 < MARGIN - .1 || y0 < MARGIN - .1 || x1 > SIZE - MARGIN + .1 || y1 > SIZE - MARGIN + .1)) error(where, `artwork is closer than ${MARGIN} px to the edge (${e(x0)}, ${e(y0)} to ${e(x1)}, ${e(y1)})`);
  art[n] = cover(list);
}

// ---------- near-copies ----------
// Icons of one family (file, file-add, file-remove) share most lines on purpose, so they are not compared.
// Pairs a person has looked at and kept go in scripts/similar-ok.txt, one pair per line.
const family = (a, b) => { const A = a.split('-'), B = b.split('-'); return A.some(w => B.includes(w)); };
const ok = new Set(fs.existsSync(path.join(root, 'scripts/similar-ok.txt')) ? read('scripts/similar-ok.txt').split(/\r?\n/).map(l => l.replace(/#.*/, '').trim().split(/\s+/).sort().join(' ')).filter(l => l.includes(' ')) : []);
const sum = a => { let k = 0; for (const v of a) k += v; return k; };
const sizes = Object.fromEntries(Object.entries(art).map(([n, a]) => [n, sum(a)]));
const keys = Object.keys(art);
for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
  const a = keys[i], b = keys[j], A = art[a], B = art[b];
  if (family(a, b) || ok.has([a, b].sort().join(' '))) continue;
  if (Math.min(sizes[a], sizes[b]) / Math.max(sizes[a], sizes[b]) < SAME) continue;
  let both = 0; for (let k = 0; k < A.length; k++) both += A[k] & B[k];
  const same = both / (sizes[a] + sizes[b] - both);
  if (same >= SAME) warn(`icons/${a}.svg`, `looks almost the same as ${b} (${Math.round(same * 100)}% overlap)`);
}

// ---------- search words ----------
const tagLines = read('site/tags.txt').split(/\r?\n/);
const tagged = new Map(), categories = new Map();
let category = null;
tagLines.forEach((l, i) => {
  if (l.startsWith('= ')) { category = l.slice(2).trim(); categories.set(category, 0); return; }
  if (!l.trim() || l.startsWith('#')) return;
  const m = l.match(/^([a-z0-9-]+): (.*)$/);
  if (!m) { error(`site/tags.txt:${i + 1}`, 'line is not "name: words"'); return; }
  if (tagged.has(m[1])) error(`site/tags.txt:${i + 1}`, `${m[1]} is listed twice`);
  tagged.set(m[1], m[2].trim());
  if (!m[2].trim()) warn(`site/tags.txt:${i + 1}`, `${m[1]} has no search words`);
  if (!category) error(`site/tags.txt:${i + 1}`, `${m[1]} comes before the first "= Category" line`);
  else categories.set(category, categories.get(category) + 1);
});
for (const n of names) if (!tagged.has(n)) error(`icons/${n}.svg`, 'has no line in site/tags.txt, so search cannot find it');
for (const n of tagged.keys()) if (!names.includes(n)) error('site/tags.txt', `${n} has search words but no icon file`);
const text = JSON.parse(read('site/text.json'));
const turkish = JSON.stringify(text);
for (const c of categories.keys()) if (!turkish.includes(`"${c}":`)) error('site/text.json', `no Turkish name for the category "${c}"`);

// ---------- counts written by hand ----------
const total = names.length;
for (const [file, label] of [['README.md', 'Category'], ['README.tr.md', 'Kategori']]) {
  const t = read(file);
  for (const m of t.matchAll(/(\d+) (rounded line icons|Avarcon icons|çizgi ikon|Avarcon ikonu)/g)) if (+m[1] !== total) error(file, `says ${m[1]} icons, there are ${total}`);
  const rows = [...t.matchAll(/^\| ([^|]+?) \| (\d+) \|$/gm)].map(m => [m[1], +m[2]]);
  if (!rows.length) { warn(file, `no "| ${label} | Icons |" table found`); continue; }
  const listed = rows.reduce((s, r) => s + r[1], 0);
  if (listed !== total) error(file, `the category table adds up to ${listed}, there are ${total} icons`);
  if (rows.length !== categories.size) error(file, `the table has ${rows.length} categories, site/tags.txt has ${categories.size}`);
  else [...categories].forEach(([c, k], i) => { if (rows[i][1] !== k) error(file, `${rows[i][0]}: table says ${rows[i][1]}, site/tags.txt has ${k} (category "${c}")`); });
}
const pkg = JSON.parse(read('package.json'));
const said = pkg.description.match(/\d+/);
if (said && +said[0] !== total) error('package.json', `description says ${said[0]} icons, there are ${total}`);

// ---------- report ----------
const list = (title, a) => a.length && console.log(`\n${title} (${a.length})\n` + a.map(s => '  ' + s).join('\n'));
list('Errors', errors);
list('Warnings', warnings);
console.log(`\n${total} icons in ${categories.size} categories: ${errors.length} errors, ${warnings.length} warnings`);
if (errors.length || (strict && warnings.length)) process.exitCode = 1;
