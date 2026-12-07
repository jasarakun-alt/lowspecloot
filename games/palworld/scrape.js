// Palworld zbiralnik podatkov.
// Vir: Palworld Wiki (https://palworld.wiki.gg) – licenca CC BY-SA 4.0 (komercialna raba dovoljena z navedbo vira
// in pod isto licenco). Jemljemo samo PODATKE (številke, imena, kombinacije), ne besedil ali slik.
'use strict';
const { getText, revisionFromHtml } = require('../../scripts/lib/http');

const HOST = 'https://palworld.wiki.gg';
const WIKI = HOST + '/wiki/';
const SOURCE = { name: 'Palworld Wiki', url: 'https://palworld.wiki.gg', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };

// Samo dovoljeni članki /wiki/<Naslov> (robots.txt prepoveduje api.php, index.php, ?action=, Special:).
const decode = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = s => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const palLinks = s => [...s.matchAll(/<a href="\/wiki\/[^"]+" title="([^"]+)">(?!<img)/g)].map(m => decode(m[1]));
const tables = html => [...html.matchAll(/<table[^>]*class="[^"]*wikitable[^"]*"[^>]*>(.*?)<\/table>/gs)].map(m => m[1]);
const tableRows = t => [...t.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map(r => [...r[1].matchAll(/<(t[dh])[^>]*>(.*?)<\/\1>/gs)].map(c => ({ tag: c[1], html: c[2] })));
const between = (h, from, to) => { const i = h.indexOf(from); if (i < 0) return ''; const j = to ? h.indexOf(to, i + from.length) : -1; return h.slice(i, j < 0 ? undefined : j); };

// Infobox (druid): vrstice z oznako; vzamemo prvi neprazen zavihek.
function infobox(html) {
  const out = {};
  for (const m of html.matchAll(/<div class="druid-row druid-row-([^" ]+)[^"]*"[^>]*>(.*?)(?=<div class="druid-row |<div class="druid-section-container|$)/gs)) {
    const cell = m[2].match(/druid-toggleable-data-nonempty[^"]*"[^>]*data-druid-tab-key="\w+">(.*?)<\/div>(?=<div class="druid-toggleable-data|<\/div><\/div>)/s);
    if (cell && !(m[1] in out)) out[m[1]] = cell[1];
  }
  return out;
}
const num = h => { const m = text(h || '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : null; };
const pageUrl = name => WIKI + encodeURIComponent(name.replace(/ /g, '_')).replace(/%2F/g, '/');

// Indeks za izenačenje: 5 < 5B < 6
const indexKey = no => { const m = String(no).match(/^(\d+)(B?)/); return m ? +m[1] * 2 + (m[2] ? 1 : 0) : 9999; };

function parseBreedingPage(html) {
  const T = tables(html);
  const ranks = [];
  for (const r of tableRows(T.find(t => /<caption>\s*Breeding Rank/.test(t)) || '')) {
    if (r.length < 4 || r[0].tag !== 'td') continue;
    const name = palLinks(r[0].html)[0], rank = +text(r[2].html);
    if (name && rank) ranks.push({ name, no: text(r[1].html), rank, eligible: /yes/i.test(text(r[3].html)) });
  }
  const find = (head, minCols) => T.find(t => { const h = tableRows(t)[0] || []; return h.map(c => text(c.html)).join('|') === head; });
  const sameT = find('No.|Pal'), subT = find('No.|Pal|Parent Combination'), miscT = find('Pal|Parent Combination');
  const sameSpecies = tableRows(sameT || '').slice(1).map(r => palLinks(r[1].html)[0]).filter(Boolean);
  const special = [];
  for (const t of [subT, miscT]) for (const r of tableRows(t || '').slice(1)) {
    const all = palLinks(r.map(c => c.html).join(' '));
    if (all.length >= 3) special.push({ child: all[0], parents: [all[1], all[2]] });
  }
  const notes = text(between(html, 'id="Notes"', 'id="Miscellaneous"'));
  const genderNote = /Katress and Wixen/.test(notes) ? [{ parents: ['Katress', 'Wixen'], results: [{ child: 'Wixen Noct', when: 'female Wixen' }, { child: 'Katress Ignis', when: 'female Katress' }] }] : [];
  return { ranks, sameSpecies, special, genderNote };
}

// Paldeck: elementi, HP/napad/obramba in delovne sposobnosti (stolpci po imenih v glavi).
function parsePaldeck(html) {
  const t = tables(html).find(x => /Internal Name/.test(x));
  if (!t) throw new Error('Paldeck: tabela ni najdena');
  const rows = tableRows(t), head = rows[0].map(c => { const l = c.html.match(/<a href="\/wiki\/([^"]+)"/); return l ? decode(l[1]).replace(/_/g, ' ') : text(c.html); });
  const jobs = head.slice(head.indexOf('Internal Name') + 1);
  const out = new Map();
  for (const r of rows.slice(1)) {
    if (r.length < head.length) continue;
    const name = palLinks(r[0].html)[0]; if (!name) continue;
    const work = {};
    jobs.forEach((j, i) => { const v = num(r[head.indexOf('Internal Name') + 1 + i].html); if (v) work[j] = v; });
    out.set(name, { elements: palLinks(r[2].html).filter(e => /^[A-Z][a-z]+$/.test(e)), hp: num(r[3].html), attack: num(r[4].html), defense: num(r[5].html), work });
  }
  return out;
}

async function scrape() {
  const revisions = {};
  const bHtml = await getText(WIKI + 'Breeding'); revisions.Breeding = revisionFromHtml(bHtml)?.revid;
  const b = parseBreedingPage(bHtml);
  if (b.ranks.length < 100) throw new Error(`Breeding: samo ${b.ranks.length} rangov – stran se je morda spremenila`);
  if (b.sameSpecies.length < 3 || b.special.length < 10) throw new Error(`Breeding: sameSpecies=${b.sameSpecies.length}, special=${b.special.length} – stran se je morda spremenila`);
  const dHtml = await getText(WIKI + 'Paldeck'); revisions.Paldeck = revisionFromHtml(dHtml)?.revid;
  const deck = parsePaldeck(dHtml);
  if (deck.size < 100) throw new Error(`Paldeck: samo ${deck.size} palov – stran se je morda spremenila`);

  const list = [];
  for (const r of b.ranks) {
    const d = deck.get(r.name) || { elements: [], work: {} };
    const e = { name: r.name, no: r.no, breedingRank: r.rank, eligibleChild: r.eligible, elements: [...new Set(d.elements)], work: d.work };
    const html = await getText(pageUrl(r.name)); // članek posameznega pala: infobox s statistiko
    const ib = infobox(html);
    if (!('Stamina' in ib) && !('SellPrice' in ib)) throw new Error(`Pal ${r.name}: infobox ni najden`);
    Object.assign(e, { size: ib.PalSize ? text(ib.PalSize) : '', partnerSkill: ib.PartnerSkillName ? text(ib.PartnerSkillName) : '', nocturnal: /true/i.test(text(ib.Nocturnal || '')), sellPrice: num(ib.SellPrice) || null, hunger: ib.Hunger ? (ib.Hunger.match(/Food_On/g) || []).length || null : null });
    e.stats = { hp: num(ib.HP) ?? d.hp, attack: num(ib.Attack) ?? d.attack, defense: num(ib.Defense) ?? d.defense, workSpeed: 100, stamina: num(ib.Stamina), runSpeed: num(ib.RunSpeed), rideSprintSpeed: num(ib.RidingSprintSpeed) };
    if (!d.elements.length && ib.Element) e.elements = [...new Set(palLinks(ib.Element))];
    revisions['pal:' + r.name] = revisionFromHtml(html)?.revid;
    list.push(e);
  }
  list.sort((a, c) => indexKey(a.no) - indexKey(c.no));

  return {
    source: SOURCE,
    // revizije virov – po njih tedenski nadzor ve, kaj se je spremenilo
    revisions,
    files: {
      'pals.json': list,
      'breeding-rules.json': { formula: 'floor((rankA + rankB + 1) / 2), nearest eligible rank, ties -> lowest Paldeck index', sameSpecies: b.sameSpecies, special: b.special, genderDependent: b.genderNote }
    }
  };
}

module.exports = { id: 'palworld', name: 'Palworld', steamAppId: 1623730, revisionMode: 'html', wikiBase: WIKI, wikiIndex: HOST + '/index.php', source: SOURCE, scrape, indexKey };
