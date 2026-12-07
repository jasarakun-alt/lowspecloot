// Strani za Monster Hunter Wilds iz data/monster-hunter-wilds/*.json
// (vir: Monster Hunter Wiki na Fandomu, CC BY-SA 3.0).
'use strict';
const GAME = 'Monster Hunter Wilds';
const EL_COLORS = { Fire: '#ff7a59', Water: '#4fc3f7', Thunder: '#ffd54f', Ice: '#a5e8ff', Dragon: '#b39dff' };
const EL_ICON = { Fire: '🔥', Water: '💧', Thunder: '⚡', Ice: '❄️', Dragon: '🐉' };
const ELEMENTS = ['Fire', 'Water', 'Thunder', 'Ice', 'Dragon'];

module.exports = function ({ site, game, data, T, write, esc, slugify }) {
  const monsters = data.monsters || [], materials = data.materials || [];
  if (monsters.length < 20) return { hubTools: [], urls: [] };
  const src = data.source || {};
  const G = '/monster-hunter-wilds';
  const urls = [];
  const mUrl = n => `${G}/monsters/${slugify(n)}/`;
  const matSlugs = new Map(); const taken = new Set();
  for (const m of materials) { let s = slugify(m.name), i = 2; while (taken.has(s)) s = slugify(m.name) + '-' + i++; taken.add(s); matSlugs.set(m.name, s); }
  const matUrl = n => `${G}/materials/${matSlugs.get(n)}/`;
  const mLink = n => monsters.find(m => m.name === n) && hasContent(monsters.find(m => m.name === n)) ? `<a href="${mUrl(n)}">${esc(n)}</a>` : esc(n);
  const hasContent = m => m.weakTo.length || m.habitats.length || m.materials.length || (m.drops || []).length;
  const attribution = `<p class="note">Data adapted from the <a href="${esc(src.url || 'https://monsterhunter.fandom.com')}" rel="noopener">Monster Hunter Wiki</a> (Fandom), licensed under <a href="${esc(src.licenseUrl || 'https://creativecommons.org/licenses/by-sa/3.0/')}" rel="noopener">${esc(src.license || 'CC BY-SA 3.0')}</a>; our adapted data is shared under the same license. Weaknesses come from the wiki's monster infobox (elements only, not hit-zone numbers). Monster Hunter and Monster Hunter Wilds are trademarks of Capcom; this site is not affiliated with Capcom. Last data check: ${esc((src.fetched || '').slice(0, 10))}.</p>`;
  const badge = e => `<span class="el" style="background:${EL_COLORS[e] || '#c9cdea'}">${EL_ICON[e] || ''} ${esc(e)}</span>`;
  const weakBadges = m => m.weakTo.map(w => badge(w.name) + (w.note ? `<small>${esc(w.note)}</small> ` : '')).join('') || '<span class="note">not listed</span>';
  const money = v => v ? `${v.toLocaleString('en-US')}z` : '–';
  const list = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const srcName = x => /carve/i.test(x) ? 'Carve' : /quest/i.test(x) ? 'Quest reward' : /investig/i.test(x) ? 'Investigation reward' : 'Target reward';
  const SRC_ORDER = ['Carve', 'Quest reward', 'Target reward', 'Investigation reward'];
  const dropRows = (ds, withMon) => ds.slice().sort((a, b) => (a.rank || '').localeCompare(b.rank || '') || SRC_ORDER.indexOf(srcName(a.source)) - SRC_ORDER.indexOf(srcName(b.source)) || b.chance - a.chance)
    .map(d => `<tr class="combo"><td>${withMon ? mLink(d.monster) : (matSlugs.has(d.item) ? `<a href="${matUrl(d.item)}">${esc(d.item)}</a>` : esc(d.item))}${d.qty > 1 ? ` ×${d.qty}` : ''}</td><td>${esc(d.rank || '–')}</td><td>${srcName(d.source)}</td><td><small>${esc(d.cond && !/^Quest Rewards?$/i.test(d.cond) ? d.cond : '–')}</small></td><td><strong>${d.chance}%</strong></td></tr>`).join('');
  const pageMon = monsters.filter(hasContent);
  const wk = m => m.weakTo.map(w => w.name + (w.note ? ' ' + w.note : ''));

  // ---------- stran za vsako pošast ----------
  for (const m of pageMon) {
    const strong = m.weakTo.filter(w => !w.note).map(w => w.name);
    const weakText = m.weakTo.length ? list(wk(m)) : '';
    const sameType = pageMon.filter(x => x.type === m.type && x.name !== m.name && x.weakTo.length).slice(0, 8);
    const habs = m.habitats.length ? `<h2 id="habitats">Where to find ${esc(m.name)}</h2><p>${esc(m.name)} appears in: ${m.habitats.map(h => `<a href="${G}/locations/#${slugify(h)}">${esc(h)}</a>`).join(', ')}.</p>` : '';
    const mats = m.materials.length ? `<h2 id="materials">${esc(m.name)} materials & drops</h2>
<p>Everything ${esc(m.name)} can give you, with rarity and sell price. Higher rarity parts are mostly High Rank carves and rewards.</p>
<div class="table-wrap"><table><thead><tr><th>Material</th><th>Type</th><th>Rarity</th><th>Price</th><th>Also from</th></tr></thead><tbody>${m.materials.map(it => { const other = (materials.find(x => x.name === it.name) || { droppedBy: [] }).droppedBy.filter(n => n !== m.name); return `<tr class="combo"><td><a href="${matUrl(it.name)}">${esc(it.name)}</a></td><td>${esc(it.kind || '–')}</td><td>${it.rarity}</td><td>${money(it.value)}</td><td><small>${other.length ? other.slice(0, 4).map(mLink).join(', ') : '–'}</small></td></tr>`; }).join('')}</tbody></table></div>` : '';
    const drops = (m.drops || []).length ? `<h2 id="drops">${esc(m.name)} drop rates</h2>
<p>Chance per item, split by rank and by where the reward comes from (carving, quest rewards, investigation rewards). Part breaks and wounds give extra quest rewards, so break the tail and head when you farm.</p>
<div class="table-wrap"><table><thead><tr><th>Item</th><th>Rank</th><th>Source</th><th>Condition</th><th>Chance</th></tr></thead><tbody>${dropRows(m.drops, false)}</tbody></table></div>` : '';
    const stats = [['Type', m.type], ['Size', m.size], ['Largest crown size', m.crownLarge], ['Smallest crown size', m.crownSmall]].filter(x => x[1]);
    const html = `
<h1>${esc(m.name)} weakness, materials & habitat in ${GAME}</h1>
<p class="lead">${esc(m.name)} is ${m.type ? `a ${esc(m.type.toLowerCase())}` : 'a monster'}${m.newInWilds ? ' introduced in Monster Hunter Wilds' : ' in Monster Hunter Wilds'}.${weakText ? ` Elemental weakness: <strong>${esc(weakText)}</strong>.` : ''}${m.habitats.length ? ` Found in ${esc(list(m.habitats))}.` : ''}</p>
${m.weakTo.length ? `<h2 id="weakness">${esc(m.name)} weakness</h2><p>${weakBadges(m)}</p><p>${esc(m.name)} takes the most damage from ${esc(weakText)}. Use weapons or ammo of ${strong.length ? 'that element' : 'the matching element'} for extra damage, and remember hit zones matter more than raw element: aim for the soft parts first.</p>` : ''}
${m.elements.length || m.ailments.length ? `<h2 id="attacks">Elements & ailments</h2><p>${m.elements.length ? `Element: ${m.elements.map(badge).join('')}` : 'No elemental attacks listed.'}</p>${m.ailments.length ? `<p>Ailments it can inflict: ${m.ailments.map(a => `<span class="pill">${esc(a)}</span>`).join(' ')}</p>` : ''}` : ''}
${habs}
${stats.length ? `<div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${k}</span></div>`).join('')}</div>` : ''}
${drops}
${mats}
${sameType.length ? `<h2 id="related">Other ${esc(m.type.toLowerCase())} monsters</h2><p>${sameType.map(x => `<a href="${mUrl(x.name)}">${esc(x.name)}</a> (${esc(list(wk(x)))})`).join(' · ')}</p>` : ''}
<p><a class="btn ghost" href="${G}/weaknesses/">Full monster weakness chart</a> <a class="btn ghost" href="${G}/monsters/">All monsters</a></p>
${attribution}`;
    const faq = [];
    if (m.weakTo.length) faq.push({ '@type': 'Question', name: `What is ${m.name} weak to in Monster Hunter Wilds?`, acceptedAnswer: { '@type': 'Answer', text: `${m.name} is weak to ${weakText}.` } });
    if (m.habitats.length) faq.push({ '@type': 'Question', name: `Where do you find ${m.name} in Monster Hunter Wilds?`, acceptedAnswer: { '@type': 'Answer', text: `${m.name} can be found in ${list(m.habitats)}.` } });
    const title = m.weakTo.length ? `${m.name} weakness – ${GAME}: elements, drops & location` : `${m.name} – ${GAME}: drops & location`;
    const desc = `${m.name} in ${GAME}: ${weakText ? `weak to ${weakText}. ` : ''}${m.habitats.length ? `Found in ${list(m.habitats)}. ` : ''}${m.materials.length ? `${m.materials.length} materials with rarity and price.` : 'Elements, ailments and habitat.'}`.slice(0, 200);
    write(`monster-hunter-wilds/monsters/${slugify(m.name)}/index.html`, T.wrap(site, { title, description: desc, url: mUrl(m.name), jsonld: faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq } : undefined }, html, { crumbs: [{ label: GAME, url: G + '/' }, { label: 'Monsters', url: G + '/monsters/' }] }));
    urls.push(mUrl(m.name));
  }

  // ---------- seznam pošasti ----------
  const mlist = `<h1>${GAME} monster list (${pageMon.length} monsters)</h1>
<p class="lead">Every monster with its elemental weaknesses, habitats and material count. Click one for drops and details, or open the <a href="${G}/weaknesses/">weakness chart</a>.</p>
<input class="searchbox" id="q" placeholder="Search a monster, type, element or area…" autocomplete="off">
<div class="tool-bar" id="ef"><button class="chip on" data-e="">All</button>${ELEMENTS.map(e => `<button class="chip" data-e="${e}">Weak to ${EL_ICON[e]} ${e}</button>`).join('')}</div>
<div class="table-wrap"><table id="pt"><thead><tr><th>Monster</th><th>Type</th><th>Weak to</th><th>Found in</th><th>Materials</th></tr></thead><tbody>
${pageMon.map(m => `<tr class="pal-row" data-s="${esc((m.name + ' ' + m.type + ' ' + m.habitats.join(' ') + ' ' + m.weakTo.map(w => w.name).join(' ')).toLowerCase())}" data-e="${esc(m.weakTo.map(w => w.name).join(' '))}"><td class="combo"><a href="${mUrl(m.name)}">${esc(m.name)}</a></td><td><small>${esc(m.type)}</small></td><td>${weakBadges(m)}</td><td><small>${esc(m.habitats.join(', ') || '–')}</small></td><td>${m.materials.length || '–'}</td></tr>`).join('\n')}
</tbody></table></div>
<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];let el='';const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!((!v||r.dataset.s.includes(v))&&(!el||r.dataset.e.split(' ').includes(el)))})};q.oninput=f;document.getElementById('ef').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;el=b.dataset.e;document.querySelectorAll('#ef .chip').forEach(c=>c.classList.toggle('on',c===b));f()}})()</script>
${attribution}`;
  write('monster-hunter-wilds/monsters/index.html', T.wrap(site, { title: `${GAME} monster list – weaknesses, habitats & drops`, description: `Searchable list of ${pageMon.length} ${GAME} monsters with elemental weaknesses, habitats and materials. Filter by the element you want to use.`, url: G + '/monsters/' }, mlist, { crumbs: [{ label: GAME, url: G + '/' }] }));
  urls.push(G + '/monsters/');

  // ---------- tabela šibkosti ----------
  const wchart = `<h1>${GAME} monster weakness chart</h1>
<p class="lead">Which elements each monster is weak to, grouped by element. Pick the element your weapon or ammo deals, then check the list.</p>
<div class="tool-bar">${ELEMENTS.map(e => `<a class="chip" href="#${e.toLowerCase()}">${EL_ICON[e]} ${e}</a>`).join('')}</div>
${ELEMENTS.map(e => { const l = pageMon.filter(m => m.weakTo.some(w => w.name === e)); return `<h2 id="${e.toLowerCase()}">${EL_ICON[e]} Monsters weak to ${e} (${l.length})</h2><div class="table-wrap"><table><thead><tr><th>Monster</th><th>All weaknesses</th><th>Type</th></tr></thead><tbody>${l.map(m => `<tr class="combo"><td><a href="${mUrl(m.name)}">${esc(m.name)}</a></td><td>${weakBadges(m)}</td><td><small>${esc(m.type)}</small></td></tr>`).join('')}</tbody></table></div>`; }).join('\n')}
<h2 id="no-data">Monsters without a listed weakness</h2>
<p>${monsters.filter(m => !m.weakTo.length).map(m => hasContent(m) ? `<a href="${mUrl(m.name)}">${esc(m.name)}</a>` : esc(m.name)).join(', ')}. The source wiki has no elemental weakness for these.</p>
<p>For a deeper look at how weakness, hit zones and sharpness interact, read our <a href="${G}/monster-hunter-wilds-monster-weakness-guide/">weakness guide</a>.</p>
${attribution}`;
  write('monster-hunter-wilds/weaknesses/index.html', T.wrap(site, { title: `${GAME} monster weakness chart – every element weakness`, description: `${GAME} weakness chart: all monsters sorted by the elements they are weak to (fire, water, thunder, ice, dragon), with links to drops and locations.`, url: G + '/weaknesses/' }, wchart, { crumbs: [{ label: GAME, url: G + '/' }] }));
  urls.push(G + '/weaknesses/');

  // ---------- lokacije ----------
  const locs = require('./scrape.js').WILDS_LOCATIONS;
  const locHtml = `<h1>${GAME} locations: which monsters live where</h1>
<p class="lead">Each area with the monsters the wiki lists for it. Use it to pick the right map when you need a specific material.</p>
<div class="tool-bar">${locs.map(l => `<a class="chip" href="#${slugify(l)}">${esc(l)}</a>`).join('')}</div>
${locs.map(l => { const ms = monsters.filter(m => m.habitats.includes(l)); return ms.length ? `<h2 id="${slugify(l)}">${esc(l)}</h2><p>${ms.map(m => hasContent(m) ? `<a href="${mUrl(m.name)}">${esc(m.name)}</a>${m.size === 'small' ? ' <small>(small)</small>' : ''}` : esc(m.name)).join(' · ')}</p>` : ''; }).join('\n')}
${attribution}`;
  write('monster-hunter-wilds/locations/index.html', T.wrap(site, { title: `${GAME} monster locations by area`, description: `Which monsters appear in each ${GAME} area: Windward Plains, Scarlet Forest, Oilwell Basin, Iceshard Cliffs, Ruins of Wyveria and more.`, url: G + '/locations/' }, locHtml, { crumbs: [{ label: GAME, url: G + '/' }] }));
  urls.push(G + '/locations/');

  // ---------- materiali ----------
  for (const it of materials) {
    const from = it.droppedBy.map(n => monsters.find(m => m.name === n)).filter(Boolean);
    const habs = [...new Set(from.flatMap(m => m.habitats))];
    const itDrops = from.flatMap(m => (m.drops || []).filter(d => d.item === it.name).map(d => ({ ...d, monster: m.name })));
    const html = `
<h1>How to get ${esc(it.name)} in ${GAME}</h1>
<p class="lead">${esc(it.name)} is a rarity ${it.rarity} ${esc((it.kind || 'monster').toLowerCase())} material${it.value ? ` that sells for ${money(it.value)}` : ''}. You get it from ${esc(list(it.droppedBy))}.</p>
<h2 id="sources">Monsters that drop ${esc(it.name)}</h2>
<div class="table-wrap"><table><thead><tr><th>Monster</th><th>Weak to</th><th>Found in</th></tr></thead><tbody>${from.map(m => `<tr class="combo"><td>${mLink(m.name)}</td><td>${weakBadges(m)}</td><td><small>${esc(m.habitats.join(', ') || '–')}</small></td></tr>`).join('')}</tbody></table></div>
${itDrops.length ? `<h2 id="drop-rates">${esc(it.name)} drop rates</h2><div class="table-wrap"><table><thead><tr><th>Monster</th><th>Rank</th><th>Source</th><th>Condition</th><th>Chance</th></tr></thead><tbody>${dropRows(itDrops, true)}</tbody></table></div>` : ''}
${habs.length ? `<p>Hunt ${from.length > 1 ? 'them' : esc(from[0].name)} in ${habs.map(h => `<a href="${G}/locations/#${slugify(h)}">${esc(h)}</a>`).join(', ')}. Carve the body, tail or other parts after the kill, and break parts during the fight to improve your chances${it.rarity >= 6 ? '. Rarity 6+ materials usually need High Rank hunts' : ''}.</p>` : ''}
<div class="stats"><div class="stat"><b>${it.rarity}</b><span>Rarity</span></div>${it.value ? `<div class="stat"><b>${money(it.value)}</b><span>Sell price</span></div>` : ''}<div class="stat"><b>${esc(it.kind || '–')}</b><span>Type</span></div></div>
<p><a class="btn ghost" href="${G}/materials/">All materials</a></p>
${attribution}`;
    write(`monster-hunter-wilds/materials/${matSlugs.get(it.name)}/index.html`, T.wrap(site, { title: `How to get ${it.name} in ${GAME}`, description: `${it.name} (rarity ${it.rarity}) in ${GAME}: dropped by ${list(it.droppedBy)}${habs.length ? `, found in ${list(habs.slice(0, 3))}` : ''}. Price and where to farm it.`.slice(0, 200), url: matUrl(it.name), jsonld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `How do you get ${it.name} in Monster Hunter Wilds?`, acceptedAnswer: { '@type': 'Answer', text: `${it.name} is a monster material from ${list(it.droppedBy)}.` } }] } }, html, { crumbs: [{ label: GAME, url: G + '/' }, { label: 'Materials', url: G + '/materials/' }] }));
    urls.push(matUrl(it.name));
  }
  const mat = `<h1>${GAME} monster materials (${materials.length} items)</h1>
<p class="lead">Every monster material with its rarity, price and the monsters that drop it. Click a material to see where to farm it.</p>
<input class="searchbox" id="q" placeholder="Search a material or monster…" autocomplete="off">
<div class="table-wrap"><table id="pt"><thead><tr><th>Material</th><th>Type</th><th>Rarity</th><th>Price</th><th>Dropped by</th></tr></thead><tbody>
${materials.map(it => `<tr data-s="${esc((it.name + ' ' + it.droppedBy.join(' ') + ' ' + it.kind).toLowerCase())}"><td class="combo"><a href="${matUrl(it.name)}">${esc(it.name)}</a></td><td><small>${esc(it.kind || '–')}</small></td><td>${it.rarity}</td><td>${money(it.value)}</td><td><small>${it.droppedBy.map(mLink).join(', ')}</small></td></tr>`).join('\n')}
</tbody></table></div>
<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];q.oninput=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!!v&&!r.dataset.s.includes(v)})}})()</script>
${attribution}`;
  write('monster-hunter-wilds/materials/index.html', T.wrap(site, { title: `${GAME} materials list – drops, rarity & monsters`, description: `All ${materials.length} ${GAME} monster materials with rarity, sell price and which monsters drop them. Search by item or monster.`, url: G + '/materials/' }, mat, { crumbs: [{ label: GAME, url: G + '/' }] }));
  urls.push(G + '/materials/');

  return {
    urls,
    hubTools: [
      { label: '🎯 Weakness chart', url: G + '/weaknesses/', text: 'Every monster by element weakness' },
      { label: '📖 All monsters', url: G + '/monsters/', text: `${pageMon.length} monsters with weaknesses, areas and drops` },
      { label: '🧰 Materials', url: G + '/materials/', text: `${materials.length} materials and who drops them` },
      { label: '🗺️ Monster locations', url: G + '/locations/', text: 'Which monsters live in each area' }
    ]
  };
};
