#!/usr/bin/env node
// Generator statične strani brez odvisnosti (Node 18+).
// Uporaba:  node build.js         -> zgradi v ./dist
//           node build.js --serve -> zgradi + lokalni strežnik na http://localhost:4321
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const T = require('./src/templates.js');
// Pot podmape (npr. /lowspecloot na GitHub Pages). Lokalno (--serve) je prazna.
const BASE = process.argv.includes('--serve') ? '' : (process.env.BASE ?? site.base ?? '');
if (process.argv.includes('--serve')) site.url = 'http://localhost:4321';
else if (!site.ads.adsenseClient) site.ads.showPlaceholders = false; // javno ne kaži praznih oglasnih okvirjev
const withBase = html => BASE ? html.replace(/(href|src|action)="\/(?!\/)/g, `$1="${BASE}/`).replace(/'\/data\//g, `'${BASE}/data/`) : html;

// ---------- mini markdown ----------
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => /^https?:/.test(u) ? `<a href="${u}" rel="noopener nofollow" target="_blank">${t}</a>` : `<a href="${u}">${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return s;
}
function slugify(s) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  let html = '', i = 0, para = [], toc = [], h2count = 0;
  const flush = () => { if (para.length) { html += `<p>${inline(para.join(' '))}</p>\n`; para = []; } };
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) { flush(); let code = []; i++; while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]); i++; html += `<pre><code>${esc(code.join('\n'))}</code></pre>\n`; continue; }
    if (/^\{\{ad\}\}\s*$/.test(l)) { flush(); html += T.adSlot(site, 'in-article'); i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)$/))) {
      flush(); const lvl = m[1].length, id = slugify(m[2]);
      if (lvl === 2) { toc.push({ id, text: m[2] }); h2count++; if (h2count === 3) html += T.adSlot(site, 'in-article'); }
      html += `<h${lvl} id="${id}">${inline(m[2])}</h${lvl}>\n`; i++; continue;
    }
    if (/^\|/.test(l)) {
      flush(); const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(rows[0]), body = rows.slice(2).map(cells);
      html += `<div class="table-wrap"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>\n`;
      continue;
    }
    if (/^\s*[-*]\s+/.test(l)) { flush(); html += '<ul>'; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\s*[-*]\s+/, ''))}</li>`; html += '</ul>\n'; continue; }
    if (/^\s*\d+\.\s+/.test(l)) { flush(); html += '<ol>'; while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\s*\d+\.\s+/, ''))}</li>`; html += '</ol>\n'; continue; }
    if (/^>\s?/.test(l)) { flush(); let q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); html += `<blockquote>${inline(q.join(' '))}</blockquote>\n`; continue; }
    if (/^\s*$/.test(l)) { flush(); i++; continue; }
    para.push(l.trim()); i++;
  }
  flush();
  return { html, toc };
}
function parseFile(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta = {};
  if (m) m[1].split('\n').forEach(line => {
    const k = line.match(/^(\w+):\s*(.*)$/); if (!k) return;
    let v = k[2].trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    else v = v.replace(/^["']|["']$/g, '');
    meta[k[1]] = v;
  });
  const body = m ? m[2] : raw;
  const words = body.split(/\s+/).length;
  return { ...meta, body, readMin: Math.max(1, Math.round(words / 200)) };
}

// ---------- build ----------
function write(rel, content) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, rel.endsWith('.html') ? withBase(content) : content);
}
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copyDir(s, d); } else fs.copyFileSync(s, d);
  }
}
function build() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  copyDir(path.join(ROOT, 'public'), OUT);

  const postsDir = path.join(ROOT, 'content/posts');
  const posts = fs.readdirSync(postsDir).filter(f => f.endsWith('.md') && !f.startsWith('.')).map(f => {
    const p = parseFile(path.join(postsDir, f));
    p.slug = p.slug || f.replace(/\.md$/, '');
    p.url = p.game && site.games[p.game] ? `/${p.game}/${p.slug}/` : `/${p.slug}/`;
    p.tags = p.tags || [];
    p.sources = p.sources || [];
    p.category = p.category || 'novice';
    return p;
  }).filter(p => p.draft !== 'true').sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  site._posts = posts;
  for (const p of posts) {
    const md = markdown(p.body);
    const related = posts.filter(o => o !== p && (o.category === p.category || o.tags.some(t => p.tags.includes(t)))).slice(0, 3);
    write(`${p.url.slice(1)}index.html`, T.post(site, p, md, related));
  }

  // IGRE: središčna stran + strani, ki jih ustvari igra sama iz svojih podatkov (games/<id>/pages.js)
  const gameUrls = [];
  for (const [id, g] of Object.entries(site.games)) {
    const gPosts = posts.filter(p => p.game === id);
    const dataDir = path.join(ROOT, 'data', id);
    const data = {};
    if (fs.existsSync(dataDir)) for (const f of fs.readdirSync(dataDir).filter(f => f.endsWith('.json') && !f.startsWith('.'))) data[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
    let extra = { hubTools: [], hubHtml: '', urls: [] };
    const pj = path.join(ROOT, 'games', id, 'pages.js');
    if (fs.existsSync(pj)) extra = require(pj)({ site, game: { id, ...g }, posts: gPosts, data, T, markdown, write, esc, slugify, root: ROOT, out: OUT }) || extra;
    write(`${id}/index.html`, T.gameHub(site, { id, ...g }, gPosts, data, extra));
    gameUrls.push(`/${id}/`, ...(extra.urls || []));
    g.count = gPosts.length + (extra.hubTools || []).length; // za kartice na naslovnici
  }
  write('index.html', T.home(site, posts));
  write('games/index.html', T.gamesIndex(site));
  gameUrls.push('/games/');
  const cats = {};
  Object.keys(site.categories).forEach(c => cats[c] = []);
  posts.forEach(p => (cats[p.category] = cats[p.category] || []).push(p));
  for (const [c, list] of Object.entries(cats)) write(`category/${c}/index.html`, T.listPage(site, site.categories[c] || c, list, `/category/${c}/`));

  // statične strani (content/pages/*.md)
  const pagesDir = path.join(ROOT, 'content/pages');
  const pages = fs.existsSync(pagesDir) ? fs.readdirSync(pagesDir).filter(f => f.endsWith('.md') && !f.startsWith('.')) : [];
  for (const f of pages) {
    const p = parseFile(path.join(pagesDir, f)); p.slug = f.replace(/\.md$/, ''); p.url = `/${p.slug}/`;
    write(`${p.slug}/index.html`, T.page(site, p, markdown(p.body).html));
  }
  // orodja (src/tools/*.html – vsebina se vstavi v ovoj strani)
  const toolsDir = path.join(ROOT, 'src/tools');
  const tools = fs.existsSync(toolsDir) ? fs.readdirSync(toolsDir).filter(f => f.endsWith('.html') && !f.startsWith('.')) : [];
  for (const f of tools) {
    const raw = fs.readFileSync(path.join(toolsDir, f), 'utf8');
    const meta = JSON.parse((raw.match(/<!--META([\s\S]*?)-->/) || [, '{}'])[1]);
    const slug = f.replace(/\.html$/, '');
    write(`${slug}/index.html`, T.tool(site, { ...meta, slug, url: `/${slug}/` }, raw.replace(/<!--META[\s\S]*?-->/, '')));
  }

  // SEO datoteke
  const urls = ['/', ...gameUrls, ...posts.map(p => p.url), ...Object.keys(cats).map(c => `/category/${c}/`), ...pages.filter(f => f !== '404.md').map(f => `/${f.replace(/\.md$/, '')}/`), ...tools.map(f => `/${f.replace(/\.html$/, '')}/`)];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${site.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
  write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(site.name)}</title><link>${site.url}</link><description>${esc(site.description)}</description>\n${posts.slice(0, 20).map(p => `<item><title>${esc(p.title)}</title><link>${site.url}${p.url}</link><guid>${site.url}${p.url}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.description || '')}</description></item>`).join('\n')}\n</channel></rss>\n`);
  if (site.ads.adsenseClient) write('ads.txt', `google.com, ${site.ads.adsenseClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
  console.log(`✔ Zgrajeno: ${posts.length} člankov, ${gameUrls.length} strani iger, ${pages.length} strani, ${tools.length} orodij -> dist/`);
}

function serve() {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.ico': 'image/x-icon' };
  http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    let f = path.join(OUT, p);
    if (!f.startsWith(OUT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.existsSync(path.join(OUT, '404.html')) ? fs.readFileSync(path.join(OUT, '404.html')) : 'Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  }).listen(4321, () => console.log('▶ http://localhost:4321'));
}

build();
if (fs.existsSync(path.join(OUT, '404/index.html'))) { fs.renameSync(path.join(OUT, '404/index.html'), path.join(OUT, '404.html')); fs.rmdirSync(path.join(OUT, '404')); }
// macOS na FAT32 ustvarja ._ datoteke – ne smejo v objavo
(function clean(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.name.startsWith('._')) fs.rmSync(f, { force: true }); else if (e.isDirectory()) clean(f); } })(OUT);
if (process.argv.includes('--serve')) serve();
