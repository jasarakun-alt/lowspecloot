// Monster Hunter Wilds zbiralnik podatkov.
// Vir: Monster Hunter Wiki (Fandom) – licenca CC BY-SA 3.0 (komercialna raba dovoljena z navedbo vira in pod isto licenco).
// Jemljemo samo PODATKE (imena, redkost, cene, habitati, elementi), ne opisov, besedil ali slik.
// Wiki pokriva vso serijo, zato: seznam pošasti je iz kategorije "MHWilds Monsters", materiali iz strani
// "MHWilds: Monster Material List" (samo Wilds), habitati so filtrirani na lokacije igre Wilds,
// šibkosti/elementi iz infoboxa pa le, če oznaka igre (GameLink) velja tudi za Wilds (6. generacija).
'use strict';
const { getJSON, sleep } = require('../../scripts/lib/http');

const API = 'https://monsterhunter.fandom.com/api.php';
const SOURCE = { name: 'Monster Hunter Wiki (Fandom)', url: 'https://monsterhunter.fandom.com', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' };
const WILDS_LOCATIONS = ['Windward Plains', 'Scarlet Forest', 'Oilwell Basin', 'Iceshard Cliffs', 'Ruins of Wyveria', 'Wounded Hollow', 'Rimechain Peak', 'Dragontorch Shrine'];
const ELEMENTS = { Fire: 'Fire', Water: 'Water', Thunder: 'Thunder', Ice: 'Ice', Dragon: 'Dragon' };

async function wikitext(page) {
  const j = await getJSON(`${API}?action=parse&page=${encodeURIComponent(page)}&prop=wikitext|revid&format=json&formatversion=2&redirects=1`);
  if (j.error) throw new Error(`parse ${page}: ${j.error.info}`);
  return { text: j.parse.wikitext, revid: j.parse.revid };
}

const field = (t, name) => {
  const m = t.match(new RegExp('^\\|\\s*' + name + '\\s*=(.*?)(?=\\n\\||\\n\\}\\})', 'ms'));
  return m ? m[1].trim() : '';
};
const clean = s => s.replace(/<[^>]+>/g, ' ').replace(/\{\{[^}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\s+/g, ' ').trim();

// Ali oznaka igre vključuje Wilds (gen 6)? Gen3+ da, Gen2 (brez +) ne, MHXR ne.
function tagCoversWilds(tag) {
  const m = tag.match(/^Gen(\d)(\+?)$/);
  if (!m) return false;
  return m[2] ? +m[1] <= 6 : +m[1] === 6;
}

// Razčleni vrstico infoboxa (Weakest to / Element / Ailments) na [{name, note, tagged}]
function parseAttrs(raw, kind) {
  const out = [];
  let prev = null;
  for (const seg of raw.split(/<br\s*\/?\s*>/i)) {
    const tags = [...seg.matchAll(/\{\{GameLink\|([^}|]+)/g)].map(m => m[1].trim());
    let legacy = (seg.match(/\((MHXR|MHRS|MHW|MH\w*)\)/) || [])[1];
    const gen = seg.match(/\((\d)(?:st|nd|rd|th) Gen( Onward)?\)/);
    if (gen) { tags.push(`Gen${gen[1]}${gen[2] ? '+' : ''}`); }
    const el = seg.match(/\{\{(?:Element|Ailment|Status)\|([^}|]+)/);
    if (!el) { if (tags.length && prev) prev.tags.push(...tags); continue; }
    const name = el[1].trim();
    const note = clean(seg.replace(/\{\{[^}]*\}\}/g, '').replace(/\([^)]*\)/g, '')).trim();
    prev = { name, note, tags: [...tags], legacy: !!legacy };
    out.push(prev);
  }
  return out.filter(a => !a.legacy && (a.tags.length === 0 || a.tags.some(tagCoversWilds)))
    .map(a => ({ name: a.name, ...(a.note && /^on /i.test(a.note) ? { note: a.note } : {}) }))
    .filter(a => kind !== 'weak' || ELEMENTS[a.name] || a.name === 'Poison');
}

function parseMonster(title, text, size) {
  const info = text.slice(0, text.indexOf('\n}}') + 3);
  const habRaw = field(info, 'Habitats');
  const habitats = [...habRaw.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map(m => m[1].trim()).filter(h => WILDS_LOCATIONS.includes(h));
  const weak = parseAttrs(field(info, 'Weakest to').replace(/\}\}'''.*$/s, '}}'), 'weak');
  const element = parseAttrs(field(info, 'Element'), 'el').filter(a => ELEMENTS[a.name]);
  const ailments = parseAttrs(field(info, 'Ailments'), 'ail');
  let type = ((field(info, 'Monster Type').match(/\[\[([^\]|]+)/) || [])[1] || '').trim().replace(/\s*\(.*\)$/, '');
  if (/\?/.test(type)) type = '';
  const sizeNums = [...field(info, 'Monster Size').matchAll(/([\d,]+\.?\d*)\s*(?:<br|$)/g)].map(m => +m[1].replace(/,/g, ''));
  const newInWilds = /Sixth/.test(field(info, 'Generation'));
  return { name: title, size, type, elements: element.map(a => a.name), ailments: ailments.map(a => a.name), weakTo: weak, habitats, newInWilds, crownLarge: sizeNums[0] || null, crownSmall: sizeNums[1] || null };
}


// ---- Drop tabele ("X Carves/MHWilds" ali "X Carves"): ime predmeta + odstotek, po rangu in viru ----
const ATTR_PREFIX = /^(?:\s*(?:rowspan|colspan|width|style|valign|align)="[^"]*"\s*)+\|\s*/;
function parseDrops(t, defRank = '') {
  if (/<tabview>/i.test(t)) return []; // kazalo podstrani – obravnava scrape()
  const cells = []; let rank = defRank, section = '', sub = '';
  const push = c => cells.push({ c, rank, section, sub });
  for (let line of t.split('\n')) {
    const rk = line.match(/(?:MHWilds\s+)?(Low|High)\s+Rank\s*(?:=|$|<)/i) || line.match(/^={2,4}\s*(Low|High) Rank\s*={2,4}/i);
    if (rk && !/^\|/.test(line)) { rank = rk[1][0].toUpperCase() + rk[1].slice(1).toLowerCase() + ' Rank'; section = ''; continue; }
    if (/^!/.test(line)) { const h = line.replace(/^!.*?\|\s*/, '').trim(); section = clean(h); sub = ''; const hr = section.match(/\((Low|High) Rank\)/i); if (hr) { rank = hr[1][0].toUpperCase() + hr[1].slice(1).toLowerCase() + ' Rank'; section = section.replace(/\s*\([^)]*\)/, ''); } continue; }
    if (/background:#afafaf/.test(line)) { sub = clean(line.replace(/^\|[^|]*\|\s*/, '')); continue; }
    if (/^\|[-}+]/.test(line)) { cells.push({ c: null }); continue; }
    if (/^\|/.test(line)) { push(line.replace(/^\|\s*/, '').replace(ATTR_PREFIX, '').trim()); continue; }
    if (line.trim() && !/^[{<=]/.test(line.trim()) && cells.length && cells[cells.length - 1].c !== null) cells[cells.length - 1].c += ' ' + line.trim();
  }
  const nameOf = c => {
    const parts = c.replace(/\[\[File:[^\]]*\]\]/g, '|').split(/<br\s*\/?>|\|/).map(x => clean(x)).filter(Boolean);
    return parts[0] || '';
  };
  const out = [];
  for (let i = 0; i < cells.length - 1; i++) {
    const a = cells[i], b = cells[i + 1];
    if (a.c === null || b.c === null) continue;
    const m = b.c.match(/^(\d+)%\s*(?:\(([^)]*)\))?/);
    if (!m || !a.section || /^Materials$/i.test(a.section)) continue;
    let item = nameOf(a.c); let qty = 1;
    const q = item.match(/^(.*?)\s+x(\d+)$/i); if (q) { item = q[1]; qty = +q[2]; }
    if (!item || /^\d+%/.test(item)) continue;
    const cond = (m[2] || a.sub || '').trim();
    out.push({ item, ...(qty > 1 ? { qty } : {}), chance: +m[1], source: a.section, ...(cond ? { cond } : {}), ...(a.rank ? { rank: a.rank } : {}) });
  }
  return out;
}

function parseMaterialList(t) {
  const out = new Map(); // monster -> {size, items}
  const sections = t.split(/^==(Small|Large) Monsters==\s*$/m);
  for (let i = 1; i < sections.length; i += 2) {
    const size = sections[i].toLowerCase();
    for (const block of sections[i + 1].split(/^===\[\[/m).slice(1)) {
      const name = block.slice(0, block.indexOf(']]')).trim();
      const items = [];
      for (const row of block.split(/\n\|-\s*\n/).slice(1)) {
        const cells = row.split('\n').filter(l => /^\|/.test(l) && !/^\|\}/.test(l)).map(l => l.replace(/^\|\s*/, '').trim());
        if (cells.length < 4) continue;
        const iname = cells[1].split(/<br/i)[0].replace(/\s+/g, ' ').trim();
        const rarity = parseInt(cells[2], 10), value = parseInt(String(cells[3]).replace(/[^\d]/g, ''), 10);
        if (!iname || !rarity) continue;
        const kind = (cells[0].match(/MHWilds-([A-Za-z]+(?:[ _][A-Za-z]+)?)[ _]Icon/) || [])[1] || '';
        items.push({ name: iname, rarity, value: value || null, kind: ({ Ball: 'Gem', Bug: 'Insect part', Sac: 'Sac', 'Monster Part': 'Monster part' })[kind.replace(/_/g, ' ')] || kind.replace(/_/g, ' ') });
      }
      out.set(name, { size, items });
    }
  }
  return out;
}

async function scrape() {
  const revisions = {};
  const cat = await getJSON(`${API}?action=query&list=categorymembers&cmtitle=Category:MHWilds_Monsters&cmlimit=500&cmnamespace=0&format=json`);
  const titles = cat.query.categorymembers.map(m => m.title);
  if (titles.length < 40) throw new Error(`MHWilds Monsters: samo ${titles.length} strani – kategorija se je morda spremenila`);
  const ml = await wikitext('MHWilds: Monster Material List'); revisions['MHWilds: Monster Material List'] = ml.revid;
  const mats = parseMaterialList(ml.text);
  const matTotal = [...mats.values()].reduce((n, m) => n + m.items.length, 0);
  if (mats.size < 30 || matTotal < 200) throw new Error(`Material List: ${mats.size} pošasti / ${matTotal} materialov – stran se je morda spremenila`);

  const monsters = [];
  for (const title of titles) {
    await sleep(500);
    const { text, revid } = await wikitext(title);
    revisions[title] = revid;
    if (!/^\{\{(New )?Monster Infobox/.test(text.trim())) continue;
    const m = parseMonster(title, text, (mats.get(title) || {}).size || null);
    m.materials = (mats.get(title) || { items: [] }).items;
    monsters.push(m);
  }
  for (const k of mats.keys()) if (!monsters.find(m => m.name === k)) throw new Error(`Material List pošast ${k} ni v kategoriji`);
  monsters.sort((a, b) => a.name.localeCompare(b.name));
  if (monsters.length < 40) throw new Error(`samo ${monsters.length} pošasti`);


  // drop-chance strani: "X Carves/MHWilds" ima prednost, sicer "X Carves"
  const names = monsters.map(m => m.name);
  const exists = new Set();
  const cands = names.flatMap(n => [`${n} Carves/MHWilds`, `${n} Carves`]);
  for (let i = 0; i < cands.length; i += 40) {
    const q = await getJSON(`${API}?action=query&format=json&titles=${encodeURIComponent(cands.slice(i, i + 40).join('|'))}`);
    for (const p of Object.values(q.query.pages)) if (!('missing' in p)) exists.add(p.title);
    await sleep(500);
  }
  for (const m of monsters) {
    m.drops = [];
    for (const page of [`${m.name} Carves/MHWilds`, `${m.name} Carves`]) {
      if (!exists.has(page)) continue;
      await sleep(500);
      const { text, revid } = await wikitext(page);
      revisions[page] = revid;
      if (/<tabview>/i.test(text)) {
        for (const sub of [...text.matchAll(/^([^\n|]*MHWilds[^\n|]*)\|/gim)].map(x => x[1].trim())) {
          await sleep(500);
          try {
            const r = await wikitext(sub);
            revisions[sub] = r.revid;
            const rk = /low/i.test(sub) ? 'Low Rank' : /high/i.test(sub) ? 'High Rank' : '';
            m.drops.push(...parseDrops(r.text, rk));
          } catch (e) { /* podstran ne obstaja */ }
        }
      } else m.drops = parseDrops(text);
      if (m.drops.length) break;
    }
  }

  // materiali: združeno po imenu, s seznamom pošasti
  const byName = new Map();
  for (const m of monsters) for (const it of m.materials) {
    const e = byName.get(it.name) || { name: it.name, kind: it.kind, rarity: it.rarity, value: it.value, droppedBy: [] };
    if (!e.droppedBy.includes(m.name)) e.droppedBy.push(m.name);
    byName.set(it.name, e);
  }
  const materials = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { source: SOURCE, revisions, files: { 'monsters.json': monsters, 'materials.json': materials } };
}

module.exports = { id: 'monster-hunter-wilds', name: 'Monster Hunter Wilds', steamAppId: 2246340, wikiApi: API, wikiBase: 'https://monsterhunter.fandom.com/wiki/', source: SOURCE, scrape, WILDS_LOCATIONS };
