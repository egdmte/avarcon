// Avarcon Bridge: streams the icons on the current page to the local server, and runs commands from it.
figma.showUI(__html__, { width: 260, height: 132, themeColors: true });

const MAX = 64;        // anything bigger is a construction drawing, not an icon
const GAP_X = 3.05;    // loose pieces this close together count as one icon
const GAP_Y = 4;
const cache = new Map(); // node id -> svg
let page = null, timer = null, busy = 0, again = false; // busy: when the running sync started

const box = n => n.absoluteRenderBounds || n.absoluteBoundingBox;
const whole = n => n.type === 'FRAME' || n.type === 'COMPONENT' || n.type === 'INSTANCE';
const multi = n => n.type === 'GROUP' && n.children.length > 1;

// Frames and components are one icon each. Loose shapes are joined when they touch or nearly touch.
function findIcons(nodes) {
  const list = nodes.filter(n => n.visible && n.type !== 'TEXT' && n.type !== 'SECTION' && Math.max(n.width, n.height) <= MAX && box(n))
    .map(n => ({ n, b: box(n) }));
  const up = list.map((_, i) => i);
  const top = i => { while (up[i] !== i) i = up[i]; return i; };
  for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
    const p = list[i], q = list[j];
    if (whole(p.n) || whole(q.n)) continue;
    const dx = Math.max(p.b.x, q.b.x) - Math.min(p.b.x + p.b.width, q.b.x + q.b.width);
    const dy = Math.max(p.b.y, q.b.y) - Math.min(p.b.y + p.b.height, q.b.y + q.b.height);
    const touching = dx < 0 && dy < 0;
    const stacked = dx < 0 && dy <= GAP_Y;
    // Two finished groups side by side are two icons, for example a tag next to a receipt.
    const neighbours = p.n.type === 'GROUP' && q.n.type === 'GROUP' && (multi(p.n) || multi(q.n));
    if (touching || stacked || (dx <= GAP_X && dy < 0 && !neighbours)) up[top(i)] = top(j);
  }
  const groups = new Map();
  list.forEach((e, i) => { const t = top(i); if (!groups.has(t)) groups.set(t, []); groups.get(t).push(e); });
  return Array.from(groups.values());
}

async function sync() {
  // A sync that has hung for 20 s (an export of a node removed meanwhile) no longer blocks the next one
  if (busy && Date.now() - busy < 20000) { again = true; return null; }
  busy = Date.now();
  try {
    const icons = [];
    for (const g of findIcons(page.children)) {
      const parts = [];
      for (const { n, b } of g) {
        if (n.removed) { again = true; continue; }
        if (!cache.has(n.id)) {
          try { cache.set(n.id, await n.exportAsync({ format: 'SVG_STRING' })); }
          catch (e) { if (n.removed) { again = true; continue; } throw e; } // removed while exporting: skip it, sync again
        }
        const f = whole(n) ? n.absoluteBoundingBox : b;
        parts.push({ x: f.x, y: f.y, svg: cache.get(n.id) });
      }
      const bs = g.map(({ n, b }) => whole(n) ? n.absoluteBoundingBox : b);
      const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y));
      icons.push({
        ids: g.map(e => e.n.id), names: g.map(e => e.n.name), canvas: g.length === 1 && whole(g[0].n),
        x, y, w: Math.max(...bs.map(b => b.x + b.width)) - x, h: Math.max(...bs.map(b => b.y + b.height)) - y, parts
      });
    }
    figma.ui.postMessage({ type: 'sync', body: { file: figma.root.name, page: page.name, icons } });
    return { icons: icons.length };
  } finally {
    busy = 0;
    if (again) { again = false; later(); }
  }
}
function later() { if (timer) clearTimeout(timer); timer = setTimeout(() => { timer = null; sync().catch(fail); }, 500); }
function fail(e) { figma.ui.postMessage({ type: 'note', text: String(e && e.message || e) }); }

function changed(event) {
  for (const c of event.nodeChanges) {
    let n = c.node;
    if (n.removed) { cache.delete(n.id); continue; }
    while (n.parent && n.parent.type !== 'PAGE') n = n.parent;
    cache.delete(n.id);
  }
  later();
}
function watch() {
  if (page) page.off('nodechange', changed);
  page = figma.currentPage;
  page.on('nodechange', changed);
  cache.clear();
  later();
}

async function place(name, svg) {
  const old = page.children.find(n => n.name === name && n.getPluginData('avarcon') === 'placed');
  const node = figma.createNodeFromSvg(svg); // if the SVG is bad this throws before anything is removed
  node.name = name;
  node.setPluginData('avarcon', 'placed');
  if (old) { node.x = old.x; node.y = old.y; old.remove(); }
  else {
    // New icons line up in a row below everything else on the page.
    const placed = page.children.filter(n => n !== node && n.getPluginData('avarcon') === 'placed');
    const rest = page.children.filter(n => n !== node && placed.indexOf(n) < 0 && n.width <= MAX);
    if (placed.length) { const last = placed.reduce((a, b) => (b.x > a.x ? b : a)); node.x = last.x + last.width + 16; node.y = last.y; }
    else if (rest.length) { node.x = Math.min(...rest.map(n => n.x)); node.y = Math.max(...rest.map(n => n.y + n.height)) + 64; }
  }
  figma.commitUndo();
  return { id: node.id, x: node.x, y: node.y, replaced: !!old };
}

async function run(c) {
  if (c.type === 'sync') { cache.clear(); return (await sync()) || { queued: true }; }
  if (c.type === 'selection') return page.selection.map(n => ({ id: n.id, name: n.name, type: n.type, x: n.x, y: n.y, width: n.width, height: n.height }));
  if (c.type === 'place') return place(c.name, c.svg);
  if (c.type === 'png') {
    const n = await figma.getNodeByIdAsync(c.nodeId);
    if (!n) throw new Error('No node with id ' + c.nodeId);
    return figma.base64Encode(await n.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: c.scale } }));
  }
  if (c.type === 'run') {
    const value = await eval('(async () => {' + c.code + '\n})()');
    figma.commitUndo();
    return value === undefined ? null : JSON.parse(JSON.stringify(value));
  }
  throw new Error('Unknown command ' + c.type);
}

figma.ui.onmessage = async m => {
  if (m.type === 'ready') return watch();
  if (m.type !== 'command') return;
  const reply = { type: 'result', id: m.command.id };
  try { reply.result = await run(m.command); } catch (e) { reply.error = String(e && e.message || e); }
  figma.ui.postMessage(reply);
};
figma.on('currentpagechange', watch);
