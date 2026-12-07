// RimWorld zbiralnik podatkov (živali + orožje).
// Vir: RimWorld Wiki (https://rimworldwiki.com) – licenca CC BY-SA 3.0 (komercialna raba dovoljena z navedbo vira
// in pod isto licenco). Podatke beremo prek Semantic MediaWiki (action=ask). Besedil in slik ne prenašamo.
'use strict';
const { getJSON, sleep } = require('../../scripts/lib/http');

const API = 'https://rimworldwiki.com/api.php';
const BASE = 'https://rimworldwiki.com/wiki/';
const SOURCE = { name: 'RimWorld Wiki', url: 'https://rimworldwiki.com', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' };

async function ask(conditions, props) {
  const out = [];
  for (let offset = 0; ; ) {
    const q = new URLSearchParams({ action: 'ask', query: `${conditions}|${props.map(p => '?' + p).join('|')}|limit=200|offset=${offset}`, format: 'json' });
    const j = await getJSON(`${API}?${q}`);
    if (j.error) throw new Error(`ask: ${j.error.info}`);
    for (const [title, r] of Object.entries(j.query.results || {})) out.push({ title, p: r.printouts });
    if (j['query-continue-offset'] == null) break;
    offset = j['query-continue-offset'];
    await sleep(500);
  }
  return out;
}
const first = v => (v && v.length ? (typeof v[0] === 'object' ? v[0].fulltext : v[0]) : undefined);
const all = v => (v || []).map(x => (typeof x === 'object' ? x.fulltext : x));
const num = v => { const x = first(v); return typeof x === 'number' ? Math.round(x * 10000) / 10000 : undefined; };
const bool = v => { const x = first(v); return x === undefined ? undefined : (x === true || x === 't' || x === 'true'); };
const clean = o => { for (const k of Object.keys(o)) { const v = o[k]; if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) delete o[k]; } return o; };
const titleCase = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

const BIOMES = ['Arid Shrubland', 'Boreal Forest', 'Cold Bog', 'Desert', 'Extreme Desert', 'Glacial Plain', 'Glowforest', 'Grassland', 'Ice Sheet', 'Lava Field', 'Scarlands', 'Sea Ice', 'Temperate Forest', 'Temperate Swamp', 'Tropical Rainforest', 'Tropical Swamp', 'Tundra'];

async function revid(page) {
  const j = await getJSON(`${API}?action=query&prop=revisions&rvprop=ids&titles=${encodeURIComponent(page)}&format=json&formatversion=2`);
  return j.query.pages[0].revisions?.[0]?.revid;
}

async function scrapeAnimals() {
  const props = ['Name', 'Description', 'Wildness', 'Trainable Intelligence', 'Minimum Handling Skill', 'Combat Power', 'Move Speed Base', 'Body Size', 'Health Scale',
    'Market Value Base', 'Diet', 'Real Hunger Rate', 'Is Predator', 'Meat Yield', 'Leather Name', 'Leather Yield', 'Wool Name', 'Wool Amount', 'Shearing Interval Days', 'Milk Name', 'Milk Amount', 'Milking Interval Days',
    'Egg Name', 'Egg Amount', 'Egg Interval Days', 'Carrying Capacity', 'Pack Capacity', 'Riding Speed', 'Min Comfortable Temperature', 'Max Comfortable Temperature', 'Life Expectancy', 'Gestation Period Days',
    'Offspring Per Birth', 'Maturity Age', 'Mob Average DPS', 'Armor - Sharp', 'Armor - Blunt', 'Armor - Heat', 'Toxic Resistance', 'Can Train Attack', 'Can Train Guard', 'Can Train Haul', 'Can Train Rescue', 'Can Train Thrumbo Roar',
    'Turn Manhunter Chance When Attacked', 'Turn Manhunter Chance When Taming', 'Coastal Animal', 'TradeTags', 'Verified For', ...BIOMES.map(b => 'Lives In ' + b.replace(/ /g, ' '))];
  // Icesheet je zapisan brez presledka pri enem od naslovov
  props.push('Lives In Icesheet');
  const rows = await ask('[[Type::Animal]]', props);
  const out = [];
  for (const { title, p } of rows) {
    const name = first(p['Name']) || title;
    const wildness = num(p['Wildness']);
    if (wildness === undefined && num(p['Combat Power']) === undefined) continue; // prazne strani
    if (name === 'Human' || /dryad$/i.test(name)) continue; // niso ukrotljive živali
    const biomes = BIOMES.filter(b => num(p['Lives In ' + b]) !== undefined || (b === 'Ice Sheet' && num(p['Lives In Icesheet']) !== undefined));
    out.push(clean({
      name, page: title,
      description: String(first(p['Description']) || '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim().slice(0, 400),
      wildness, intelligence: first(p['Trainable Intelligence']), minHandling: num(p['Minimum Handling Skill']),
      combatPower: num(p['Combat Power']), moveSpeed: num(p['Move Speed Base']), bodySize: num(p['Body Size']), healthScale: num(p['Health Scale']),
      marketValue: num(p['Market Value Base']), diet: all(p['Diet']).map(titleCase), hunger: num(p['Real Hunger Rate']), predator: bool(p['Is Predator']),
      meat: num(p['Meat Yield']), leather: first(p['Leather Name']) ? { name: first(p['Leather Name']), amount: num(p['Leather Yield']) } : undefined,
      wool: first(p['Wool Name']) ? { name: String(first(p['Wool Name'])).replace(/_/g, ' '), amount: num(p['Wool Amount']), days: num(p['Shearing Interval Days']) } : undefined,
      milk: first(p['Milk Name']) ? { name: String(first(p['Milk Name'])).replace(/_/g, ' '), amount: num(p['Milk Amount']), days: num(p['Milking Interval Days']) } : undefined,
      eggs: first(p['Egg Name']) ? { name: String(first(p['Egg Name'])).replace(/_/g, ' '), amount: num(p['Egg Amount']), days: num(p['Egg Interval Days']) } : undefined,
      carrying: num(p['Carrying Capacity']), packCapacity: num(p['Pack Capacity']), ridingSpeed: num(p['Riding Speed']),
      minTemp: num(p['Min Comfortable Temperature']), maxTemp: num(p['Max Comfortable Temperature']), lifespan: num(p['Life Expectancy']), gestationDays: num(p['Gestation Period Days']), offspring: num(p['Offspring Per Birth']), maturityAge: num(p['Maturity Age']),
      dps: num(p['Mob Average DPS']), armorSharp: num(p['Armor - Sharp']), armorBlunt: num(p['Armor - Blunt']), armorHeat: num(p['Armor - Heat']), toxicResistance: num(p['Toxic Resistance']),
      train: { attack: bool(p['Can Train Attack']), guard: bool(p['Can Train Guard']), haul: bool(p['Can Train Haul']), rescue: bool(p['Can Train Rescue']), roar: bool(p['Can Train Thrumbo Roar']) },
      manhunterWhenAttacked: num(p['Turn Manhunter Chance When Attacked']), manhunterWhenTaming: num(p['Turn Manhunter Chance When Taming']),
      biomes, tradeTags: all(p['TradeTags']), verified: (v => (v && v !== 'None' ? v : undefined))(String(first(p['Verified For']) || '').replace(/^Version\//, ''))
    }));
  }
  const seen = new Set();
  return out.filter(a => !seen.has(a.name) && seen.add(a.name)).sort((a, b) => a.name.localeCompare(b.name));
}

async function scrapeWeapons() {
  const props = ['Name', 'Description', 'Class', 'Mode', 'Tech Level', 'Damage Base', 'Armor Penetration', 'Stopping Power', 'Range', 'Ranged Cooldown Base', 'Burst Count', 'Maximum DPS',
    'Accuracy (Touch) Base', 'Accuracy (Short) Base', 'Accuracy (Medium) Base', 'Accuracy (Long) Base', 'Market Value Base', 'Mass Base', 'Has Quality', 'Required Research', 'Production Facility 1', 'Production Facility 2',
    'Resource 1', 'Resource 1 Amount', 'Resource 2', 'Resource 2 Amount', 'Resource 3', 'Resource 3 Amount', 'Skill 1', 'Skill 1 Level', 'Work To Make', 'Damage Type', 'WeaponTags', 'Verified For',
    ...[1, 2, 3, 4, 5, 6].flatMap(i => [`Attack ${i} Damage`, `Attack ${i} Cooldown`, `Attack ${i} Type`, `Attack ${i} Part`, `Attack ${i} AP`])];
  const rows = await ask('[[Type2::Weapons]]', props);
  const out = [];
  for (const { title, p } of rows) {
    const name = first(p['Name']) || title;
    const mode = first(p['Mode']);
    const melee = mode === 'Melee';
    const attacks = [1, 2, 3, 4, 5, 6].map(i => clean({ damage: num(p[`Attack ${i} Damage`]), cooldown: num(p[`Attack ${i} Cooldown`]), type: first(p[`Attack ${i} Type`]), part: first(p[`Attack ${i} Part`]), ap: num(p[`Attack ${i} AP`]) })).filter(a => a.damage != null);
    const cost = [1, 2, 3].map(i => first(p[`Resource ${i}`]) ? { item: String(first(p[`Resource ${i}`])).replace(/_/g, ' '), amount: num(p[`Resource ${i} Amount`]) } : null).filter(Boolean);
    if (/^Unique |turret|tusk$|horn$/i.test(name) && !/^(Thrumbo|Alpha thrumbo) horn$/.test('x')) continue; // unikatne različice, kupole in telesni deli
    if (!melee && num(p['Damage Base']) === undefined) continue; // brez podatkov o škodi ni uporabno
    if (melee && !attacks.length) continue;
    out.push(clean({
      name, page: title, kind: melee ? 'melee' : 'ranged', mode,
      description: String(first(p['Description']) || '').replace(/<[^>]+>/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim().slice(0, 400),
      techLevel: first(p['Tech Level']), class: String(first(p['Class']) || '').replace(/_/g, ' '),
      damage: num(p['Damage Base']), damageType: first(p['Damage Type']), armorPen: num(p['Armor Penetration']), stoppingPower: num(p['Stopping Power']),
      range: num(p['Range']), cooldown: num(p['Ranged Cooldown Base']), burst: num(p['Burst Count']), dps: num(p['Maximum DPS']),
      accuracy: num(p['Accuracy (Touch) Base']) != null ? { touch: num(p['Accuracy (Touch) Base']), short: num(p['Accuracy (Short) Base']), medium: num(p['Accuracy (Medium) Base']), long: num(p['Accuracy (Long) Base']) } : undefined,
      marketValue: num(p['Market Value Base']), mass: num(p['Mass Base']), quality: bool(p['Has Quality']),
      research: first(p['Required Research']), facilities: [first(p['Production Facility 1']), first(p['Production Facility 2'])].filter(Boolean).map(s => String(s).replace(/_/g, ' ')),
      cost, craftingSkill: num(p['Skill 1 Level']), workToMake: num(p['Work To Make']),
      attacks: melee ? attacks : undefined, tags: all(p['WeaponTags']), verified: (v => (v && v !== 'None' ? v : undefined))(String(first(p['Verified For']) || '').replace(/^Version\//, ''))
    }));
  }
  const seen = new Set();
  return out.filter(a => !seen.has(a.name) && seen.add(a.name)).sort((a, b) => a.name.localeCompare(b.name));
}

async function scrape() {
  const animals = await scrapeAnimals();
  if (animals.length < 60) throw new Error(`RimWorld: samo ${animals.length} živali – wiki se je morda spremenil`);
  await sleep(500);
  const weapons = await scrapeWeapons();
  if (weapons.length < 45) throw new Error(`RimWorld: samo ${weapons.length} orožij – wiki se je morda spremenil`);
  const revisions = {};
  for (const page of ['Animals', 'Taming', 'Training', 'Weapons', 'Genes', 'Xenotypes', 'Research']) { revisions[page] = await revid(page); await sleep(500); }
  return { source: SOURCE, revisions, files: { 'animals.json': animals, 'weapons.json': weapons } };
}

module.exports = { id: 'rimworld', name: 'RimWorld', steamAppId: 294100, wikiApi: API, wikiBase: BASE, source: SOURCE, scrape };
