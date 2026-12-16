// Avarcon bridge: Figma plugin <-> this server <-> preview page and command tool.
// Listens on this computer only. Anything that can change Figma needs the token in bridge/.token.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { composeSvg } from './clean-svg.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.AVARCON_ROOT || path.dirname(here);
const PORT = Number(process.env.AVARCON_PORT || 4827);
// Only this Figma file and page may write to icons/. Change these if you rename them in Figma.
const FILE = 'Avarcon', PAGE = 'Page 1';
const iconsDir = path.join(root, 'icons');
const indexFile = path.join(iconsDir, 'index.json');
const namesFile = path.join(here, 'names.json');
fs.mkdirSync(iconsDir, { recursive: true });

const tokenFile = path.join(here, '.token');
if (!fs.existsSync(tokenFile)) fs.writeFileSync(tokenFile, crypto.randomBytes(24).toString('hex'));
const TOKEN = fs.readFileSync(tokenFile, 'utf8').trim();
const pluginDir = path.join(path.dirname(here), 'figma-plugin');
fs.writeFileSync(path.join(pluginDir, 'ui.html'),
  fs.readFileSync(path.join(pluginDir, 'ui.template.html'), 'utf8').replace('__TOKEN__', TOKEN).replace('__PORT__', PORT));

const readJson = (f, fallback) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } };
let state = readJson(indexFile, { file: null, page: null, syncedAt: null, icons: [] });
let lastSeen = 0, poller = null, warning = null;
const queue = [], waiting = new Map(), viewers = new Set();
const connected = () => !!poller || Date.now() - lastSeen < 5000;

const slug = s => s.replace(/^ic_/, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
// Figma capitalises its automatic layer names, so a lowercase "star" is a name someone chose.
const AUTO = /^(Vector|Group|Ellipse|Rectangle|Union|Subtract|Intersect|Exclude|Line|Polygon|Star|Frame|Component|Boolean)( \d+)?$/;

function nameIcons(icons) {
  const names = readJson(namesFile, {}), used = {}, out = [];
  for (const icon of icons) {
    if (icon.ids.some(id => names[id] === null)) continue; // null in names.json = ignore
    const own = icon.names.find(n => !AUTO.test(n) && slug(n));
    const listed = icon.ids.map(id => names[id]).find(Boolean);
    const base = own ? slug(own) : listed || 'unnamed-' + icon.ids[0].replace(/\W/g, '-');
    used[base] = (used[base] || 0) + 1;
    out.push({ ...icon, name: used[base] > 1 ? `${base}-${used[base]}` : base });
  }
  return out;
}

function sync(body) {
  if (body.file !== FILE) { warning = `The plugin is open in "${body.file}". Open it in "${FILE}" to sync.`; tell(); return { ignored: warning }; }
  if (body.page !== PAGE) { warning = `"${body.page}" is open in Figma. Only "${PAGE}" is synced.`; tell(); return { ignored: warning }; }
  warning = null;
  const icons = nameIcons(body.icons).map(i => ({ name: i.name, ids: i.ids, w: Math.round(i.w * 100) / 100, h: Math.round(i.h * 100) / 100, canvas: i.canvas, svg: composeSvg(i) }));
  if (!icons.length && state.icons.length) return { ignored: 'empty page' };
  const before = new Map(state.icons.map(i => [i.name, i.svg]));
  const changed = icons.filter(i => before.get(i.name) !== i.svg || !fs.existsSync(path.join(iconsDir, i.name + '.svg')));
  for (const i of changed) fs.writeFileSync(path.join(iconsDir, i.name + '.svg'), i.svg);
  const now = new Set(icons.map(i => i.name));
  const removed = [...before.keys()].filter(n => !now.has(n));
  for (const n of removed) fs.rmSync(path.join(iconsDir, path.basename(n) + '.svg'), { force: true });
  state = { file: body.file, page: body.page, syncedAt: new Date().toISOString(), icons };
  fs.writeFileSync(indexFile, JSON.stringify(state, null, 1));
  tell(changed.map(i => i.name));
  return { icons: icons.length, changed: changed.map(i => i.name), removed };
}

const snapshot = (changed = []) => ({ ...state, connected: connected(), warning, changed });
function tell(changed) { const m = `data: ${JSON.stringify(snapshot(changed))}\n\n`; for (const v of viewers) v.write(m); }
let was = false;
setInterval(() => { if (connected() !== was) { was = !was; tell(); } }, 1000).unref();

function command(cmd) {
  if (!connected()) return Promise.resolve({ error: 'Figma is not connected. Open the Avarcon file and run Plugins > Development > Avarcon Bridge.' });
  const id = crypto.randomUUID();
  return new Promise(done => {
    const timer = setTimeout(() => { waiting.delete(id); const q = queue.findIndex(c => c.id === id); if (q >= 0) queue.splice(q, 1); done({ error: 'Figma did not answer within 60 seconds.' }); }, 60000);
    waiting.set(id, r => { clearTimeout(timer); done(r); });
    queue.push({ ...cmd, id });
    flush();
  });
}
function flush() { if (poller && queue.length) { const p = poller; poller = null; lastSeen = Date.now(); p(queue.shift()); } }

const readBody = req => new Promise((ok, bad) => {
  let s = ''; req.setEncoding('utf8');
  req.on('data', d => { s += d; if (s.length > 5e7) { bad(new Error('too large')); req.destroy(); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { bad(e); } });
  req.on('error', bad);
});

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
  // Refuse other host names, so a website can't reach this server by pointing its own domain here.
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) return send(403, { error: 'bad host' });
  try {
    if (url.pathname.startsWith('/plugin/')) { // the plugin's window has no origin of its own, so these routes need CORS
      res.setHeader('access-control-allow-origin', '*');
      res.setHeader('access-control-allow-headers', 'content-type,x-avarcon-token');
      res.setHeader('access-control-allow-private-network', 'true');
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    }
    if (req.method === 'GET' && url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return res.end(fs.readFileSync(path.join(here, 'preview.html'))); }
    if (req.method === 'GET' && url.pathname === '/icons') return send(200, snapshot());
    if (req.method === 'GET' && url.pathname === '/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      viewers.add(res); req.on('close', () => viewers.delete(res));
      return res.write(`data: ${JSON.stringify(snapshot())}\n\n`);
    }
    if (req.headers['x-avarcon-token'] !== TOKEN) return send(401, { error: 'missing or wrong token' });
    if (req.method === 'GET' && url.pathname === '/plugin/next') {
      lastSeen = Date.now();
      if (poller) poller(null);
      let mine;
      const timer = setTimeout(() => { if (poller === mine) poller = null; lastSeen = Date.now(); send(200, null); }, 25000);
      mine = c => { clearTimeout(timer); send(200, c); };
      poller = mine;
      res.on('close', () => { clearTimeout(timer); if (poller === mine) poller = null; });
      return flush();
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      if (url.pathname === '/plugin/result') { const w = waiting.get(body.id); waiting.delete(body.id); if (w) w(body.error ? { error: body.error } : { result: body.result }); return send(200, { ok: true }); }
      if (url.pathname === '/plugin/sync') return send(200, sync(body));
      if (url.pathname === '/command') { const r = await command(body); return send(r.error ? 502 : 200, r); }
    }
    send(404, { error: 'not found' });
  } catch (e) { if (!res.headersSent) send(400, { error: String(e.message || e) }); }
}).listen(PORT, '127.0.0.1', () => console.log(`Avarcon bridge is running.\nPreview: http://localhost:${PORT}/\nKeep this window open while you work.`));
