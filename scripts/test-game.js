#!/usr/bin/env node
// Preizkus ene igre BREZ vpliva na druge: zažene games/<id>/scrape.js, zapiše data/<id>/,
// nato pokliče games/<id>/pages.js in strani zapiše v začasno mapo (ne v dist/).
// Uporaba: node scripts/test-game.js <id> [--no-scrape] [--out /pot/do/mape]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..');
const id = process.argv[2];
if (!id) { console.error('Uporaba: node scripts/test-game.js <id>'); process.exit(1); }
const outArg = process.argv.indexOf('--out');
const OUT = outArg > 0 ? process.argv[outArg + 1] : fs.mkdtempSync(path.join(os.tmpdir(), `game-${id}-`));
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const T = require(path.join(ROOT, 'src/templates.js'));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
(async () => {
  const g = require(path.join(ROOT, 'games', id, 'scrape.js'));
  const dataDir = path.join(ROOT, 'data', id);
  if (g.scrape && !process.argv.includes('--no-scrape')) {
    const t = Date.now(); const res = await g.scrape();
    fs.mkdirSync(dataDir, { recursive: true });
    for (const [f, v] of Object.entries(res.files)) { fs.writeFileSync(path.join(dataDir, f), JSON.stringify(v, null, 1) + '\n'); console.log(`data/${id}/${f}: ${Array.isArray(v) ? v.length + ' zapisov' : 'objekt'}`); }
    fs.writeFileSync(path.join(dataDir, 'source.json'), JSON.stringify({ ...res.source, revisions: res.revisions, fetched: new Date().toISOString() }, null, 1));
    console.log(`scrape: ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
  const data = {};
  if (fs.existsSync(dataDir)) for (const f of fs.readdirSync(dataDir).filter(f => f.endsWith('.json') && !f.startsWith('.'))) data[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
  const gameCfg = site.games[id] || { name: g.name, short: id.slice(0, 3).toUpperCase(), color: '#888', description: '', attribution: '' };
  let n = 0;
  const write = (rel, html) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); n++; };
  site._posts = [];
  const pj = path.join(ROOT, 'games', id, 'pages.js');
  const extra = fs.existsSync(pj) ? require(pj)({ site, game: { id, ...gameCfg }, posts: [], data, T, markdown: () => ({ html: '', toc: [] }), write, esc, slugify, root: ROOT, out: OUT }) || {} : {};
  write(`${id}/index.html`, T.gameHub(site, { id, ...gameCfg }, [], data, extra));
  console.log(`✔ ${n} strani -> ${OUT}  (urls: ${(extra.urls || []).length}, orodja na središčni strani: ${(extra.hubTools || []).length})`);
})().catch(e => { console.error('✖', e); process.exit(1); });
