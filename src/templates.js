'use strict';
// HTML predloge. Vse oglasne pozicije gredo skozi adSlot() – en sam kraj za vklop/izklop oglasov.
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

function adSlot(site, kind) {
  const a = site.ads;
  const slot = a.slots[kind];
  if (a.adsenseClient && slot) {
    return `<div class="ad ad-${kind}"><span class="ad-label">Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="${a.adsenseClient}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
  }
  // Brez ID-jev: rezervirano mesto (prepreči CLS in pokaže postavitev)
  return a.showPlaceholders ? `<div class="ad ad-${kind} ad-ph"><span class="ad-label">Ad slot · ${kind}</span></div>` : '';
}

function head(site, { title, description, url, image, type = 'website', jsonld, lang }) {
  const full = title ? `${title} · ${site.name}` : `${site.name} – ${site.tagline}`;
  const canon = site.url + (url || '/');
  return `<!DOCTYPE html>
<html lang="${lang || site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description || site.description)}">
<link rel="canonical" href="${canon}">
<meta property="og:title" content="${esc(title || site.name)}">
<meta property="og:description" content="${esc(description || site.description)}">
<meta property="og:url" content="${canon}">
<meta property="og:type" content="${type}">
<meta property="og:image" content="${site.url}${image || '/og.png'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d0f1a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" href="/rss.xml" title="${esc(site.name)}">
<link rel="stylesheet" href="/style.css">
${site.ads.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.ads.adsenseClient}" crossorigin="anonymous"></script>` : '<!-- AdSense: set ads.adsenseClient in site.json -->'}
${site.analytics ? site.analytics : ''}
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap top-in">
    <a class="logo" href="/">${site.logoSvg}<span>${esc(site.name)}</span></a>
    <nav>${site.nav.map(n => `<a href="${n.url}">${esc(n.label)}</a>`).join('')}</nav>
  </div>
</header>
${adSlot(site, 'header')}
<main id="main" class="wrap">`;
}

function foot(site) {
  return `</main>
<footer class="foot">
  <div class="wrap foot-in">
    <div><strong>${esc(site.name)}</strong><p>${esc(site.description)}</p></div>
    <div class="foot-links">${site.footer.map(n => `<a href="${n.url}">${esc(n.label)}</a>`).join('')}<a href="/rss.xml">RSS</a></div>
  </div>
  <div class="wrap small">© ${new Date().getFullYear()} ${esc(site.name)}. All game names and trademarks belong to their respective owners.</div>
</footer>
</body></html>`;
}

const card = p => `<article class="card">
  <a href="${p.url}" class="card-img" style="--h:${p.hue || (p.slug.length * 37) % 360}">${p.image ? `<img src="${p.image}" alt="" loading="lazy">` : `<span>${esc((p.label || p.title).slice(0, 4).toUpperCase())}</span>`}</a>
  <div class="card-body">
    <span class="pill">${esc(p.categoryLabel || p.category)}</span>
    <h3><a href="${p.url}">${esc(p.title)}</a></h3>
    <p>${esc(p.description || '')}</p>
    <time datetime="${p.date}">${fmtDate(p.date)}</time> · ${p.readMin} min
  </div>
</article>`;

function label(site, posts) { posts.forEach(p => p.categoryLabel = p.game && site.games[p.game] ? site.games[p.game].name : (site.categories[p.category] || p.category)); return posts; }

const gameCard = (id, g, n) => `<a class="game-card" href="/${id}/" style="--gc:${g.color}"><span class="gc-ico">${esc(g.short)}</span><div><h3>${esc(g.name)}</h3><p>${esc(g.blurb)}</p><small>${n} guides & tools →</small></div></a>`;

function home(site, posts) {
  label(site, posts);
  const hero = posts.find(p => p.game) || posts[0];
  const rest = posts.filter(p => p !== hero);
  return head(site, { jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.url } }) + `
<section class="hero">
  <div><span class="kicker">${esc(site.tagline)}</span><h1>${esc(site.heroTitle)}</h1><p>${esc(site.heroText)}</p>
  <div class="hero-cta">${site.heroLinks.map((l, i) => `<a class="btn ${i ? 'ghost' : ''}" href="${l.url}">${esc(l.label)}</a>`).join('')}</div></div>
  ${hero ? `<a class="hero-post" href="${hero.url}"><span class="pill">Latest</span><h2>${esc(hero.title)}</h2><p>${esc(hero.description || '')}</p></a>` : ''}
</section>
<h2 class="sec">Pick your game <a class="note" href="/games/" style="font-size:.85rem;margin-left:8px">all games →</a></h2>
<div class="games">${Object.entries(site.games).sort((a, b) => (b[1].count || 0) - (a[1].count || 0)).slice(0, 6).map(([id, g]) => gameCard(id, g, g.count ?? posts.filter(p => p.game === id).length)).join('')}</div>
<div class="layout"><div>
<h2 class="sec">Latest guides</h2>
<div class="grid">${rest.map(card).join('')}</div>
</div>
<aside class="side">${sidebar(site, posts)}</aside></div>` + foot(site);
}

function sidebar(site) {
  const posts = site._posts || [];
  return `<div class="box"><h4>Games</h4>${Object.entries(site.games).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([id, g]) => `<a class="side-link" href="/${id}/">${esc(g.name)} <small>›</small></a>`).join('')}</div>
<div class="box"><h4>PC & free games</h4>${Object.entries(site.categories).map(([k, v]) => `<a class="side-link" href="/category/${k}/">${esc(v)} <small>${posts.filter(p => p.category === k).length}</small></a>`).join('')}</div>
${adSlot(site, 'sidebar')}
<div class="box"><h4>Tools</h4>${site.tools.map(t => `<a class="side-link" href="${t.url}">${esc(t.label)}</a>`).join('')}</div>`;
}

function listPage(site, title, posts, url) {
  label(site, posts);
  return head(site, { title, url }) + `<h1 class="page-h">${esc(title)}</h1><div class="layout"><div class="grid">${posts.map(card).join('')}</div><aside class="side">${sidebar(site, posts)}</aside></div>` + foot(site);
}

function post(site, p, md, related) {
  label(site, [p, ...related]);
  const jsonld = { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated || p.date, author: { '@type': 'Person', name: p.author || site.author }, publisher: { '@type': 'Organization', name: site.name } };
  return head(site, { title: p.title, description: p.description, url: p.url, image: p.image, type: 'article', jsonld }) + `
<div class="layout"><article class="post">
  <nav class="crumbs"><a href="/">Home</a> › ${p.game && site.games[p.game] ? `<a href="/${p.game}/">${esc(site.games[p.game].name)}</a>` : `<a href="/category/${p.category}/">${esc(p.categoryLabel)}</a>`}</nav>
  <h1>${esc(p.title)}</h1>
  <div class="meta">${esc(p.author || site.author)} · <time datetime="${p.date}">${fmtDate(p.date)}</time>${p.updated ? ` · updated ${fmtDate(p.updated)}` : ''} · ${p.readMin} min read</div>
  ${p.description ? `<p class="lead">${esc(p.description)}</p>` : ''}
  ${md.toc.length > 2 ? `<details class="toc" open><summary>On this page</summary><ol>${md.toc.map(t => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol></details>` : ''}
  <div class="prose">${md.html}</div>
  ${p.game && site.games[p.game] ? `<p class="note">Game data on ${esc(site.games[p.game].name)} pages is checked weekly against official patch notes and community sources.${site.games[p.game].attribution ? ' ' + site.games[p.game].attribution : ''}</p>` : ''}
  ${adSlot(site, 'after-article')}
  ${p.tags.length ? `<div class="tags">${p.tags.map(t => `<span class="pill">#${esc(t)}</span>`).join('')}</div>` : ''}
  ${related.length ? `<h2 class="sec">Read next</h2><div class="grid g3">${related.map(card).join('')}</div>` : ''}
</article><aside class="side">${sidebar(site, [])}</aside></div>` + foot(site);
}

function page(site, p, html) {
  return head(site, { title: p.title, description: p.description, url: p.url }) + `<article class="post narrow"><h1>${esc(p.title)}</h1><div class="prose">${html}</div></article>` + foot(site);
}

function tool(site, t, html) {
  return head(site, { title: t.title, description: t.description, url: t.url, lang: t.lang }) + `<div class="layout"><div class="post"><h1>${esc(t.title)}</h1><p class="lead">${esc(t.description)}</p>${html}${adSlot(site, 'after-article')}</div><aside class="side">${sidebar(site, [])}</aside></div>` + foot(site);
}

// Splošen ovoj za strani, ki jih ustvarijo igre (games/<id>/pages.js)
function wrap(site, meta, html, { crumbs = [], side = true } = {}) {
  return head(site, meta) + `<div class="${side ? 'layout' : ''}"><div class="post">${crumbs.length ? `<nav class="crumbs"><a href="/">Home</a>${crumbs.map(c => ` › <a href="${c.url}">${esc(c.label)}</a>`).join('')}</nav>` : ''}${html}${adSlot(site, 'after-article')}</div>${side ? `<aside class="side">${sidebar(site)}</aside>` : ''}</div>` + foot(site);
}

function gameHub(site, g, posts, data, extra) {
  label(site, posts);
  const news = data.news || [];
  const jsonld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${g.name} guides`, url: `${site.url}/${g.id}/` };
  return head(site, { title: `${g.name} guides, tools & updates`, description: g.description, url: `/${g.id}/`, jsonld }) + `
<section class="game-hero" style="--gc:${g.color}"><span class="gc-ico big">${esc(g.short)}</span><div><span class="kicker">Game hub</span><h1>${esc(g.name)}</h1><p>${esc(g.description)}</p></div></section>
<div class="layout"><div>
${(extra.hubTools || []).length ? `<h2 class="sec">Tools & databases</h2><div class="tools">${extra.hubTools.map(t => `<a class="tool-card" href="${t.url}"><strong>${esc(t.label)}</strong><span>${esc(t.text)}</span></a>`).join('')}</div>` : ''}
<h2 class="sec">${esc(g.name)} guides</h2>
${posts.length ? `<div class="grid">${posts.map(card).join('')}</div>` : '<p>Guides coming soon.</p>'}
${extra.hubHtml || ''}
${news.length ? `<h2 class="sec">Latest official updates</h2><ul class="news">${news.slice(0, 5).map(n => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener nofollow">${esc(n.title)}</a> <small>${fmtDate(n.date)}</small></li>`).join('')}</ul><p class="note">From the developer's official Steam announcements. We re-check our ${esc(g.name)} pages after every update.</p>` : ''}
${g.attribution ? `<p class="note">${g.attribution}</p>` : ''}
</div><aside class="side">${sidebar(site)}</aside></div>` + foot(site);
}

function gamesIndex(site) {
  const list = Object.entries(site.games).sort((a, b) => a[1].name.localeCompare(b[1].name));
  return head(site, { title: 'All games – guides, tools & databases', description: `Guides, tools and data for ${list.length} games: ${list.map(([, g]) => g.name).join(', ')}. Checked weekly against game updates.`, url: '/games/' }) + `<h1 class="page-h">All games</h1><p class="lead">Every game we cover. Each hub has guides, tools and data that we re-check every week after game updates.</p><div class="games">${list.map(([id, g]) => gameCard(id, g, g.count ?? 0)).join('')}</div>` + foot(site);
}

module.exports = { gamesIndex, adSlot, home, post, page, listPage, tool, wrap, gameHub, esc, fmtDate };
