// Valheim data scraper.
// Source: Valheim Wiki on Fandom (https://valheim.fandom.com) - CC BY-SA 3.0. We take only DATA (numbers, names,
// recipes, locations) parsed from infobox templates, no prose and no images.
'use strict';
const { getJSON, sleep } = require('../../scripts/lib/http');

const API = 'https://valheim.fandom.com/api.php';
const BASE = 'https://valheim.fandom.com/wiki/';
const SOURCE = { name: 'Valheim Wiki (Fandom)', url: 'https://valheim.fandom.com', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' };

// ---------- wikitext helpers ----------
function extractTemplates(text, kind) {
  const out = []; const re = new RegExp('\\{\\{\\s*infobox ' + kind + '\\s*(?=[|\\n])', 'ig'); let m;
  while ((m = re.exec(text))) {
    let depth = 0, i = m.index;
    for (; i < text.length; i++) {
      if (text.startsWith('{{', i)) { depth++; i++; } else if (text.startsWith('}}', i)) { depth--; i++; if (depth === 0) break; }
    }
    if (depth !== 0) continue; // malformed template - skip
    out.push(text.slice(m.index + m[0].length, i - 1));
  }
  return out;
}
function parseParams(body) {
  const params = {}; let depth = 0, cur = ''; const parts = [];
  for (let i = 0; i < body.length; i++) {
    const two = body.substr(i, 2);
    if (two === '{{' || two === '[[') { depth++; cur += two; i++; continue; }
    if (two === '}}' || two === ']]') { depth--; cur += two; i++; continue; }
    if (body[i] === '|' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += body[i];
  }
  parts.push(cur);
  for (const p of parts) { const k = p.indexOf('='); if (k < 0) continue; params[p.slice(0, k).trim().toLowerCase().replace(/\s+/g, ' ')] = p.slice(k + 1).trim(); }
  return params;
}
const clean = s => String(s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\{\{\s*item link\s*\|([^|}]+)(?:\|[^}]*)?\}\}/ig, '$1')
  .replace(/\{\{\s*duration\s*\|\s*(\d+)\s*\}\}/ig, '$1')
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1')
  .replace(/<br\s*\/?>/ig, '\n').replace(/<[^>]+>/g, '').replace(/'''?/g, '').replace(/&nbsp;/g, ' ');
const lines = s => clean(s).split('\n').map(l => l.replace(/^[\s*#:]+/, '').trim()).filter(Boolean);
const num = s => { const m = String(s || '').replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
const cap = s => s.replace(/\s+/g, ' ').trim();
const titleCase = s => cap(s);

function parseMaterials(s) {
  const out = [];
  for (const raw of lines(s)) {
    let m = raw.match(/^(.+?)\s*[x×]\s*(\d+)$/i); if (m) { out.push({ item: cap(m[1]), qty: +m[2] }); continue; }
    m = raw.match(/^(\d+)\s*[x×]?\s+(.+)$/i); if (m) { out.push({ item: cap(m[2]), qty: +m[1] }); continue; }
    if (/^[A-Za-z' -]+$/.test(raw) && raw.length < 40 && !/not craftable|loot only/i.test(raw)) out.push({ item: cap(raw), qty: 1 });
  }
  return out;
}
const list = s => lines(s).flatMap(l => l.split(/\s*,\s*/)).map(cap).filter(Boolean);

async function fetchByTemplate(tpl) {
  const j = await getJSON(`${API}?action=query&list=embeddedin&eititle=${encodeURIComponent(tpl)}&eilimit=500&format=json`);
  const titles = (j.query.embeddedin || []).map(x => x.title).filter(t => !/\/(doc|sandbox|testcases|Draft)$/i.test(t));
  const pages = [];
  for (let i = 0; i < titles.length; i += 50) {
    const r = await getJSON(`${API}?action=query&prop=revisions&rvprop=content|ids&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(titles.slice(i, i + 50).join('|'))}`);
    for (const p of r.query.pages) if (p.revisions) pages.push({ title: p.title, revid: p.revisions[0].revid, text: p.revisions[0].slots.main.content });
    await sleep(500);
  }
  return pages;
}

// ---------- parsers ----------
const FOOD_TYPES = new Set(['food', 'mead', 'feast']);
function parseItems(pages) {
  const out = [];
  for (const pg of pages) for (const body of extractTemplates(pg.text, 'item')) {
    const p = parseParams(body); const name = cap(clean(p.title || pg.title));
    const type = cap(clean(p.type)).toLowerCase(); if (!name || !type || /\|/.test(type)) continue;
    const rec = { name, page: pg.title, type, source: list(p.source || '').join(', '), usage: cap(clean(p.usage || '')), weight: num(p.weight), stack: num(p.stack), teleport: /^yes/i.test(clean(p.teleport)) ? true : /^no/i.test(clean(p.teleport)) ? false : null };
    const mats = parseMaterials(p.materials || ''); if (mats.length) rec.recipe = mats;
    if (p.quantity && num(p.quantity)) rec.yield = num(p.quantity);
    if (FOOD_TYPES.has(type)) {
      rec.health = num(p.health); rec.stamina = num(p.stamina); rec.eitr = num(p.eitr);
      rec.duration = num(p.duration); rec.healing = cap(clean(p.healing || ''));
      const eff = lines(p.effect || '').filter(l => !/^undefined$/i.test(l)).join('; '); if (eff) rec.effect = eff;
    }
    if (p.biomes) rec.biomes = list(p.biomes).join(', ');
    out.push(rec); break;
  }
  return out;
}
function parseCreatures(pages) {
  const out = [];
  for (const pg of pages) for (const body of extractTemplates(pg.text, 'creature')) {
    const p = parseParams(body); const name = cap(clean(p.title || pg.title));
    const health = num(p['health 0star']); if (!name || health == null) continue;
    const drops = lines(p.drops).flatMap(l => l.split(/\s*[,;]\s*/)).map(l => { const m = l.match(/^(.+?)\s*[x×]\s*(\d+)$/i); return m ? { item: cap(m[1]), qty: +m[2] } : { item: cap(l), qty: 1 }; }).filter(d => d.item);
    const rec = {
      name, page: pg.title, boss: /boss/i.test(clean(p.type)) || /boss/i.test(clean(p.faction)), faction: cap(clean(p.faction || '')),
      locations: list(p.location), tameable: /^y/i.test(clean(p.tameable)) ? true : /^n/i.test(clean(p.tameable)) ? false : null,
      health, healthStars: [num(p['health 1star']), num(p['health 2star'])],
      damage: lines(p['damage 0star']).slice(0, 8), drops,
      veryWeak: list(p.veryweak), weak: list(p.weak), resistant: list(p.resistant), veryResistant: list(p.veryresistant), immune: list(p.immune),
      stagger: cap(clean(p.stagger || '')), summon: cap(clean(p.summon || ''))
    };
    out.push(rec); break;
  }
  return out;
}
function parseGear(pages) {
  const out = [];
  for (const pg of pages) for (const kind of ['weapon', 'armor']) for (const body of extractTemplates(pg.text, kind)) {
    const p = parseParams(body); const name = cap(clean(p.title || ''));
    if (!name || /test/i.test(name)) continue;
    const rec = { name, page: pg.title, kind, type: cap(clean(p.type || '')), station: list(p.source).join(', '), craftingLevel: num(p['crafting level']), repairLevel: num(p['repair level']) };
    const mats = []; for (let q = 1; q <= 5; q++) { const m = parseMaterials(p['materials ' + q] || (q === 1 ? p.materials : '') || ''); if (m.length) mats.push(m); }
    if (!mats.length) continue;
    rec.recipe = mats[0]; rec.upgrades = mats.slice(1);
    const stats = {};
    for (const k of ['slash', 'pierce', 'blunt', 'chop', 'pickaxe', 'fire', 'frost', 'lightning', 'poison', 'spirit', 'knockback', 'stamina', 'block armor', 'parry', 'armor', 'durability', 'weight', 'movement speed', 'backstab', 'eitr', 'quantity']) if (p[k] != null && p[k] !== '') { const v = k === 'movement speed' ? cap(clean(p[k])) : num(p[k]); if (v != null && v !== '') stats[k] = v; }
    rec.stats = stats; out.push(rec);
  }
  return out;
}

const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function dedupe(arr) { const m = new Map(); for (const r of arr) if (!m.has(slug(r.name))) m.set(slug(r.name), r); return [...m.values()].sort((a, b) => a.name.localeCompare(b.name)); }

async function scrape() {
  const revisions = {};
  const [itemPages, creaturePages, weaponPages, armorPages] = [await fetchByTemplate('Template:Infobox item'), await fetchByTemplate('Template:Infobox creature'), await fetchByTemplate('Template:Infobox weapon'), await fetchByTemplate('Template:Infobox armor')];
  const items = dedupe(parseItems(itemPages)), creatures = dedupe(parseCreatures(creaturePages)), gear = dedupe(parseGear([...weaponPages, ...armorPages]));
  if (items.length < 150) throw new Error(`Valheim items: only ${items.length} records - wiki layout may have changed`);
  if (creatures.length < 40) throw new Error(`Valheim creatures: only ${creatures.length} records - wiki layout may have changed`);
  if (gear.length < 100) throw new Error(`Valheim gear: only ${gear.length} records - wiki layout may have changed`);
  if (items.filter(i => i.health != null).length < 30) throw new Error('Valheim food: too few foods parsed');
  for (const t of ['Food', 'Eikthyr', 'The Elder', 'Bonemass', 'Moder', 'Yagluth', 'The Queen', 'Fader', 'Cauldron', 'Iron sword']) { const pg = [...itemPages, ...creaturePages, ...weaponPages].find(p => p.title.toLowerCase() === t.toLowerCase()); if (pg) revisions[pg.title] = pg.revid; }
  const foodPage = await getJSON(`${API}?action=query&prop=revisions&rvprop=ids&format=json&formatversion=2&titles=Food|Boss|Biomes`);
  for (const p of foodPage.query.pages) if (p.revisions) revisions[p.title] = p.revisions[0].revid;
  return { source: SOURCE, revisions, files: { 'items.json': items, 'creatures.json': creatures, 'gear.json': gear } };
}

module.exports = { id: 'valheim', name: 'Valheim', steamAppId: 892970, wikiApi: API, wikiBase: BASE, source: SOURCE, scrape, slug };
