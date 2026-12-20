// Avarcon Icons: puts icons on the canvas. The window is ui.template.html; build.mjs adds the icons to it.
figma.showUI(__html__, { width: 376, height: 560, themeColors: true });

const MARK = 'avarcon', GAP = 16;
const isIcon = n => n.type === 'FRAME' && n.getPluginData(MARK) !== '';
const hasAutoLayout = n => 'layoutMode' in n && n.layoutMode !== 'NONE';

// Nothing can be added inside an instance
function editable(node) {
  for (let n = node; n && n.type !== 'PAGE'; n = n.parent) if (n.type === 'INSTANCE') return false;
  return true;
}
const canHold = n => n.type === 'PAGE' || ['FRAME', 'COMPONENT', 'SECTION'].indexOf(n.type) >= 0 && !isIcon(n) && editable(n);

function make(icon, size, color) {
  const frame = figma.createNodeFromSvg(icon.svg);
  frame.name = icon.name;
  frame.setPluginData(MARK, icon.name);
  frame.rescale(size / 32); // scales the lines too
  for (const shape of frame.children) {
    shape.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    if (shape.fills.length) shape.fills = [{ type: 'SOLID', color }];
    if (shape.strokes.length) shape.strokes = [{ type: 'SOLID', color }];
  }
  frame.lockAspectRatio();
  return frame;
}

const toColor = hex => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 });

function colorOf(icon) {
  for (const shape of icon.children) for (const paints of [shape.strokes, shape.fills])
    if (Array.isArray(paints) && paints.length && paints[0].type === 'SOLID') return paints[0].color;
  return { r: 0, g: 0, b: 0 };
}

function finish(nodes) {
  figma.currentPage.selection = nodes;
  figma.commitUndo(); // every icon is its own undo step
}

// Next to a selected icon, inside a selected frame, or in the middle of the screen
function add(msg) {
  const picked = figma.currentPage.selection.length === 1 ? figma.currentPage.selection[0] : null;
  const icon = make(msg.icon, msg.size, toColor(msg.color));
  if (picked && isIcon(picked) && canHold(picked.parent)) {
    const parent = picked.parent;
    parent.insertChild(parent.children.indexOf(picked) + 1, icon);
    if (!hasAutoLayout(parent)) {
      icon.x = picked.x + picked.width + GAP;
      icon.y = picked.y + (picked.height - icon.height) / 2;
    }
  } else if (picked && canHold(picked)) {
    picked.appendChild(icon);
    if (!hasAutoLayout(picked)) {
      icon.x = Math.round((picked.width - icon.width) / 2);
      icon.y = Math.round((picked.height - icon.height) / 2);
    }
  } else {
    figma.currentPage.appendChild(icon);
    icon.x = Math.round(figma.viewport.center.x - icon.width / 2);
    icon.y = Math.round(figma.viewport.center.y - icon.height / 2);
  }
  finish([icon]);
}

const replaceable = () => figma.currentPage.selection.filter(n => isIcon(n) && editable(n));

// Keeps the place, size and color of the old icon
function replace(msg) {
  const fresh = replaceable().map(old => {
    const icon = make(msg.icon, Math.min(old.width, old.height), colorOf(old)), parent = old.parent;
    parent.insertChild(parent.children.indexOf(old), icon);
    icon.constraints = old.constraints;
    if (hasAutoLayout(parent)) icon.layoutPositioning = old.layoutPositioning;
    if (!hasAutoLayout(parent) || old.layoutPositioning === 'ABSOLUTE') { icon.x = old.x; icon.y = old.y; }
    old.remove();
    return icon;
  });
  finish(fresh);
}

figma.on('drop', event => {
  const item = event.items.find(i => i.type === 'application/x-avarcon');
  if (!item) return true;
  attempt(() => {
    const msg = JSON.parse(item.data);
    let parent = event.node;
    while (parent.type !== 'DOCUMENT' && !canHold(parent)) parent = parent.parent;
    if (parent.type === 'DOCUMENT') parent = figma.currentPage;
    const icon = make(msg.icon, msg.size, toColor(msg.color));
    parent.appendChild(icon);
    if (!hasAutoLayout(parent)) {
      const corner = parent.type === 'PAGE' ? [0, 0] : [parent.absoluteTransform[0][2], parent.absoluteTransform[1][2]];
      icon.x = Math.round(event.absoluteX - corner[0] - icon.width / 2);
      icon.y = Math.round(event.absoluteY - corner[1] - icon.height / 2);
    }
    finish([icon]);
  });
  return false;
});

function attempt(work) {
  try { work(); } catch (e) { console.error(e); figma.ui.postMessage({ type: 'failed' }); }
}
const tellSelection = () => figma.ui.postMessage({ type: 'selection', icons: replaceable().length });
figma.on('selectionchange', tellSelection);
figma.ui.onmessage = msg => {
  if (msg.type === 'ready') {
    tellSelection();
    figma.clientStorage.getAsync('language').then(language => { if (language) figma.ui.postMessage({ type: 'language', language }); });
  }
  if (msg.type === 'language') figma.clientStorage.setAsync('language', msg.language);
  if (msg.type === 'add') attempt(() => add(msg));
  if (msg.type === 'replace') attempt(() => replace(msg));
};
