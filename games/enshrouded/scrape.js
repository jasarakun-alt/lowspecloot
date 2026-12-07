// Enshrouded zbiralnik podatkov.
// Vir: Enshrouded Wiki (https://enshrouded.wiki.gg) – licenca CC BY-SA 4.0 (komercialna raba z navedbo vira in pod isto licenco).
// Jemljemo samo PODATKE (recepti, viri, sovražniki, orožje), ne opisnih besedil ali slik.
// Bere SAMO navadne strani člankov (/wiki/Naslov), ki jih robots.txt dovoljuje – nikoli api.php, index.php ali Special:.
'use strict';
const { getText, revisionFromHtml } = require('../../scripts/lib/http');

const HOST = 'https://enshrouded.wiki.gg';
const SOURCE = { name: 'Enshrouded Wiki', url: HOST, license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };

// ---------- majhni pomočniki za HTML ----------
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const text = s => decode(String(s || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const lines = s => String(s || '').split(/<br\s*\/?>/i).map(text).filter(Boolean);
const num = s => { const n = parseInt(s, 10); return Number.isNaN(n) ? null : n; };
const pageUrl = p => `${HOST}/wiki/${p.replace(/ /g, '_')}`;
const wikiLinks = h => [...h.matchAll(/href="\/wiki\/([^"#?]+)"/g)].map(m => decodeURIComponent(m[1]));
const isArticle = p => !/^(File|Special|Category|Talk|Template|Help|User|Quests|Enshrouded_Wiki|Guide|MediaWiki)[:/]/i.test(p) && !p.includes(':');

const cache = new Map();
const revisions = {};
async function page(title) {
  if (cache.has(title)) return cache.get(title);
  const html = await getText(pageUrl(title));
  const rev = revisionFromHtml(html);
  if (rev) revisions[rev.page || title] = rev.revid;
  cache.set(title, html);
  return html;
}
async function tryPage(title) { try { return await page(title); } catch (e) { if (e.robots) throw e; return null; } }

// ---------- recepti ----------
const CRAFTERS = new Set(['Manual Crafting', 'Blacksmith', 'Alchemist', 'Carpenter', 'Hunter', 'Farmer', 'Collector', 'Bard', 'Fisher', 'Ancient Researcher', 'Barber']);
const COSMETIC = new Set(['Coloring Station', 'Lunar New Year Trader']);
// "Wood Logs x10" / "Acid Bite x20"
function nameQty(line) { line = line.replace(/^File:.*?\.(?:png|gif|jpe?g|webp)\s+/i, ''); const m = line.match(/^(.*?)\s*[x×]\s*(\d+)$/i); return m ? { name: m[1].trim(), qty: +m[2] } : { name: line.trim(), qty: 1 }; }

function makeRecipe(product, ingredients, time, stations) {
  if (!product || !ingredients.length) return null;
  const st = stations.filter(Boolean);
  if (st.some(s => COSMETIC.has(s))) return null;
  const ci = st.findIndex(s => CRAFTERS.has(s));
  const crafter = ci >= 0 ? st[ci] : '';
  const rest = st.filter((_, i) => i !== ci);
  return { name: product.name, rec: { qty: product.qty || 1, crafter, station: rest[0] || '', station2: rest[1] || '', time: time || '', ingredients: ingredients.map(g => ({ name: g.name, qty: g.qty || 1 })) } };
}

// Blok "Ingredients / Workstation / Craft Time / Product" (v seznamih Food, Tools, Spells, na straneh postaj ...)
function recipeBlocks(html) {
  const out = [];
  for (const t of html.match(/<table[^>]*border: none[^>]*>[\s\S]*?<\/table>/g) || []) {
    const f = { stations: [] };
    for (const r of t.matchAll(/<tr>\s*<td><b>([^<]+)<\/b>:?<\/td>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/g)) {
      const label = text(r[1]).replace(/:$/, '').toLowerCase(), cell = r[2];
      if (label === 'ingredients') f.ing = lines(cell).map(nameQty);
      else if (label.startsWith('workstation') || label.startsWith('crafting station')) f.stations.push(...lines(cell));
      else if (label === 'craft time') f.time = text(cell);
      else if (label === 'product') f.prod = lines(cell).map(nameQty)[0];
    }
    const r = f.ing && f.prod && makeRecipe(f.prod, f.ing, f.time, f.stations);
    if (r) out.push(r);
  }
  return out;
}

// Dinamična tabela "Crafted Here": Item | Ingredients | Craft Time | Crafting Stations
function dynamicRecipeRows(html) {
  const out = [];
  for (const t of html.match(/<table class="cargoDynamicTable[\s\S]*?<\/table>/g) || []) {
    const head = text((t.match(/<thead>[\s\S]*?<\/thead>/) || [''])[0]);
    if (!/Ingredients/.test(head) || !/Crafting Stations/.test(head)) continue;
    for (const row of t.split(/<tr data-mw-details/).slice(1)) {
      const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1]);
      if (cells.length < 4) continue;
      const prod = lines(cells[0]).map(nameQty)[0];
      const r = prod && makeRecipe(prod, lines(cells[1]).map(nameQty), text(cells[2]), lines(cells[3]));
      if (r) out.push(r);
    }
  }
  return out;
}

// ---------- sovražniki ----------
function parseCreature(html) {
  const title = text((html.match(/class="druid-title">([\s\S]*?)<\/div>/) || [])[1]);
  if (!title) return null;
  const row = label => { const m = html.match(new RegExp(`druid-data-${label}[^"]*"[^>]*>([\\s\\S]*?)</div></div>`)); return m ? m[1] : ''; };
  const faction = text(row('Faction')), health = text(row('Health'));
  const regions = text(row('Region').replace(/<a [^>]*>/g, '').replace(/<\/a>/g, '').replace(/&#32;/g, ' ')).split(',').map(s => s.trim()).filter(Boolean);
  const drops = [];
  const dt = (html.match(/<table[^>]*item-drops[\s\S]*?<\/table>/) || [''])[0];
  for (const r of dt.split(/<tr>/).slice(1)) {
    const c = [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => text(m[1]));
    if (c.length >= 5 && c[1]) drops.push({ item: c[1], qty: c[2], note: c[4] });
  }
  return { title, faction, type: text(row('Type')), health, regions, drops, hasInfo: !!(faction || regions.length || drops.length) };
}

// ---------- orožje + lastnosti ----------
function parseWeapons(html) {
  const weapons = [], perks = new Map();
  const t = (html.match(/<table class="cargoDynamicTable[\s\S]*?<\/table>/) || [''])[0];
  for (const row of t.split(/<tr data-mw-details/).slice(1)) {
    const name = text((row.match(/weapon-card-name">([\s\S]*?)<\/div>/) || [])[1]);
    if (!name) continue;
    const sources = [...row.matchAll(/weapon-source-pill">([^<]*)</g)].map(m => decode(m[1]).trim()).filter(Boolean);
    const wp = [];
    for (const m of row.matchAll(/weapon-perk-name">([^<]*)<\/div><div class="weapon-perk-desc">([^<]*)</g)) {
      const n = decode(m[1]).trim(); wp.push(n);
      if (n && !perks.has(n)) perks.set(n, decode(m[2]).trim());
    }
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1]);
    weapons.push({ name, type: text(cells[cells.length - 1]), perks: wp, sources, attackSpeed: '', parryPower: '', drawSpeed: '', arrowSpeed: '', manaRegen: '', overcharge: '' });
  }
  return { weapons, perks };
}

const LIST_PAGES = ['Crafting', 'Arrows', 'Armor', 'Backpacks', 'Consumables', 'Dyes', 'Food', 'Gems', 'Gliders', 'Rings', 'Shields', 'Spells', 'Tools', 'Building', 'Decorations', 'Comfort', 'Collectibles', 'Flame_Altar', 'Animal_Husbandry', 'Fishing', 'Seedlings', 'Sets', 'Survivors'];
const CRAFTER_PAGES = ['Manual_Crafting', 'Blacksmith', 'Alchemist', 'Carpenter', 'Hunter', 'Farmer', 'Collector', 'Bard', 'Fisher', 'Ancient_Researcher'];
const FACTION_PAGES = ['The_Fell', 'The_Scavengers', 'The_Vukah', 'The_Hollow', 'The_Drak', 'The_Ancient_Constructs', 'Flora_and_Fauna'];

async function scrape() {
  // ---------- recepti ----------
  const stationPages = new Set([...CRAFTER_PAGES, ...LIST_PAGES]);
  const crafting = await page('Crafting');
  // postaje: povezave v prvem stolpcu tabel "Workshop/Equipment"
  for (const t of crafting.match(/<table class="wikitable"[\s\S]*?<\/table>\s*<\/div>\s*<\/td>\s*<\/tr>\s*<\/tbody><\/table>|<table class="wikitable"[\s\S]*?<\/table>/g) || [])
    for (const m of t.matchAll(/<tr>\s*<td><div class="center">[\s\S]*?<a href="\/wiki\/([^"#?]+)"[^>]*>[^<]*<\/a>\s*<\/td>/g)) { const p = decodeURIComponent(m[1]); if (isArticle(p)) stationPages.add(p); }
  // podstrani okraskov (Decorations/Doors, Decorations/Statues ...) in gradnje
  for (const hub of ['Decorations', 'Building', 'Comfort']) {
    const html = await tryPage(hub);
    if (html) for (const p of wikiLinks(html.slice(html.indexOf('mw-parser-output')))) if (p.startsWith(hub + '/') && !p.includes(':')) stationPages.add(p);
  }
  const items = new Map(), seenRec = new Set();
  let recipePages = 0;
  for (const p of stationPages) {
    const html = await tryPage(p);
    if (!html) continue;
    recipePages++;
    for (const { name, rec } of [...recipeBlocks(html), ...dynamicRecipeRows(html)]) {
      const key = `${name}|${rec.crafter}|${rec.station}|${rec.station2}|${rec.ingredients.map(g => g.name + g.qty).sort().join(',')}`;
      if (seenRec.has(key)) continue;
      seenRec.add(key);
      if (!items.has(name)) items.set(name, { name, recipes: [] });
      items.get(name).recipes.push(rec);
    }
  }
  const recipeList = [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
  if (recipeList.length < 250) throw new Error(`Recepti: samo ${recipeList.length} predmetov iz ${recipePages} strani – wiki se je morda spremenil`);

  // ---------- orožje + lastnosti ----------
  const { weapons, perks } = parseWeapons(await page('Weapons'));
  const weaponList = weapons.sort((a, b) => a.name.localeCompare(b.name));
  if (weaponList.length < 150) throw new Error(`Orožje: samo ${weaponList.length} zapisov – wiki se je morda spremenil`);
  const perkList = [...perks].map(([name, description]) => ({ name, description })).sort((a, b) => a.name.localeCompare(b.name));
  if (perkList.length < 20) throw new Error(`Lastnosti: samo ${perkList.length} zapisov – wiki se je morda spremenil`);

  // ---------- sovražniki / živali ----------
  const bestiary = await page('Bestiary');
  const factions = new Set(FACTION_PAGES);
  for (const p of wikiLinks(bestiary.slice(bestiary.indexOf('gallery')))) if (/^(The_|Flora)/.test(p)) factions.add(p);
  const names = new Set();
  const skip = new Set([...factions, 'Bestiary', 'Embervale', 'Main_Page', 'Fell', 'Shroud']);
  for (const f of factions) {
    const html = await tryPage(f);
    if (!html) continue;
    const body = html.slice(html.indexOf('mw-parser-output'), html.indexOf('printfooter') > 0 ? html.indexOf('printfooter') : undefined);
    for (const m of body.matchAll(/<div class="gallerytext"><a href="\/wiki\/([^"#?]+)"/g)) { const p = decodeURIComponent(m[1]); if (isArticle(p) && !skip.has(p)) names.add(p); }
  }
  const creatures = [];
  const seenC = new Set();
  for (const p of names) {
    const html = await tryPage(p);
    const c = html && parseCreature(html);
    if (!c || !c.hasInfo || seenC.has(c.title)) continue;
    seenC.add(c.title);
    creatures.push({ name: c.title, faction: c.faction, type: c.type, health: c.health, regions: c.regions, drops: c.drops });
  }
  creatures.sort((a, b) => a.name.localeCompare(b.name));
  if (creatures.length < 60) throw new Error(`Sovražniki: samo ${creatures.length} zapisov – wiki se je morda spremenil`);

  return {
    source: SOURCE,
    revisions,
    files: { 'recipes.json': recipeList, 'creatures.json': creatures, 'weapons.json': weaponList, 'perks.json': perkList }
  };
}

module.exports = { id: 'enshrouded', name: 'Enshrouded', steamAppId: 1203620, revisionMode: 'html', wikiBase: `${HOST}/wiki/`, wikiIndex: `${HOST}/index.php`, source: SOURCE, scrape };
