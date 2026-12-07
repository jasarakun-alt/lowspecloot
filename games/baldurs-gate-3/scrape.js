// Baldur's Gate 3 zbiralnik podatkov.
// Vir: BG3 Wiki (https://bg3.wiki) – dvojna licenca CC BY-NC-SA 4.0 ALI CC BY-SA 4.0; uporabljamo CC BY-SA 4.0
// (komercialna raba z navedbo vira, pod isto licenco).
// robots.txt prepoveduje /w/api.php, index.php, ?action= in Special: strani, zato beremo SAMO navadne
// strani člankov (/wiki/<Naslov>, izrisan HTML):
//  1. sezname po vrstah (/wiki/Longswords, /wiki/Rings, /wiki/Armour ...) – tabele z imenom, redkostjo, težo, ceno, učinki;
//  2. strani posameznih predmetov SAMO za redke, zelo redke, legendarne in zgodbene predmete (kjer je "Where to find") –
//     skupaj ~450 zahtevkov na zagon; navadni in nenavadni predmeti ostanejo brez lokacije (pages.js to prenese).
'use strict';
const { getText, revisionFromHtml } = require('../../scripts/lib/http');

const BASE = 'https://bg3.wiki/wiki/';
const INDEX = 'https://bg3.wiki/index.php';
const SOURCE = { name: 'BG3 Wiki', url: 'https://bg3.wiki', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };
const RARITY = ['common', 'uncommon', 'rare', 'very rare', 'legendary', 'story'];
const DETAIL_RARITY = new Set(['rare', 'very rare', 'legendary', 'story']);
const MAX_DETAIL = 480;
const SLOT = { Helmets: 'Helmet', Boots: 'Boots', Gloves: 'Gloves', Cloaks: 'Cloak', Amulets: 'Amulet', Rings: 'Ring', Shields: 'Shield', 'Light Armour': 'Light armour', 'Medium Armour': 'Medium armour', 'Heavy Armour': 'Heavy armour', Clothing: 'Clothing' };

const WEAPON_PAGES = ['Battleaxes', 'Clubs', 'Daggers', 'Darts', 'Flails', 'Glaives', 'Greataxes', 'Greatclubs', 'Greatswords', 'Halberds', 'Hand_Crossbows', 'Handaxes', 'Heavy_Crossbows', 'Javelins', 'Light_Crossbows', 'Light_Hammers', 'Longbows', 'Longswords', 'Maces', 'Mauls', 'Morningstars', 'Pikes', 'Quarterstaves', 'Rapiers', 'Scimitars', 'Shortbows', 'Shortswords', 'Sickles', 'Slings', 'Spears', 'Tridents', 'War_Picks', 'Warhammers'];
const SIMPLE = new Set(['Clubs', 'Daggers', 'Darts', 'Greatclubs', 'Handaxes', 'Javelins', 'Light Crossbows', 'Light Hammers', 'Maces', 'Quarterstaves', 'Shortbows', 'Sickles', 'Slings', 'Spears']);
const RANGED = new Set(['Darts', 'Hand Crossbows', 'Heavy Crossbows', 'Light Crossbows', 'Longbows', 'Shortbows', 'Slings']);
const TWO_HANDED = new Set(['Darts', 'Greataxes', 'Greatclubs', 'Greatswords', 'Glaives', 'Halberds', 'Heavy Crossbows', 'Light Crossbows', 'Longbows', 'Mauls', 'Pikes', 'Shortbows']);
const VERSATILE = new Set(['Battleaxes', 'Longswords', 'Quarterstaves', 'Spears', 'Tridents', 'Warhammers']);
// [stran, vrsta | null = tri tabele za lahke/srednje/težke oklepe]
const ARMOUR_PAGES = [['Armour', null], ['Clothing', 'Clothing'], ['Cloaks', 'Cloaks'], ['Amulets', 'Amulets'], ['Rings', 'Rings'], ['Footwear', 'Boots'], ['Handwear', 'Gloves'], ['Headwear', 'Helmets'], ['Shields_(equipment)', 'Shields']];
const ARMOUR_ORDER = ['Light Armour', 'Medium Armour', 'Heavy Armour'];
const EXTRA_REV_PAGES = ['Weapons', 'Equipment', 'Items', 'Armour_Class', 'Attacks'];

// ---------- HTML pomočniki ----------
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', times: '×', minus: '-' };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
  return ENT[e.toLowerCase()] ?? m;
});
const stripTags = h => h.replace(/<(script|style|picture)[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
const text = h => decode(stripTags(h || '')).replace(/[⁠​]/g, '').replace(/\s+/g, ' ').replace(/\s+([.,;:!?)])/g, '$1').replace(/\(\s+/g, '(').trim();
const titleOf = href => decode(decodeURIComponent((href.match(/^\/wiki\/([^#?]+)/) || [])[1] || '').replace(/_/g, ' '));
const num = v => { const n = parseFloat(String(v || '').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : null; };
const kg = v => { const m = String(v || '').match(/([\d.]+)\s*kg/); return m ? parseFloat(m[1]) : null; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function tables(html) {
  const out = [];
  const cut = html.indexOf('id="Legacy_content"'); // zapuščena vsebina ni v igri
  const h = cut > 0 ? html.slice(0, cut) : html;
  const re = /<table class="wikitable[^"]*sortable[^"]*"[^>]*>([\s\S]*?)<\/table>/g; let m;
  while ((m = re.exec(h))) out.push(m[1]);
  return out;
}
function rowsOf(table) {
  return [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<t([dh])[^>]*>([\s\S]*?)<\/t\1>/g)].map(c => c[2]));
}

// Posebni učinki (stolpec "Special" ali odsek Special na strani): <ul><li> = učinki, <dl><dt> = pasivne sposobnosti / urokci
function parseSpecial(html) {
  const effects = [], passives = [];
  for (const m of html.matchAll(/<ul[^>]*>([\s\S]*?)<\/ul>/g)) for (const li of m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)) { const t = text(li[1]); if (t) effects.push(t); }
  for (const m of html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*(?:<dd[^>]*>([\s\S]*?)<\/dd>)?/g)) {
    const name = linkTitle(m[1]) || text(m[1].replace(/<abbr[\s\S]*?<\/abbr>/g, '')).replace(/\(\s*\)/g, '').trim();
    if (!name) continue;
    if (/^\s*cast\b/i.test(text(m[2] || ''))) effects.push(name); else passives.push(name);
  }
  return { effects: [...new Set(effects)].filter(e => !/^Disadvantage on Stealth checks\.?$/i.test(e)), passives: [...new Set(passives)] };
}
function linkTitle(h) {
  for (const a of h.matchAll(/<a [^>]*?title="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)) if (text(a[2])) return decode(a[1]);
  return '';
}

// ---------- seznami ----------
function parseList(html, cfgType, page) {
  const tabs = tables(html);
  const out = [];
  tabs.forEach((tb, ti) => {
    const type = cfgType || ARMOUR_ORDER[ti];
    if (!type) return;
    const rows = rowsOf(tb); if (rows.length < 2) return;
    const head = rows[0].map(c => text(c).toLowerCase());
    const col = n => head.findIndex(h => h === n || h.startsWith(n));
    const ix = { ench: col('ench'), dmg: head.findIndex(h => h === 'damage'), dtype: col('damage type'), ac: col('armour class'), stealth: col('stealth'), weight: col('weight'), price: col('price'), special: col('special'), where: col('where') };
    for (const r of rows.slice(1)) {
      if (!r[0]) continue;
      const a = r[0].match(/<a href="(\/wiki\/[^"]+)" title="([^"]*)"><span style="color:/); if (!a) continue;
      const rar = (r[0].match(/bg3wiki-itemicon-(very-rare|uncommon|common|rare|legendary|story)/) || [])[1];
      const g = i => (i >= 0 && r[i] != null ? r[i] : '');
      const o = { name: decode(a[2]), title: titleOf(a[1]), href: a[1], type, rarity: rar ? rar.replace('-', ' ') : 'common', page,
        enchantment: text(g(ix.ench)), damage: text(g(ix.dmg)), damageType: text(g(ix.dtype)), ac: text(g(ix.ac)), stealth: /yes/i.test(text(g(ix.stealth))),
        weight: kg(text(g(ix.weight))), price: num(text(g(ix.price))), special: ix.special >= 0 ? parseSpecial(g(ix.special)) : { effects: [], passives: [] },
        whereCol: ix.where >= 0 ? text(g(ix.where)) : '' };
      out.push(o);
    }
  });
  return out;
}

// ---------- stran predmeta ----------
function topLis(ul) { // <li> prvega nivoja (z ugnezdenimi seznami)
  const out = []; const re = /<(\/?)(ul|li)\b[^>]*>/g; let m, ulDepth = 0, start = -1;
  while ((m = re.exec(ul))) {
    if (m[2] === 'ul') { ulDepth += m[1] ? -1 : 1; continue; }
    if (!m[1]) { if (ulDepth === 1 && start < 0) start = m.index + m[0].length; } else if (ulDepth === 1 && start >= 0) { out.push(ul.slice(start, m.index)); start = -1; }
  }
  return out;
}
function parseWhere(html) {
  const i = html.indexOf('id="Where_to_find"'); if (i < 0) return [];
  let sec = html.slice(html.indexOf('</h2>', i) + 5); const e = sec.search(/<h2[ >]/); if (e > 0) sec = sec.slice(0, e);
  const where = [];
  {
    for (const li of topLis(sec)) {
      const k = li.search(/<ul[\b>]/); const head = k >= 0 ? li.slice(0, k) : li;
      let t = text(head.replace(/<span class="bg3wiki-coordinates">[\s\S]*?<\/span>/g, '\u0002')), loc = '';
      const parts = t.split('\u0002');
      if (parts.length > 1 && parts[0].length < 70) { loc = parts[0].trim(); t = parts.slice(1).join(' ').replace(/^\s*:\s*/, '').trim(); } else t = t.replace(/\u0002/g, '').trim();
      const kids = k >= 0 ? [...li.slice(k).matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(x => text(x[1])).filter(Boolean) : [];
      const full = [t, ...kids].filter(Boolean).join('\n');
      if (full) where.push({ text: full, location: loc });
    }
  }
  return where;
}
function sectionAfter(html, id) {
  const i = html.indexOf(`id="${id}"`); if (i < 0) return '';
  const s = html.slice(html.indexOf('</h', i)); const e = s.slice(5).search(/<h[23][ >]/);
  return e > 0 ? s.slice(0, e + 5) : s;
}
function dmgOf(dd) { const d = (text(dd).match(/\d+d\d+/) || [''])[0]; return d; }

function parseItemPage(html, rec) {
  if (/does not appear<\/a> in normal gameplay|<table class="ambox[^>]*>[\s\S]{0,1500}?legacy/i.test(html.slice(0, 6000))) return null;
  const c = html.slice(html.indexOf('id="mw-content-text"'));
  const out = {};
  const p = [...c.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(x => text(x[1])).find(t => t.length > 15 && / is /.test(t));
  if (p) out.description = p;
  out.where = parseWhere(c);
  const sp = parseSpecial(sectionAfter(c, 'Special')); out.effects = sp.effects.filter(e => !/^Disadvantage on Stealth checks\.?$/i.test(e)); out.passives = sp.passives;
  const pl = sectionAfter(c, 'Properties');
  const items = [...pl.matchAll(/<(?:dd|li)[^>]*>([\s\S]*?)<\/(?:dd|li)>/g)].map(x => text(x[1].replace(/<details[\s\S]*?<\/details>/g, '')));
  out.props = items;
  if (rec.kind === 'weapon') {
    const dts = [...pl.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map(x => [text(x[1]).toLowerCase(), x[2]]);
    const get = n => (dts.find(d => d[0] === n) || [])[1];
    out.damage = dmgOf(get('one-handed damage') || get('damage') || '');
    out.versatileDamage = dmgOf(get('two-handed damage') || '');
    const ex = get('extra damage'); if (ex) out.extraDamage = `${dmgOf(ex)} ${(ex.match(/bg3wiki-damage-type-(\w+)/) || [])[1] ? cap(ex.match(/bg3wiki-damage-type-(\w+)/)[1]) : ''}`.trim();
    out.handedness = items.includes('Versatile') ? 'versatile' : items.includes('Two-Handed') ? 'two-handed' : items.some(x => /^One-Handed$/i.test(x)) ? 'one-handed' : '';
    const rg = items.find(x => /^Range:/.test(x)); out.range = rg ? String(num(rg.replace(/\(.*/, ''))) : '';
    out.ranged = !!rg;
    out.properties = ['finesse', 'light', 'heavy', 'reach', 'thrown', 'dippable', 'loading'].filter(k => items.some(x => x.toLowerCase() === k));
    const lead = (p || '').toLowerCase(); out.category = /\bmartial\b/.test(lead) ? 'martial' : /\bsimple\b/.test(lead) ? 'simple' : '';
    out.actions = [...new Set([...sectionAfter(c, 'Weapon_actions').matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>/g)].map(x => linkTitle(x[1])).filter(Boolean))];
  } else {
    const pr = items.find(x => /^Required Proficiency:/.test(x)); out.proficiency = pr ? pr.replace(/^Required Proficiency:\s*/, '') : '';
  }
  return out;
}

function build(row, kind) {
  const base = { name: row.name, kind, type: row.type, rarity: RARITY.includes(row.rarity) ? row.rarity : 'common', price: row.price, weight: row.weight, enchantment: /^[+-]?\d/.test(row.enchantment) ? row.enchantment.replace(/^(\d)/, '+$1') : '', where: [] };
  if (kind === 'weapon') {
    const dmg = row.damage.replace(/\s*\+\s*\d+\s*$/, '');
    Object.assign(base, { category: SIMPLE.has(row.type) ? 'simple' : 'martial', handedness: TWO_HANDED.has(row.type) ? 'two-handed' : VERSATILE.has(row.type) ? 'versatile' : 'one-handed', ranged: RANGED.has(row.type), damage: dmg, damageType: row.damageType, versatileDamage: '', extraDamage: '', range: '', properties: [], actions: [] });
  } else {
    const shield = row.type === 'Shields';
    Object.assign(base, { slot: SLOT[row.type] || row.type, proficiency: ARMOUR_ORDER.includes(row.type) ? row.type : '', armourClass: shield ? '' : row.ac, acBonus: shield ? row.ac : '', stealthDisadvantage: row.stealth });
  }
  if (row.special.effects.length) base.effects = row.special.effects;
  if (row.special.passives.length) base.passives = row.special.passives;
  if (row.whereCol) base.where = [{ text: row.whereCol, location: '' }];
  return base;
}
function merge(rec, d) {
  if (d.where && d.where.length) rec.where = d.where;
  if (d.effects && d.effects.length) rec.effects = d.effects;
  if (d.passives && d.passives.length) rec.passives = d.passives;
  if (d.description) rec.description = d.description;
  if (rec.kind === 'weapon') {
    for (const k of ['category', 'handedness', 'range', 'versatileDamage', 'extraDamage']) if (d[k]) rec[k] = d[k];
    rec.ranged = d.ranged; rec.properties = d.properties; if (d.actions.length) rec.actions = d.actions;
    if (d.damage) rec.damage = d.damage;
  } else if (d.proficiency) rec.proficiency = d.proficiency;
}

async function scrape() {
  const revisions = {};
  const rev = (html, key) => { const r = revisionFromHtml(html); if (r) revisions[key] = r.revid; };
  const rows = [];
  for (const t of WEAPON_PAGES) {
    const html = await getText(BASE + t); rev(html, t.replace(/_/g, ' '));
    const type = t.replace(/_/g, ' ');
    for (const r of parseList(html, type, t)) rows.push({ ...r, kind: 'weapon' });
  }
  for (const [t, type] of ARMOUR_PAGES) {
    const html = await getText(BASE + t); rev(html, t.replace(/_/g, ' '));
    for (const r of parseList(html, type, t)) rows.push({ ...r, kind: 'armour' });
  }
  for (const t of EXTRA_REV_PAGES) { rev(await getText(BASE + t), t.replace(/_/g, ' ')); }
  const nW = rows.filter(r => r.kind === 'weapon').length, nA = rows.filter(r => r.kind === 'armour').length;
  if (nW < 250 || nA < 400) throw new Error(`BG3: v seznamih samo ${nW} orožij in ${nA} kosov opreme – struktura tabel se je morda spremenila`);

  // neobtainable (prva stran kategorije; best-effort, popolna izločitev poteka na straneh predmetov)
  let unobt = new Set();
  try { const ch = await getText(BASE + 'Category:Unobtainable'); unobt = new Set([...ch.matchAll(/<li><a href="(\/wiki\/[^"]+)"/g)].map(m => titleOf(m[1]))); } catch { /* neobvezno */ }

  // en predmet = ena stran (isti naslov se lahko ponovi z drugo ikono)
  const seen = new Set(), recs = [];
  for (const r of rows) {
    const key = r.kind + '|' + r.title; if (seen.has(key)) continue; seen.add(key);
    if (unobt.has(r.title)) continue;
    recs.push({ rec: build(r, r.kind), title: r.title, href: r.href });
  }
  // podrobnosti: najprej legendarni, nato zelo redki, redki, zgodbeni
  const prio = { legendary: 0, 'very rare': 1, rare: 2, story: 3 };
  const detail = recs.filter(x => DETAIL_RARITY.has(x.rec.rarity)).sort((a, b) => prio[a.rec.rarity] - prio[b.rec.rarity]).slice(0, MAX_DETAIL);
  const dropped = new Set(); let fetched = 0, failed = 0;
  for (const x of detail) {
    let html;
    try { html = await getText('https://bg3.wiki' + x.href); fetched++; }
    catch (e) { if (e.robots) throw e; failed++; continue; }
    const d = parseItemPage(html, x.rec);
    if (d === null) { dropped.add(x); continue; }
    merge(x.rec, d);
  }
  if (detail.length && failed > detail.length * 0.1) throw new Error(`BG3: ${failed} od ${detail.length} strani predmetov se ni naložilo`);
  const SKIP_NAMES = /^(Camp |Underwear)/;
  const items = recs.filter(x => !dropped.has(x) && !SKIP_NAMES.test(x.rec.type)).map(x => x.rec)
    .filter(r => r.where.length || r.effects || r.passives || r.damage || r.armourClass || r.acBonus);
  const weapons = items.filter(i => i.kind === 'weapon'), armour = items.filter(i => i.kind === 'armour');
  if (weapons.length < 250 || armour.length < 400) throw new Error(`BG3: razčlenjeno samo ${weapons.length} orožij in ${armour.length} opreme`);
  const withWhere = items.filter(i => DETAIL_RARITY.has(i.rarity) && i.where.length).length, nDet = items.filter(i => DETAIL_RARITY.has(i.rarity)).length;
  if (withWhere < nDet * 0.6) throw new Error('BG3: premalo zapisov z lokacijo – odsek "Where to find" se je morda spremenil');
  const sort = (a, b) => a.name.localeCompare(b.name);
  weapons.sort(sort); armour.sort(sort);
  return { source: SOURCE, revisions, files: { 'weapons.json': weapons, 'armour.json': armour } };
}

module.exports = { id: 'baldurs-gate-3', name: "Baldur's Gate 3", steamAppId: 1086940, revisionMode: 'html', wikiBase: BASE, wikiIndex: INDEX, source: SOURCE, scrape };
