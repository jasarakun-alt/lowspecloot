// Palworld zbiralnik podatkov.
// Vir: Palworld Wiki (https://palworld.wiki.gg) – licenca CC BY-SA 4.0 (komercialna raba dovoljena z navedbo vira
// in pod isto licenco). Jemljemo samo PODATKE (številke, imena, kombinacije), ne besedil ali slik.
'use strict';
const { getJSON, sleep } = require('../../scripts/lib/http');

const API = 'https://palworld.wiki.gg/api.php';
const SOURCE = { name: 'Palworld Wiki', url: 'https://palworld.wiki.gg', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };

async function cargo(table, fields, where = '') {
  const out = [];
  for (let offset = 0; ; offset += 500) {
    const q = new URLSearchParams({ action: 'cargoquery', tables: table, fields, limit: '500', offset: String(offset), format: 'json' });
    if (where) q.set('where', where);
    const j = await getJSON(`${API}?${q}`);
    if (j.error) throw new Error(`cargo ${table}: ${j.error.info}`);
    const rows = (j.cargoquery || []).map(r => r.title);
    out.push(...rows);
    if (rows.length < 500) break;
    await sleep(400);
  }
  return out;
}

async function wikitext(page) {
  const j = await getJSON(`${API}?action=parse&page=${encodeURIComponent(page)}&prop=wikitext|revid&format=json&formatversion=2`);
  if (j.error) throw new Error(`parse ${page}: ${j.error.info}`);
  return { text: j.parse.wikitext, revid: j.parse.revid };
}

const section = (t, from, to) => { const i = t.indexOf(from); if (i < 0) return ''; const j = to ? t.indexOf(to, i + from.length) : -1; return t.slice(i, j < 0 ? undefined : j); };
const names = s => [...s.matchAll(/\{\{(?:I|Icon)\|([^}|]+)\}\}/g)].map(m => m[1].trim());
const rows = s => s.split(/\n\|-\s*\n/).slice(1).map(r => r.split('\n').filter(l => /^\|/.test(l) && !/^\|\}/.test(l)).map(l => l.replace(/^\|\s*/, '').trim()));

// Indeks za izenačenje: 5 < 5B < 6
const indexKey = no => { const m = String(no).match(/^(\d+)(B?)/); return m ? +m[1] * 2 + (m[2] ? 1 : 0) : 9999; };

function parseBreedingPage(t) {
  const rankSec = section(t, '===Breeding Rank===', '===Gender Ratios===');
  const ranks = rows(rankSec).map(c => c.length >= 4 && { name: names(c[0])[0], no: c[1], rank: +c[2], eligible: /yes/i.test(c[3]) }).filter(r => r && r.name && r.rank);
  const sameSpecies = names(section(t, '====Same-Species Breeding====', '====Subspecies Breeding===='));
  const special = [];
  for (const sec of [section(t, '====Subspecies Breeding====', '==== Notes ===='), section(t, '==== Miscellaneous ====', '=== Mutation ===')]) {
    for (const c of rows(sec)) {
      const all = names(c.join(' | '));
      if (all.length >= 3) special.push({ child: all[0], parents: [all[1], all[2]] });
    }
  }
  const notes = section(t, '==== Notes ====', '==== Miscellaneous ====');
  // Spolno odvisna kombinacija (Katress + Wixen) – zapišemo obe možnosti.
  const genderNote = /Katress and Wixen/.test(notes) ? [{ parents: ['Katress', 'Wixen'], results: [{ child: 'Wixen Noct', when: 'female Wixen' }, { child: 'Katress Ignis', when: 'female Katress' }] }] : [];
  return { ranks, sameSpecies, special, genderNote };
}

async function scrape() {
  const breeding = await wikitext('Breeding');
  const b = parseBreedingPage(breeding.text);
  if (b.ranks.length < 100) throw new Error(`Breeding: samo ${b.ranks.length} rangov – stran se je morda spremenila`);
  await sleep(400);
  const [pals, elements, work, stats] = [await cargo('Pal', 'palName,paldeckNumber,palSize,partnerSkill,isNocturnal,sellPrice,hungerRate'), await cargo('PalElement', 'palName,element'), await cargo('PalWorkSuitability', 'palName,workType,level'), await cargo('PalStat', 'palName,palVariant,baseHp,baseAttack,baseDefense,baseWorkSpeed,stamina,runSpeed,rideSprintSpeed')];

  const byName = new Map();
  for (const r of b.ranks) byName.set(r.name, { name: r.name, no: r.no, breedingRank: r.rank, eligibleChild: r.eligible, elements: [], work: {} });
  for (const p of pals) {
    const e = byName.get(p.palName); if (!e) continue; // samo pali, ki jih ima tabela rangov
    Object.assign(e, { size: p.palSize || '', partnerSkill: p.partnerSkill || '', nocturnal: p.isNocturnal === '1', sellPrice: +p.sellPrice || null, hunger: +p.hungerRate || null });
  }
  for (const x of elements) byName.get(x.palName)?.elements.push(x.element);
  for (const w of work) { const e = byName.get(w.palName); if (e && w.workType) e.work[w.workType] = +w.level; }
  for (const s of stats) {
    const e = byName.get(s.palName); if (!e || (s.palVariant && !/normal|^$/i.test(s.palVariant))) continue;
    e.stats = { hp: +s.baseHp, attack: +s.baseAttack, defense: +s.baseDefense, workSpeed: +s.baseWorkSpeed, stamina: +s.stamina, runSpeed: +s.runSpeed, rideSprintSpeed: +s.rideSprintSpeed || null };
  }
  const list = [...byName.values()].sort((a, c) => indexKey(a.no) - indexKey(c.no));
  for (const p of list) p.elements = [...new Set(p.elements)];

  return {
    source: SOURCE,
    // revizije virov – po njih tedenski nadzor ve, kaj se je spremenilo
    revisions: { Breeding: breeding.revid },
    files: {
      'pals.json': list,
      'breeding-rules.json': { formula: 'floor((rankA + rankB + 1) / 2), nearest eligible rank, ties -> lowest Paldeck index', sameSpecies: b.sameSpecies, special: b.special, genderDependent: b.genderNote }
    }
  };
}

module.exports = { id: 'palworld', name: 'Palworld', steamAppId: 1623730, wikiApi: API, source: SOURCE, scrape, indexKey };
