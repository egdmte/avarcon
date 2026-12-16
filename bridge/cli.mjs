#!/usr/bin/env node
// Command tool for the bridge. Run without arguments for help.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = `http://127.0.0.1:${process.env.AVARCON_PORT || 4827}`;
const [cmd, ...a] = process.argv.slice(2);
const call = async c => {
  const r = await (await fetch(base + '/command', { method: 'POST', headers: { 'content-type': 'application/json', 'x-avarcon-token': fs.readFileSync(path.join(here, '.token'), 'utf8').trim() }, body: JSON.stringify(c) })).json();
  if (r.error) throw new Error(r.error);
  return r.result;
};
const show = v => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1));
try {
  if (cmd === 'status') { const s = await (await fetch(base + '/icons')).json(); show({ connected: s.connected, warning: s.warning, file: s.file, page: s.page, syncedAt: s.syncedAt, icons: s.icons.length }); }
  else if (cmd === 'list') { const s = await (await fetch(base + '/icons')).json(); show(s.icons.map(i => `${i.name}\t${i.w}x${i.h}\t${i.ids.join(',')}`).join('\n')); }
  else if (cmd === 'selection') show(await call({ type: 'selection' }));
  else if (cmd === 'sync') show(await call({ type: 'sync' }));
  else if (cmd === 'place') show(await call({ type: 'place', name: a[0], svg: fs.readFileSync(a[1], 'utf8') }));
  else if (cmd === 'png') { const r = await call({ type: 'png', nodeId: a[0], scale: Number(a[2] || 4) }); fs.writeFileSync(a[1], Buffer.from(r, 'base64')); show('saved ' + a[1]); }
  else if (cmd === 'run') show(await call({ type: 'run', code: fs.readFileSync(a[0], 'utf8') }));
  else show(`status                       is Figma connected, and when did it last sync
list                         icon names, sizes and Figma ids
selection                    what is selected in Figma right now
sync                         read the whole page again
place <name> <file.svg>      draw an icon in Figma (replaces one placed earlier under that name)
png <nodeId> <out.png> [x]   picture of one Figma node
run <file.js>                run Figma plugin code; use "return" to get a value back`);
} catch (e) { console.error(e.cause ? 'The bridge is not running. Start it with start.cmd.' : e.message); process.exitCode = 1; }
