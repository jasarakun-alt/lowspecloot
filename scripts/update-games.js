#!/usr/bin/env node
// TEDENSKI NADZOR IGER
// Za vsako igro v games/<id>/scrape.js:
//   1. prenese podatke (če jih igra ima) v data/<id>/ in primerja s prejšnjimi,
//   2. preveri uradne novice na Steamu (popravki, posodobitve),
//   3. preveri, ali so se spremenile wiki strani, na katere se opirajo naši vodiči (frontmatter "sources:"),
//   4. zapiše poročilo reports/YYYY-MM-DD.md (+ reports/latest.md) s seznamom vodičev, ki jih je treba pregledati.
// Uporaba: node scripts/update-games.js [palworld]   (brez argumenta = vse igre)
'use strict';
const fs = require('fs');
const path = require('path');
const { getJSON, getText, sleep, revisionFromHtml } = require('./lib/http');

const ROOT = path.join(__dirname, '..');
const today = new Date().toISOString().slice(0, 10);
const only = process.argv[2];

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); };

// frontmatter vodičev: game + sources
function guides() {
  const dir = path.join(ROOT, 'content/posts');
  return fs.readdirSync(dir).filter(f => f.endsWith('.md') && !f.startsWith('.')).map(f => {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const fm = (raw.match(/^---\n([\s\S]*?)\n---/) || [, ''])[1];
    const get = k => (fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm')) || [, ''])[1].trim();
    const list = v => v.replace(/^\[|\]$/g, '').split(',').map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    return { file: f, slug: f.replace(/\.md$/, ''), title: get('title'), game: get('game'), sources: list(get('sources')), dataDeps: list(get('data')) };
  });
}

// razlika med dvema seznamoma objektov (po ključu name)
function diffList(prev, next, key = 'name') {
  if (!Array.isArray(prev) || !Array.isArray(next)) return null;
  const P = new Map(prev.map(x => [x[key], x])), N = new Map(next.map(x => [x[key], x]));
  const added = [...N.keys()].filter(k => !P.has(k)), removed = [...P.keys()].filter(k => !N.has(k));
  const changed = [];
  for (const [k, n] of N) {
    const p = P.get(k); if (!p) continue;
    const fields = Object.keys({ ...p, ...n }).filter(f => JSON.stringify(p[f]) !== JSON.stringify(n[f]));
    if (fields.length) changed.push({ name: k, fields: fields.map(f => `${f}: ${JSON.stringify(p[f])} → ${JSON.stringify(n[f])}`) });
  }
  return { added, removed, changed };
}

// Uradne novice razvijalca iz Steamovega RSS vira (store.steampowered.com/feeds – robots.txt dovoli;
// api.steampowered.com robotom ni dovoljen).
async function steamNews(appId) {
  const xml = await getText(`https://store.steampowered.com/feeds/news/app/${appId}/?l=english`);
  const dec = t => (t || '').replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map(m => {
    const tag = t => dec((m[1].match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1]);
    const url = tag('link');
    return { id: (url.match(/view\/(\d+)/) || [, url])[1], title: tag('title'), url, date: new Date(tag('pubDate')).toISOString(), summary: tag('description').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240) };
  });
}

// Za wikije, ki robotom ne dovolijo API-ja (wiki.gg, bg3.wiki): revizijo preberemo iz navadne strani članka.
async function wikiRevisionsHtml(base, titles) {
  const out = {};
  for (const t of titles) {
    try {
      const rev = revisionFromHtml(await getText(base + encodeURIComponent(t.replace(/ /g, '_'))));
      out[t] = rev ? { revid: rev.revid, timestamp: new Date().toISOString(), comment: '' } : { missing: true };
    } catch (e) { if (/HTTP 404/.test(e.message)) out[t] = { missing: true }; else throw e; }
  }
  return out;
}

async function wikiRevisions(api, titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 40) {
    const q = new URLSearchParams({ action: 'query', prop: 'revisions', titles: titles.slice(i, i + 40).join('|'), rvprop: 'ids|timestamp|comment|user', format: 'json', formatversion: '2', redirects: '1' });
    const j = await getJSON(`${api}?${q}`);
    for (const p of j.query?.pages || []) out[p.title] = p.missing ? { missing: true } : { revid: p.revisions[0].revid, timestamp: p.revisions[0].timestamp, comment: p.revisions[0].comment, user: p.revisions[0].user };
    for (const r of j.query?.redirects || []) if (out[r.to]) out[r.from] = out[r.to];
    await sleep(300);
  }
  return out;
}

(async () => {
  const gameDirs = fs.readdirSync(path.join(ROOT, 'games')).filter(d => !d.startsWith('.') && fs.existsSync(path.join(ROOT, 'games', d, 'scrape.js')));
  const allGuides = guides();
  const report = [`# Tedensko poročilo o igrah – ${today}`, ''];
  const summary = { date: today, games: {}, guidesToReview: [] };
  let anyChange = false;

  for (const id of gameDirs) {
    if (only && id !== only) continue;
    const g = require(path.join(ROOT, 'games', id, 'scrape.js'));
    const dataDir = path.join(ROOT, 'data', id);
    const state = readJSON(path.join(dataDir, 'state.json'), { news: [], revisions: {} });
    const sec = [`## ${g.name}`, ''];
    const review = new Map(); // slug -> razlogi
    const flag = (gd, why) => { if (!review.has(gd.slug)) review.set(gd.slug, { guide: gd, why: [] }); review.get(gd.slug).why.push(why); };
    const myGuides = allGuides.filter(x => x.game === id);
    const gs = { dataChanges: 0, news: 0, wikiChanges: 0, errors: [] };

    // 1) podatki
    if (g.scrape) {
      try {
        const res = await g.scrape();
        for (const [file, value] of Object.entries(res.files)) {
          const f = path.join(dataDir, file), prev = readJSON(f, null);
          const d = prev && diffList(prev, value);
          const same = prev && JSON.stringify(prev) === JSON.stringify(value);
          writeJSON(f, value);
          if (!prev) { sec.push(`- 🆕 **${file}**: prvi prenos (${Array.isArray(value) ? value.length + ' zapisov' : 'shranjeno'})`); continue; }
          if (same) continue;
          gs.dataChanges++; anyChange = true;
          if (d) {
            if (d.added.length) sec.push(`- ➕ **${file}** novi: ${d.added.join(', ')}`);
            if (d.removed.length) sec.push(`- ➖ **${file}** odstranjeni: ${d.removed.join(', ')}`);
            for (const c of d.changed.slice(0, 40)) sec.push(`- ✏️ **${c.name}**: ${c.fields.join('; ')}`);
            if (d.changed.length > 40) sec.push(`- … in še ${d.changed.length - 40} sprememb`);
          } else sec.push(`- ✏️ **${file}** spremenjen`);
          for (const gd of myGuides) if (!gd.dataDeps.length || gd.dataDeps.includes(file)) flag(gd, `podatki ${file} so se spremenili`);
        }
        writeJSON(path.join(dataDir, 'source.json'), { ...res.source, revisions: res.revisions, fetched: new Date().toISOString() });
      } catch (e) {
        gs.errors.push(`podatki: ${e.message}`);
        sec.push(/HTTP 403/.test(e.message) && process.env.GITHUB_ACTIONS ? `- ⚠️ Wiki za ${g.name} ne dovoli dostopa z GitHubovih strežnikov – podatki ostanejo od zadnjega prenosa. Osveži jih na svojem računalniku: \`node scripts/update-games.js ${id}\`` : `- ⚠️ Prenos podatkov ni uspel: ${e.message.slice(0, 160)}`);
      }
    }

    // 2) uradne novice (Steam)
    if (g.steamAppId) {
      try {
        const news = await steamNews(g.steamAppId);
        const seen = new Set(state.news);
        const fresh = news.filter(n => !seen.has(n.id));
        writeJSON(path.join(dataDir, 'news.json'), news.slice(0, 8));
        if (fresh.length && state.news.length) { // prvi zagon ne šteje kot sprememba
          gs.news = fresh.length; anyChange = true;
          sec.push('', '**Nove uradne novice:**');
          for (const n of fresh) sec.push(`- [${n.title}](${n.url}) (${n.date.slice(0, 10)})${/patch|update|hotfix|v\d|version/i.test(n.title) ? ' ⚠️ *verjetno popravek – preveri vse vodiče*' : ''}`);
          if (fresh.some(n => /patch|update|hotfix|v\d|version/i.test(n.title))) for (const gd of myGuides) flag(gd, 'nova posodobitev igre');
        }
        state.news = news.map(n => n.id);
      } catch (e) { gs.errors.push(`novice: ${e.message}`); sec.push(`- ⚠️ Steam novice: ${e.message}`); }
    }

    // 3) wiki strani, na katere se opirajo vodiči
    const titles = [...new Set(myGuides.flatMap(x => x.sources))];
    if ((g.wikiApi || g.wikiBase) && titles.length) {
      try {
        const revs = g.revisionMode === 'html' ? await wikiRevisionsHtml(g.wikiBase, titles) : await wikiRevisions(g.wikiApi, titles);
        const changedPages = [];
        for (const t of titles) {
          const now = revs[t], before = state.revisions[t];
          if (!now) continue;
          if (now.missing) { sec.push(`- ⚠️ Wiki stran **${t}** ne obstaja več`); continue; }
          if (before && before.revid !== now.revid) { changedPages.push(t); sec.push(`- 📝 Wiki **[${t}](${(g.wikiBase || g.source.url + '/wiki/') + encodeURIComponent(t.replace(/ /g, '_'))})** spremenjena ${g.revisionMode === 'html' ? '' : now.timestamp.slice(0, 10)}${now.comment ? ` – „${now.comment.slice(0, 120)}"` : ''} ([razlike](${(g.wikiIndex || (g.wikiApi || '').replace('api.php', 'index.php'))}?title=${encodeURIComponent(t)}&diff=${now.revid}&oldid=${before.revid}))`); }
          state.revisions[t] = now;
        }
        gs.wikiChanges = changedPages.length; if (changedPages.length) anyChange = true;
        for (const gd of myGuides) for (const t of gd.sources) if (changedPages.includes(t)) flag(gd, `wiki stran „${t}" spremenjena`);
      } catch (e) {
        gs.errors.push(`wiki: ${e.message}`);
        const blocked = /HTTP 403/.test(e.message) && process.env.GITHUB_ACTIONS;
        sec.push(blocked ? `- ⚠️ Wiki za ${g.name} ne dovoli dostopa z GitHubovih strežnikov. Spremembe wiki strani preveri na svojem računalniku: \`node scripts/update-games.js ${id}\` (Steam novice so preverjene).` : `- ⚠️ Wiki nadzor: ${e.message.slice(0, 160)}`);
      }
    }

    if (review.size) {
      sec.push('', '**Vodiči za pregled:**');
      for (const { guide, why } of review.values()) { sec.push(`- [ ] \`content/posts/${guide.file}\` – ${guide.title} (${[...new Set(why)].join('; ')})`); summary.guidesToReview.push({ game: id, file: guide.file, why: [...new Set(why)] }); }
    }
    if (sec.length === 2) sec.push('- Brez sprememb ✅');
    state.lastRun = new Date().toISOString();
    writeJSON(path.join(dataDir, 'state.json'), state);
    summary.games[id] = gs;
    report.push(...sec, '');
  }

  summary.changed = anyChange;
  const md = report.join('\n');
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'reports', `${today}.md`), md);
  fs.writeFileSync(path.join(ROOT, 'reports', 'latest.md'), md);
  writeJSON(path.join(ROOT, 'reports', 'latest.json'), summary);
  console.log(md);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${anyChange}\n`);
})();
