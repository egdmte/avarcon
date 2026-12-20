// Turns Figma's SVG export into small, themeable markup.
const recolor = s => s
  .split(/(<mask[\s\S]*?<\/mask>)/)
  .map((part, i) => i % 2 ? part : part.replace(/\b(stroke|fill)="(?:white|black|#fff(?:fff)?|#000(?:000)?)"/gi, '$1="currentColor"'))
  .join('');

export function cleanSvg(inner) {
  let s = recolor(inner.replace(/\r?\n/g, ''));
  // Figma writes a doubled stroke as <defs><path id/></defs> plus one <use> per paint. Keep one and inline it.
  const shapes = {};
  s = s.replace(/<defs>([\s\S]*?)<\/defs>/g, (whole, body) => {
    const rest = body.replace(/<path id="([^"]+)"([^>]*?)\/>/g, (m, id, attrs) => { shapes[id] = attrs; return ''; });
    return rest.trim() ? `<defs>${rest}</defs>` : '';
  });
  const seen = new Set();
  s = s.replace(/<use xlink:href="#([^"]+)"([^>]*?)\/>/g, (m, id, attrs) => {
    if (!(id in shapes)) return m;
    if (seen.has(id)) return '';
    seen.add(id);
    return `<path${shapes[id]}${attrs}/>`;
  });
  return s.replace(/-?\d+\.\d{3,}/g, n => String(Math.round(n * 100) / 100));
}

const r = n => Math.round(n * 100) / 100;
export function composeSvg(icon) {
  const w = r(icon.w), h = r(icon.h);
  // A thin border on the icon's own frame is a drawing guide, not part of the icon
  // (Figma writes it first, or after the clipped content when the artwork runs past the frame)
  const border = new RegExp(`<rect x="0\\.5" y="0\\.5" width="${w - 1}" height="${h - 1}" stroke="[^"]*"\\s*/>`);
  const body = icon.parts.map(p => {
    const inner = cleanSvg(p.svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(border, ''));
    const dx = r(p.x - icon.x), dy = r(p.y - icon.y);
    return dx || dy ? `<g transform="translate(${dx} ${dy})">${inner}</g>` : inner;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">${body}</svg>\n`;
}
