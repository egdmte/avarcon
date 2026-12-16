// The page's own ids start with ui-, because every icon name is an id too
const say = JSON.parse(document.getElementById('ui-text').textContent), put = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => o[k]);
const $ = id => document.getElementById(id), tiles = [...document.querySelectorAll('.tile')], sections = [...document.querySelectorAll('main section')];
// Turkish letters match their plain versions, so "dolmuş" and "dolmus" find the same icon
const plain = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/-/g, ' ');
for (const t of tiles) { t.words = plain(`${t.id} ${t.dataset.tags}`).split(/\s+/); t.title = t.id; }

// A final k softens to ğ in Turkish (ışık, ışığı), so accept both
const starts = (x, w) => x.startsWith(w) || w.length > 2 && w.endsWith('k') && x.startsWith(w.slice(0, -1) + 'g');
const status = $('ui-status');
function search() {
  const words = plain($('ui-q').value).split(/\s+/).filter(Boolean); let n = 0;
  for (const t of tiles) { const hit = words.every(w => t.words.some(x => starts(x, w))); t.parentNode.hidden = !hit; n += hit; }
  for (const s of sections) s.hidden = !s.querySelector('li:not([hidden])');
  status.hidden = !words.length;
  status.textContent = put(n ? n === 1 ? say.one : say.many : say.none, { n, q: $('ui-q').value.trim() });
}
$('ui-q').addEventListener('input', () => { search(); const top = document.querySelector('.layout').offsetTop - 80; if (scrollY > top) scrollTo({ top, behavior: 'instant' }); });
addEventListener('keydown', e => {
  if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('ui-q').focus(); }
  if (e.key === 'Escape') shut();
});

document.querySelector('.sizes').addEventListener('change', e => document.documentElement.style.setProperty('--size', e.target.value + 'px'));

let current;
const source = t => t.querySelector('svg').outerHTML.replace(' aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"').replace(/><\/(path|circle|rect|line|ellipse)>/g, '/>');
const drawn = t => t.querySelector('svg').outerHTML.replace('<svg', '<svg class="draw"').replaceAll('<path ', '<path pathLength="1" ');
function show(t, open = true) {
  current?.setAttribute('aria-pressed', 'false'); current = t; t.setAttribute('aria-pressed', 'true');
  $('ui-canvas').innerHTML = drawn(t); $('ui-name').textContent = t.id; $('ui-tags').textContent = t.dataset.tags && say.also + t.dataset.tags; $('ui-said').textContent = '';
  $('ui-save').href = URL.createObjectURL(new Blob([source(t) + '\n'], { type: 'image/svg+xml' })); $('ui-save').download = t.id + '.svg';
  $('ui-panel').classList.toggle('open', open); document.body.classList.toggle('sheet', open);
  if (open) history.replaceState(null, '', '#' + t.id);
}
function shut() { if (!$('ui-panel').classList.contains('open')) return; $('ui-panel').classList.remove('open'); document.body.classList.remove('sheet'); if (getComputedStyle($('ui-shut')).display !== 'none') current?.focus(); }
$('ui-shut').addEventListener('click', shut);
document.querySelector('main').addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) show(t); });
document.querySelector('.street').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ($('ui-q').value) { $('ui-q').value = ''; search(); } const t = $(b.dataset.open); show(t); t.scrollIntoView({ block: 'center', behavior: 'instant' }); spy(); });

// The local icons draw themselves once, and after that move when you point at them. A move always finishes.
for (const b of document.querySelectorAll('.street button')) {
  const done = () => Promise.allSettled(b.getAnimations({ subtree: true }).map(a => a.finished));
  done().then(() => b.classList.remove('draw'));
  const play = () => {
    if (b.matches('.draw, .play')) return;
    const c = /mosque|tower/.test(b.dataset.open) ? 'draw' : 'play'; // buildings stand still, so they are drawn again
    b.style.setProperty('--wait', '0ms'); b.classList.add(c); done().then(() => b.classList.remove(c));
  };
  b.addEventListener('pointerenter', play); b.addEventListener('focus', play);
}

async function copy(text, label) {
  try { await navigator.clipboard.writeText(text); $('ui-said').innerHTML = drawn($('check')).replace('width="32" height="32"', 'width="20" height="20"') + `<span>${put(say.copied, { what: label })}</span>`; }
  catch { $('ui-said').textContent = say.blocked; }
}
$('ui-copy-svg').addEventListener('click', () => copy(source(current), 'SVG'));
$('ui-copy-jsx').addEventListener('click', () => {
  const name = current.id.replace(/(^|-)(\w)/g, (m, a, b) => b.toUpperCase());
  const jsx = source(current).replace(/\b(stroke|fill|clip)-(\w)(\w+)=/g, (m, a, b, c) => `${a}${b.toUpperCase()}${c}=`).replace('fill="none">', 'fill="none" {...props}>');
  copy(`export const ${name}Icon = (props) => (\n  ${jsx}\n);\n`, 'JSX');
});

// Switching language keeps the icon you were looking at
$('ui-lang').addEventListener('click', e => { e.currentTarget.hash = location.hash; });

const root = document.documentElement, dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
const label = () => $('ui-theme').textContent = dark() ? say.light : say.dark;
$('ui-theme').addEventListener('click', () => { root.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch {} label(); }); label();

const links = new Map([...document.querySelectorAll('nav a')].map(a => [a.hash.slice(1), a]));
function spy() {
  const s = sections.findLast(s => !s.hidden && s.getBoundingClientRect().top < innerHeight * .4) || sections.find(s => !s.hidden);
  for (const [id, a] of links) { const on = s?.id === id; if (on && !a.hasAttribute('aria-current') && innerWidth <= 760) a.closest('nav').scrollTo({ left: a.offsetLeft - 16 }); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }
}
addEventListener('scroll', spy, { passive: true }); addEventListener('scrollend', spy); addEventListener('resize', spy); spy();

const linked = $(decodeURIComponent(location.hash.slice(1)));
if (linked?.classList.contains('tile')) {
  show(linked);
  const go = () => { linked.scrollIntoView({ block: 'center', behavior: 'instant' }); spy(); };
  go(); document.fonts.ready.then(go); // the web font changes the height of the page
} else show($('dolmus') || tiles[0], false);
