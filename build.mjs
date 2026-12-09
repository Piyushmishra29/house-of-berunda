// Static build: wraps src/pages/*.html in the shared head/header/footer → dist/
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'src', OUT = 'dist';
const part = (n) => readFileSync(join(SRC, 'partials', n + '.html'), 'utf8');
const NAV = [
  ['heritage', 'Heritage'], ['ventures', 'Ventures'], ['leadership', 'Leadership'],
  ['berunda-club', 'Berunda Club'], ['contact', 'Contact'],
];
const v = Date.now().toString(36);
// Preview builds for path-routed hosts: BASE=/hob node build.mjs → every root-relative URL gains the prefix
// and each page is written as <name>/index.html so plain static servers resolve /hob/heritage/.
const BASE = (process.env.BASE || '').replace(/\/$/, '');
const DIRS = !!BASE || process.env.DIRS === '1';   // folder-per-page output for plain static hosts
const prefix = (html) => !DIRS ? html : html
  .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">')
  .replace(/(href|src|poster|data-img)="\/(?!\/)([^"]*)"/g, (m, attr, rest) => {
    const isPage = attr === 'href' && !rest.includes('.') && !rest.startsWith('#');
    const [path, hash = ''] = rest.split('#');
    const url = isPage ? `${BASE}/${path}${path ? '/' : ''}${hash ? '#' + hash : ''}` : `${BASE}/${rest}`;
    return `${attr}="${url}"`;
  });

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(SRC, 'assets'), join(OUT, 'assets'), { recursive: true });
cpSync(join(SRC, 'robots.txt'), join(OUT, 'robots.txt'));

for (const f of readdirSync(join(SRC, 'pages')).filter((f) => f.endsWith('.html'))) {
  const raw = readFileSync(join(SRC, 'pages', f), 'utf8');
  const m = raw.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`${f}: missing <!--meta {...} --> header`);
  const meta = JSON.parse(m[1]);
  const body = raw.slice(m[0].length);
  const navLinks = NAV.map(([h, l]) =>
    `<a href="/${h}"${meta.nav === h ? ' aria-current="page"' : ''}>${l}</a>`).join('\n        ');
  const fill = (s) => s
    .replaceAll('{{title}}', meta.title)
    .replaceAll('{{description}}', meta.description)
    .replaceAll('{{path}}', f === 'index.html' ? '' : f.replace('.html', ''))
    .replaceAll('{{bodyclass}}', meta.bodyclass || '')
    .replaceAll('{{nav}}', navLinks)
    .replaceAll('{{v}}', v);
  const html = fill(part('head')) + fill(part('header')) +
    `<main id="main">\n${body}\n</main>\n` + fill(part('footer'));
  const outName = !DIRS || f === 'index.html' || f === '404.html' ? f : join(f.replace('.html', ''), 'index.html');
  mkdirSync(join(OUT, outName, '..'), { recursive: true });
  writeFileSync(join(OUT, outName), prefix(html));
  console.log('built', f);
}
