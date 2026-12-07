// Fields of Mistria zbiralnik podatkov.
// Vir: Fields of Mistria Wiki (https://fieldsofmistria.wiki.gg) – CC BY-SA 4.0. Jemljemo samo podatke.
// Bere SAMO navadne članke (/wiki/<Naslov>) – robots.txt prepoveduje api.php, index.php, ?action= in Special:.
'use strict';
const { getText, revisionFromHtml } = require('../../scripts/lib/http');

const HOST = 'https://fieldsofmistria.wiki.gg';
const WIKI = HOST + '/wiki/';
const SOURCE = { name: 'Fields of Mistria Wiki', url: HOST, license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };

// ---------- HTML pomočniki ----------
const decode = s => String(s)
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const strip = s => decode(String(s || '')
  .replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>/gi, ', ')
  .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/(,\s*)+$/g, '').replace(/^\s*,\s*/, '').trim();
const linkTitle = s => { const m = String(s || '').match(/<a [^>]*title="([^"]+)"/); return m ? decode(m[1]) : ''; };
const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];
const seasons = s => { const t = strip(s); if (/\ball\b/i.test(t) && !SEASONS.some(x => t.includes(x))) return SEASONS.slice(); return SEASONS.filter(x => t.includes(x)); };
const num = s => { const n = parseFloat(String(s).replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
const price = s => { const m = String(s || '').match(/(\d[\d,]*)t\b/); return m ? +m[1].replace(/,/g, '') : null; };

// Razreže stran na razdelke po naslovih h2/h3; vrne [{h, html}] (html = vsebina do naslednjega naslova)
function sections(html) {
  const re = /<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/g; const hs = []; let m;
  while ((m = re.exec(html))) hs.push({ h: strip(m[2]), start: m.index, end: re.lastIndex });
  return hs.map((x, i) => ({ h: x.h, html: html.slice(x.end, i + 1 < hs.length ? hs[i + 1].start : html.length) }));
}
// Vse <table ... wikitable ...> v kosu HTML -> {head:[besedilo], rows:[[celica html]]}
function tables(html) {
  const out = [];
  for (const t of html.match(/<table\b[^>]*class="[^"]*wikitable[^"]*"[\s\S]*?<\/table>/g) || []) {
    const trs = t.match(/<tr\b[\s\S]*?<\/tr>/g) || [];
    const rows = trs.map(r => (r.match(/<t[hd]\b[\s\S]*?<\/t[hd]>/g) || []).map(c => ({ th: /^<th/i.test(c), html: c.replace(/^<t[hd][^>]*>/i, '').replace(/<\/t[hd]>$/i, '') })));
    const hi = rows.findIndex(r => r.length && r.every(c => c.th));
    if (hi < 0) continue;
    out.push({ head: rows[hi].map(c => strip(c.html)), rows: rows.slice(hi + 1).filter(r => r.length && !r.every(c => c.th)).map(r => r.map(c => c.html)) });
  }
  return out;
}
const col = (head, re) => head.findIndex(h => re.test(h));

async function page(title, revisions, track = true) {
  const html = await getText(WIKI + title.replace(/ /g, '_').split('/').map(encodeURIComponent).join('/'));
  const r = revisionFromHtml(html);
  if (r && track) revisions[title] = r.revid;
  return html;
}

// ---------- villagers ----------
const GIFT_SECTIONS = { loved: 'loves', liked: 'likes', disliked: 'dislikes', hated: 'hates' };
function giftNames(gifts) {
  const out = { loves: [], likes: [], dislikes: [], hates: [] };
  const re = /<h2\b[^>]*>([\s\S]*?)<\/h2>/g; const hs = []; let m;
  while ((m = re.exec(gifts))) hs.push({ id: strip(m[1]).toLowerCase().replace(/[^a-z ]/g, '').replace(/\s*gifts\s*$/, '').trim(), start: m.index, end: re.lastIndex }); // na wikiju so v id-jih tipkarske napake ("Loved_Gifts:"), zato beremo besedilo naslova
  hs.forEach((h, i) => {
    const key = GIFT_SECTIONS[h.id]; if (!key) return;
    const seg = gifts.slice(h.end, i + 1 < hs.length ? hs[i + 1].start : gifts.length);
    const names = new Set();
    for (const t of tables(seg)) {
      const ni = col(t.head, /^Name$/i); if (ni < 0) continue; // tabele opisa ("Any item not...") nimajo stolpca Name
      for (const r of t.rows) { const n = linkTitle(r[ni]) || strip(r[ni]); if (n) names.add(n); }
    }
    out[key] = [...names].sort();
  });
  return out;
}
function infobox(html) {
  const get = k => { const m = html.match(new RegExp(`druid-data-${k}\\b[^>]*>([\\s\\S]*?)</div></div>`)); return m ? strip(m[1]) : ''; };
  return { birthday: get('birthDate'), occupation: get('occupation'), species: get('species') };
}

async function scrapeVillagers(revisions) {
  const list = await page('Villagers', revisions);
  const names = [], romance = new Set();
  for (const s of sections(list)) {
    const r = /Romanceable Characters/.test(s.h) && !/Non-/.test(s.h);
    if (!/Characters|Vendors/.test(s.h)) continue;
    for (const m of s.html.matchAll(/<div class="chara-box">[\s\S]*?<\/div>\s*<p>[\s\S]*?<\/p>/g)) {
      const t = [...m[0].matchAll(/<a href="\/wiki\/([^"#]+)" title="([^"]+)">([^<]+)<\/a>/g)].pop();
      if (t && !names.includes(decode(t[2]))) { names.push(decode(t[2])); if (r) romance.add(decode(t[2])); }
    }
  }
  if (names.length < 20) throw new Error(`villagers: samo ${names.length} imen na strani Villagers`);
  const villagers = [];
  for (const name of names) {
    let g;
    try { g = await page(name + '/Gifts', revisions, false); } catch (e) { if (e.robots) throw e; continue; } // stran brez daril (npr. posebni liki)
    const gifts = giftNames(g);
    if (!gifts.loves.length) continue;
    const info = infobox(await page(name, revisions, false));
    if (/spoiler/i.test(info.birthday)) info.birthday = '';
    villagers.push({
      name, birthday: info.birthday, occupation: info.occupation, species: info.species, romanceable: romance.has(name),
      loves: gifts.loves, likes: gifts.likes, neutral: [], dislikes: gifts.dislikes, hates: gifts.hates, banned: []
    });
  }
  villagers.sort((a, b) => a.name.localeCompare(b.name));
  if (villagers.length < 20) throw new Error(`villagers: samo ${villagers.length} zapisov – wiki se je morda spremenil`);
  return villagers;
}

// ---------- crops ----------
async function scrapeCrops(revisions) {
  const html = await page('Crops', revisions);
  const list = []; const seen = new Set();
  for (const s of sections(html)) {
    if (!/Spring|Summer|Fall|Winter|All Season/i.test(s.h)) continue;
    const sea = /All Season/i.test(s.h) ? SEASONS.slice() : seasons(s.h);
    for (const t of tables(s.html)) {
      const iN = col(t.head, /^Name$/i), iS = col(t.head, /^Seeds?$/i), iSrc = col(t.head, /^Source$/i), iD = col(t.head, /^Description/i), iG = col(t.head, /^Growth/i), iP = col(t.head, /^Sell/i);
      if (iN < 0 || iG < 0) continue;
      for (const r of t.rows) {
        const name = linkTitle(r[iN]) || strip(r[iN]); if (!name || seen.has(name)) continue;
        const days = (strip(r[iG]).match(/(\d+)\s*Days?/gi) || []).map(x => parseInt(x));
        if (!days.length) continue;
        // trgovine: vrstice "<Kje> for 70t" (brez Watering/Foraging/Seed Maker...)
        const shops = [];
        for (const line of String(r[iSrc] || '').split(/<br\s*\/?>|<\/p>\s*<p>/i)) {
          const txt = strip(line); const m = txt.match(/^(.*?)\s+for\s+(\d[\d,]*)t\b/);
          if (m && !/^Watering|^Foraging/i.test(m[1])) shops.push({ where: m[1].replace(/\(.*?\)/g, '').trim(), price: +m[2].replace(/,/g, '') });
        }
        shops.sort((a, b) => a.price - b.price);
        seen.add(name);
        list.push({
          name, seasons: sea, growthDays: days[0], regrowDays: days[1] || null, sellPrice: price(strip(r[iP])),
          seed: linkTitle(r[iS]), seedPrice: shops.length ? shops[0].price : null, seedShop: shops.length ? shops[0].where : '',
          museumSet: '', tags: [], description: strip(r[iD])
        });
      }
    }
  }
  // sadna drevesa (jablana, češnja ...) so na strani Fruit Trees; cena sadeža tam ni, zato sellPrice = null
  const trees = await page('Fruit Trees', revisions);
  for (const t of tables(trees)) {
    const iN = col(t.head, /^Sapling Name/i), iS = col(t.head, /^Season/i); if (iN < 0 || iS < 0) continue;
    let sea = [];
    for (const r of t.rows) {
      const n = r.length, full = n === t.head.length; // vrstice z rowspan sezone imajo eno celico manj
      if (full) sea = seasons(r[iS]);
      const seed = linkTitle(r[full ? iN : iN]) || strip(r[iN]); const name = seed.replace(/ Sapling$/, '');
      if (!name || seen.has(name)) continue;
      const days = parseInt(strip(r[n - 2])); if (!days) continue;
      const shops = [];
      for (const line of String(r[n - 3]).split(/<br\s*\/?>/i)) { const m = strip(line).match(/^(.*?)\s+for\s+(\d[\d,]*)t\b/); if (m) shops.push({ where: m[1].replace(/\(.*?\)/g, '').trim(), price: +m[2].replace(/,/g, '') }); }
      shops.sort((a, b) => a.price - b.price); seen.add(name);
      list.push({ name, seasons: sea, growthDays: days, regrowDays: null, sellPrice: null, seed, seedPrice: shops.length ? shops[0].price : null, seedShop: shops.length ? shops[0].where : '', museumSet: '', tags: [], description: strip(r[n - 4]) });
    }
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  if (list.length < 30) throw new Error(`crops: samo ${list.length} zapisov`);
  return list;
}

// ---------- fish ----------
async function scrapeFish(revisions) {
  const html = await page('Fish', revisions);
  const by = new Map();
  for (const s of sections(html)) {
    const diveSection = /Diveable/i.test(s.h);
    if (!/Fish|Diveable/i.test(s.h) || /Shadow Size|School/i.test(s.h)) continue;
    for (const t of tables(s.html)) {
      const iN = col(t.head, /^Name$/i), iD = col(t.head, /^Description/i), iP = col(t.head, /^Price/i), iL = col(t.head, /^Location/i), iSz = col(t.head, /^Size/i), iSe = col(t.head, /^Season/i), iW = col(t.head, /^Weather/i), iR = col(t.head, /^Rarity/i);
      if (iN < 0 || iSe < 0 || iR < 0) continue;
      for (const r of t.rows) {
        const name = linkTitle(r[iN]) || strip(r[iN]); if (!name) continue;
        let f = by.get(name);
        if (!f) {
          let w = strip(r[iW] || '').replace(/\s+/g, ' ');
          w = w === 'Any' ? 'Any weather' : [...new Set(w.split(/,\s*|\s(?=[A-Z])/).filter(Boolean))].join(', ');
          f = { name, rarity: strip(r[iR]), size: iSz >= 0 ? strip(r[iSz]) : '', weather: w, location: iL >= 0 ? strip(r[iL]).replace(/^\d+\s+/, '').replace(/^The Fish Trap$/, 'Fish Trap').replace(/^Any Fishing Location$/, 'Any') : '', seasons: seasons(r[iSe]), sellPrice: price(strip(r[iP])), fishing: false, diving: false, description: strip(r[iD]) };
          by.set(name, f);
        }
        if (diveSection) f.diving = true; else if (!/Trap/i.test(s.h) && f.location !== 'Any') f.fishing = true;
      }
    }
  }
  const list = [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
  if (list.length < 60) throw new Error(`fish: samo ${list.length} zapisov`);
  return list;
}

async function scrape() {
  const revisions = {};
  const villagers = await scrapeVillagers(revisions);
  const crops = await scrapeCrops(revisions);
  const fish = await scrapeFish(revisions);
  return { source: SOURCE, revisions, files: { 'villagers.json': villagers, 'crops.json': crops, 'fish.json': fish } };
}

module.exports = {
  id: 'fields-of-mistria', name: 'Fields of Mistria', steamAppId: 2142790, revisionMode: 'html',
  wikiBase: WIKI + '', wikiIndex: HOST + '/index.php', source: SOURCE, scrape
};
