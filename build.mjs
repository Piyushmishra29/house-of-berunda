// Static build: wraps src/pages/*.html in the shared head/header/footer → dist/
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'src', OUT = 'dist';
const part = (n) => readFileSync(join(SRC, 'partials', n + '.html'), 'utf8');
const NAV = [
  ['heritage', 'Heritage', 'Six centuries, one lineage'],
  ['ventures', 'Ventures', 'Coffee, fragrance and the forge'],
  ['leadership', 'Leadership', 'The Board of Directors'],
  ['berunda-club', 'Berunda Club', 'By invitation only'],
  ['contact', 'Contact', 'Write to the House'],
];
const SITE = 'https://www.houseofberunda.com';
const ORG = {
  '@type': 'Organization', '@id': SITE + '/#org', name: 'House of Berunda',
  legalName: 'House of Berunda Private Limited', url: SITE + '/',
  logo: SITE + '/assets/img/hob-crest.webp', email: 'customerservice@houseofberunda.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Bengaluru', addressCountry: 'IN' },
  sameAs: ['https://berundacoffee.com', 'https://ommiforge.com'],
};
const ldScript = (graph) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
const sitemap = [];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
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
  const cur = (h) => (meta.nav === h ? ' aria-current="page"' : '');
  const navLinks = NAV.map(([h, l]) =>
    `<a href="/${h}"${cur(h)}><span class="roll"><span data-t="${l}">${l}</span></span></a>`).join('\n        ');
  const drawerLinks = NAV.map(([h, l, sub], i) =>
    `<a href="/${h}"${cur(h)} style="--i:${i}"><span class="dn__no">${ROMAN[i]}</span>` +
    `<span class="dn__name"><span>${l}</span></span><span class="dn__sub">${sub}</span></a>`).join('\n        ');
  const path = f === 'index.html' ? '' : f.replace('.html', '');
  const is404 = f === '404.html';
  const url = `${SITE}/${path}`;
  const graph = [];
  if (!is404) {
    graph.push({ ...ORG });
    if (path === '') graph.push({ '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: 'House of Berunda', publisher: { '@id': ORG['@id'] } });
    const crumbs = [{ name: 'House of Berunda', item: SITE + '/' }];
    if (meta.nav && meta.nav !== path) crumbs.push({ name: NAV.find((n) => n[0] === meta.nav)[1], item: `${SITE}/${meta.nav}` });
    if (path) crumbs.push({ name: meta.title.split(' | ')[0], item: url });
    if (crumbs.length > 1) graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })) });
    if (meta.person) graph.push({ '@type': 'Person', name: meta.title.split(' | ')[0], url, image: `${SITE}/assets/img/${path}.webp`, jobTitle: meta.person, worksFor: { '@id': ORG['@id'] } });
    sitemap.push(`  <url><loc>${url}</loc><changefreq>monthly</changefreq><priority>${path === '' ? '1.0' : meta.person ? '0.6' : '0.8'}</priority></url>`);
  }
  const fill = (s) => s
    .replaceAll('{{title}}', meta.title)
    .replaceAll('{{description}}', meta.description)
    .replaceAll('{{canonical}}', is404 ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`)
    .replaceAll('{{ogtype}}', meta.person ? 'profile' : 'website')
    .replaceAll('{{jsonld}}', graph.length ? ldScript(graph) : '')
    .replaceAll('{{path}}', path)
    .replaceAll('{{bodyclass}}', meta.bodyclass || '')
    .replaceAll('{{drawernav}}', drawerLinks)
    .replaceAll('{{nav}}', navLinks)
    .replaceAll('{{v}}', v);
  const html = fill(part('head')) + fill(part('header')) +
    `<main id="main">\n${body}\n</main>\n` + fill(part('footer'));
  const outName = !DIRS || f === 'index.html' || f === '404.html' ? f : join(f.replace('.html', ''), 'index.html');
  mkdirSync(join(OUT, outName, '..'), { recursive: true });
  writeFileSync(join(OUT, outName), prefix(html));
  console.log('built', f);
}

writeFileSync(join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.join('\n')}\n</urlset>\n`);
console.log('built sitemap.xml', sitemap.length, 'urls');
