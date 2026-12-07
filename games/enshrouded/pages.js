// Strani za Enshrouded iz data/enshrouded/*.json (vir: Enshrouded Wiki, CC BY-SA 4.0).
'use strict';

const FACTION_COLORS = { Fell: '#c0392b', Ancients: '#b08d57', Drak: '#d35400', Vukah: '#7d3c98', Hollow: '#5d6d7e', Scavenger: '#8d6e63', Wildlife: '#558b2f', Pet: '#26a69a', Cyclops: '#6d4c41' };

module.exports = function ({ site, game, data, T, write, esc, slugify }) {
  const recipes = data.recipes || [], creatures = data.creatures || [], weapons = data.weapons || [], perks = data.perks || [];
  if (!recipes.length) return { hubTools: [], urls: [] };
  const urls = [];
  const stationOf = r => r.station || r.crafter || 'Manual Crafting';
  const attribution = `<p class="note">Data from the <a href="https://enshrouded.wiki.gg" rel="noopener">Enshrouded Wiki</a>, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license noopener">CC BY-SA 4.0</a>; this page's data is shared under the same license. Enshrouded is a trademark of Keen Games, which is not affiliated with this site. Game updates can change recipes and drops. Last data check: ${esc((data.source && data.source.fetched || '').slice(0, 10))}.</p>`;
  const crumbsRoot = [{ label: 'Enshrouded', url: '/enshrouded/' }];
  const badge = (t, c) => `<span class="el" style="background:${c || '#78909c'}">${esc(t)}</span>`;
  const list = a => a.join(', ');

  // ----- skupni indeksi -----
  const recipeByName = new Map(recipes.map(r => [r.name, r]));
  const usedIn = new Map(); // material -> [{item, qty}]
  for (const it of recipes) for (const rec of it.recipes) for (const g of rec.ingredients) {
    if (!usedIn.has(g.name)) usedIn.set(g.name, new Map());
    usedIn.get(g.name).set(it.name, g.qty);
  }
  const droppedBy = new Map(); // predmet -> [{creature, qty, note}]
  for (const c of creatures) for (const d of c.drops) {
    if (!droppedBy.has(d.item)) droppedBy.set(d.item, []);
    droppedBy.get(d.item).push({ creature: c.name, qty: d.qty, note: d.note });
  }
  const weaponSources = new Map();
  for (const w of weapons) for (const s of w.sources) { if (!weaponSources.has(s)) weaponSources.set(s, []); weaponSources.get(s).push(w.name); }

  // strani predmetov: izdelani predmeti + surovine z znanimi viri ali vsaj 3 recepti
  const materials = [...new Set([...usedIn.keys(), ...droppedBy.keys()])].filter(n => !recipeByName.has(n) && (droppedBy.has(n) || usedIn.get(n)?.size >= 3));
  const itemNames = new Set([...recipes.map(r => r.name), ...materials]);
  const seen = new Set();
  const slugOf = new Map();
  for (const n of [...itemNames].sort()) { let s = slugify(n) || 'item', k = 2, b = s; while (seen.has(s)) s = `${b}-${k++}`; seen.add(s); slugOf.set(n, s); }
  const itemUrl = n => `/enshrouded/items/${slugOf.get(n)}/`;
  const itemLink = n => itemNames.has(n) ? `<a href="${itemUrl(n)}">${esc(n)}</a>` : esc(n);

  const cSeen = new Set(), cSlug = new Map();
  for (const c of creatures) { let s = slugify(c.name) || 'creature', k = 2, b = s; while (cSeen.has(s)) s = `${b}-${k++}`; cSeen.add(s); cSlug.set(c.name, s); }
  const creatureUrl = n => `/enshrouded/creatures/${cSlug.get(n)}/`;
  const creatureLink = n => cSlug.has(n) ? `<a href="${creatureUrl(n)}">${esc(n)}</a>` : esc(n);

  const wSeen = new Set(), wSlug = new Map();
  for (const w of weapons) { let s = slugify(w.name) || 'weapon', k = 2, b = s; while (wSeen.has(s)) s = `${b}-${k++}`; wSeen.add(s); wSlug.set(w.name, s); }
  const weaponUrl = n => `/enshrouded/weapons/${wSlug.get(n)}/`;
  const perkDesc = Object.fromEntries(perks.map(p => [p.name, p.description]));

  const faq = (q, a) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }] });
  const ingText = rec => rec.ingredients.map(g => `${g.qty} ${g.name}`).join(', ');
  const recipeTable = (rec) => `<div class="table-wrap"><table><thead><tr><th>Ingredient</th><th>Amount</th></tr></thead><tbody>${rec.ingredients.map(g => `<tr class="combo"><td>${itemLink(g.name)}</td><td>${g.qty}</td></tr>`).join('')}</tbody></table></div>`;

  // ================= predmeti =================
  for (const name of itemNames) {
    const it = recipeByName.get(name);
    const used = [...(usedIn.get(name) || new Map()).entries()];
    const drops = droppedBy.get(name) || [];
    const parts = [];
    let leadFacts = '', faqA = '';
    if (it) {
      const stations = [...new Set(it.recipes.map(stationOf))];
      leadFacts = `${esc(name)} is crafted at the <strong>${esc(list(stations))}</strong>.`;
      faqA = `${name} is crafted at the ${list(stations)}: ${it.recipes.map(r => `${r.qty > 1 ? r.qty + 'x ' : ''}${ingText(r)}`).join(' or ')}.`;
      parts.push(`<h2 id="recipe">How to craft ${esc(name)}</h2>`);
      it.recipes.forEach((rec, i) => {
        parts.push(`<h3>${it.recipes.length > 1 ? `Recipe ${i + 1}: ` : ''}${esc(stationOf(rec))}${rec.station && rec.crafter && rec.crafter !== rec.station ? ` (${esc(rec.crafter)} recipe)` : ''}${rec.station2 ? ` + ${esc(rec.station2)}` : ''}</h3>`);
        parts.push(`<div class="stats"><div class="stat"><b>${rec.qty}</b><span>Crafted</span></div>${rec.time ? `<div class="stat"><b>${esc(rec.time)}</b><span>Time</span></div>` : ''}</div>`);
        parts.push(recipeTable(rec));
      });
    }
    if (drops.length) {
      if (!it) { leadFacts = `${esc(name)} is a crafting material you collect from enemies and wildlife.`; faqA = `${name} drops from ${list(drops.slice(0, 5).map(d => d.creature))}${drops.length > 5 ? ` and ${drops.length - 5} more` : ''}.`; }
      parts.push(`<h2 id="where-to-find">Where to get ${esc(name)}</h2><p>${esc(name)} drops from ${drops.length} source${drops.length > 1 ? 's' : ''}. "Conditional" means not every kill or variant gives it.</p><div class="table-wrap"><table><thead><tr><th>Source</th><th>Amount</th><th>Note</th></tr></thead><tbody>${drops.map(d => `<tr class="combo"><td>${creatureLink(d.creature)}</td><td>${esc(d.qty || '–')}</td><td>${esc(d.note || '–')}</td></tr>`).join('')}</tbody></table></div>`);
    }
    if (used.length) {
      if (!it && !drops.length) { leadFacts = `${esc(name)} is a crafting ingredient.`; faqA = `${name} is used to craft ${list(used.slice(0, 6).map(u => u[0]))}.`; }
      parts.push(`<h2 id="used-in">What ${esc(name)} is used for</h2><p>${used.length} recipe${used.length > 1 ? 's' : ''} need ${esc(name)}:</p><div class="table-wrap"><table><thead><tr><th>Item</th><th>Amount needed</th></tr></thead><tbody>${used.slice(0, 60).map(([n, q]) => `<tr class="combo"><td>${itemLink(n)}</td><td>${q}</td></tr>`).join('')}</tbody></table></div>${used.length > 60 ? `<p class="note">+${used.length - 60} more recipes.</p>` : ''}`);
    }
    if (!parts.length) continue;
    const q = it ? `How do you craft ${name} in Enshrouded?` : `Where do you get ${name} in Enshrouded?`;
    const html = `<h1>${it ? `How to craft ${esc(name)} in Enshrouded` : `Where to get ${esc(name)} in Enshrouded`}</h1><p class="lead">${leadFacts}${used.length ? ` It is an ingredient in ${used.length} other recipe${used.length > 1 ? 's' : ''}.` : ''}</p>${parts.join('\n')}<p><a class="btn ghost" href="/enshrouded/items/">Search all Enshrouded items</a></p>${attribution}`;
    const title = it ? `How to craft ${name} in Enshrouded – recipe` : `Where to get ${name} in Enshrouded`;
    const description = (it ? `${name} recipe in Enshrouded: ${it.recipes[0].ingredients.slice(0, 4).map(g => `${g.qty} ${g.name}`).join(', ')} at the ${stationOf(it.recipes[0])}.` : `Where to find ${name} in Enshrouded: ${drops.slice(0, 3).map(d => d.creature).join(', ') || 'crafting uses'} and every recipe that needs it.`).slice(0, 158);
    write(`enshrouded/items/${slugOf.get(name)}/index.html`, T.wrap(site, { title, description, url: itemUrl(name), jsonld: faq(q, faqA) }, html, { crumbs: [...crumbsRoot, { label: 'Items', url: '/enshrouded/items/' }] }));
    urls.push(itemUrl(name));
  }

  // indeks predmetov
  const pageItems = [...itemNames].filter(n => urls.includes(itemUrl(n))).sort((a, b) => a.localeCompare(b));
  const stationCount = {};
  for (const r of recipes) for (const rec of r.recipes) { const s = stationOf(rec); stationCount[s] = (stationCount[s] || 0) + 1; }
  const topStations = Object.entries(stationCount).sort((a, b) => b[1] - a[1]).slice(0, 14).map(e => e[0]);
  const itemRow = n => { const it = recipeByName.get(n); const st = it ? [...new Set(it.recipes.map(stationOf))] : []; return `<tr data-s="${esc((n + ' ' + st.join(' ')).toLowerCase())}" data-st="${esc(st.join('|'))}"><td><a href="${itemUrl(n)}">${esc(n)}</a></td><td><small>${esc(it ? list(st) : 'Material')}</small></td></tr>`; };
  const idx = `<h1>Enshrouded items: recipes and where to find materials</h1>
<p class="lead">${recipes.length} craftable items and ${materials.length} materials with crafting recipes, stations and drop sources. Search by item, material or crafting station.</p>
<input class="searchbox" id="q" placeholder="Search an item or station (e.g. healing, forge, moonstone)…" autocomplete="off">
<div class="tool-bar" id="ef"><button class="chip on" data-e="">All</button>${topStations.map(s => `<button class="chip" data-e="${esc(s)}">${esc(s)}</button>`).join('')}</div>
<div class="table-wrap"><table id="pt"><thead><tr><th>Item</th><th>Crafted at</th></tr></thead><tbody>
${pageItems.map(itemRow).join('\n')}
</tbody></table></div>
<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];let st='';const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!((!v||r.dataset.s.includes(v))&&(!st||r.dataset.st.split('|').includes(st)))})};q.oninput=f;document.getElementById('ef').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;st=b.dataset.e;document.querySelectorAll('#ef .chip').forEach(c=>c.classList.toggle('on',c===b));f()}})()</script>
${attribution}`;
  write('enshrouded/items/index.html', T.wrap(site, { title: `Enshrouded recipes & materials – ${pageItems.length} items searchable`, description: `Searchable Enshrouded crafting database: ${pageItems.length} items with recipes, crafting stations, ingredients and where to find every material.`, url: '/enshrouded/items/' }, idx, { crumbs: crumbsRoot }));
  urls.push('/enshrouded/items/');

  // ================= sovražniki =================
  for (const c of creatures) {
    if (!c.drops.length && !c.regions.length) continue;
    const col = FACTION_COLORS[c.faction];
    const html = `<h1>${esc(c.name)}: drops and locations in Enshrouded</h1>
<p class="lead">${esc(c.name)} is ${c.faction ? `a <strong>${esc(c.faction)}</strong> ${c.faction === 'Wildlife' || c.faction === 'Pet' ? 'creature' : 'enemy'}` : 'a creature'}${c.regions.length ? ` found in ${esc(list(c.regions.slice(0, 4)))}${c.regions.length > 4 ? ` and ${c.regions.length - 4} more regions` : ''}` : ''}.${c.drops.length ? ` It can drop ${c.drops.length} different item${c.drops.length > 1 ? 's' : ''}.` : ''}</p>
<p>${c.faction ? badge(c.faction, col) : ''} ${c.type ? badge(c.type) : ''}</p>
${c.health ? `<div class="stats"><div class="stat"><b>${esc(c.health)}</b><span>Health</span></div></div>` : ''}
${c.regions.length ? `<h2 id="where">Where to find ${esc(c.name)}</h2><ul>${c.regions.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
${c.drops.length ? `<h2 id="drops">${esc(c.name)} drops</h2><p>"Conditional" drops do not appear on every kill.</p><div class="table-wrap"><table><thead><tr><th>Item</th><th>Amount</th><th>Note</th></tr></thead><tbody>${c.drops.map(d => `<tr class="combo"><td>${itemLink(d.item)}</td><td>${esc(d.qty || '–')}</td><td>${esc(d.note || '–')}</td></tr>`).join('')}</tbody></table></div>` : ''}
<p><a class="btn ghost" href="/enshrouded/creatures/">All Enshrouded enemies and animals</a></p>${attribution}`;
    const ans = c.drops.length ? `${c.name} drops ${list(c.drops.slice(0, 6).map(d => d.item))}${c.drops.length > 6 ? ' and more' : ''}.` : `${c.name} appears in ${list(c.regions)}.`;
    write(`enshrouded/creatures/${cSlug.get(c.name)}/index.html`, T.wrap(site, {
      title: `${c.name} drops & locations – Enshrouded`,
      description: `${c.name} in Enshrouded: ${c.regions.length ? 'found in ' + c.regions.slice(0, 3).join(', ') + '. ' : ''}${c.drops.length ? 'Drops ' + c.drops.slice(0, 4).map(d => d.item).join(', ') + '.' : ''}`.slice(0, 158),
      url: creatureUrl(c.name), jsonld: faq(`What does ${c.name} drop in Enshrouded?`, ans)
    }, html, { crumbs: [...crumbsRoot, { label: 'Enemies', url: '/enshrouded/creatures/' }] }));
    urls.push(creatureUrl(c.name));
  }
  const cPages = creatures.filter(c => c.drops.length || c.regions.length);
  const factions = [...new Set(cPages.map(c => c.faction).filter(Boolean))].sort();
  const cidx = `<h1>Enshrouded enemies and animals: locations and drops (${cPages.length})</h1>
<p class="lead">Every enemy and animal with the regions they live in and the items they drop. Use it to farm the exact material you need.</p>
<input class="searchbox" id="q" placeholder="Search by name, faction, region or drop…" autocomplete="off">
<div class="tool-bar" id="ef"><button class="chip on" data-e="">All</button>${factions.map(f => `<button class="chip" data-e="${esc(f)}">${esc(f)}</button>`).join('')}</div>
<div class="table-wrap"><table id="pt"><thead><tr><th>Name</th><th>Faction</th><th>Regions</th><th>Drops</th></tr></thead><tbody>
${cPages.map(c => `<tr data-s="${esc((c.name + ' ' + c.faction + ' ' + c.regions.join(' ') + ' ' + c.drops.map(d => d.item).join(' ')).toLowerCase())}" data-st="${esc(c.faction)}"><td><a href="${creatureUrl(c.name)}">${esc(c.name)}</a></td><td>${c.faction ? badge(c.faction, FACTION_COLORS[c.faction]) : ''}</td><td><small>${esc(list(c.regions.slice(0, 3)))}${c.regions.length > 3 ? '…' : ''}</small></td><td><small>${esc(list(c.drops.slice(0, 3).map(d => d.item)))}${c.drops.length > 3 ? '…' : ''}</small></td></tr>`).join('\n')}
</tbody></table></div>
<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];let st='';const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!((!v||r.dataset.s.includes(v))&&(!st||r.dataset.st===st))})};q.oninput=f;document.getElementById('ef').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;st=b.dataset.e;document.querySelectorAll('#ef .chip').forEach(c=>c.classList.toggle('on',c===b));f()}})()</script>
${attribution}`;
  write('enshrouded/creatures/index.html', T.wrap(site, { title: `Enshrouded enemies & animals – locations and drops (${cPages.length})`, description: `Searchable list of ${cPages.length} Enshrouded enemies and animals with regions and item drops, so you know where to farm every material.`, url: '/enshrouded/creatures/' }, cidx, { crumbs: crumbsRoot }));
  urls.push('/enshrouded/creatures/');

  // ================= orožje =================
  for (const w of weapons) {
    const craft = recipeByName.get(w.name);
    const stats = [['Attack speed', w.attackSpeed], ['Parry power', w.parryPower], ['Draw speed', w.drawSpeed], ['Arrow speed', w.arrowSpeed], ['Mana regen', w.manaRegen], ['Overcharge', w.overcharge]].filter(x => x[1]);
    const uniq = [...new Set(w.perks)];
    const html = `<h1>${esc(w.name)} in Enshrouded: perks and how to get it</h1>
<p class="lead">${esc(w.name)} is a <strong>${esc(w.type || 'weapon')}</strong>${w.sources.length ? ` that comes from ${esc(list(w.sources.slice(0, 3)))}${w.sources.length > 3 ? ' and more' : ''}` : ''}.${uniq.length ? ` Possible perks: ${esc(list(uniq))}.` : ''}</p>
${stats.length ? `<div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${k}</span></div>`).join('')}</div>` : ''}
${uniq.length ? `<h2 id="perks">Perks</h2><div class="table-wrap"><table><thead><tr><th>Perk</th><th>Effect</th></tr></thead><tbody>${uniq.map(p => `<tr class="combo"><td>${esc(p)}</td><td>${esc(perkDesc[p] || '–')}</td></tr>`).join('')}</tbody></table></div><p class="note">Weapons in Enshrouded roll their perks from this pool, so a drop can have a different set.</p>` : ''}
${w.sources.length ? `<h2 id="source">Where to get it</h2><ul>${w.sources.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
${craft ? `<h2 id="craft">Crafting</h2>${craft.recipes.map(rec => `<p>${esc(stationOf(rec))}${rec.time ? `, ${esc(rec.time)}` : ''}:</p>${recipeTable(rec)}`).join('')}<p><a href="${itemUrl(w.name)}">Full recipe page</a></p>` : ''}
<p><a class="btn ghost" href="/enshrouded/weapons/">All Enshrouded weapons</a></p>${attribution}`;
    write(`enshrouded/weapons/${wSlug.get(w.name)}/index.html`, T.wrap(site, {
      title: `${w.name} – ${w.type || 'weapon'} perks & location | Enshrouded`,
      description: `${w.name} in Enshrouded: ${w.type || 'weapon'}${w.sources.length ? ', found in ' + w.sources.slice(0, 2).join(' and ') : ''}. Possible perks: ${uniq.slice(0, 4).join(', ')}.`.slice(0, 158),
      url: weaponUrl(w.name), jsonld: faq(`How do you get ${w.name} in Enshrouded?`, w.sources.length ? `${w.name} (${w.type}) comes from ${list(w.sources)}.` : `${w.name} is a ${w.type}.`)
    }, html, { crumbs: [...crumbsRoot, { label: 'Weapons', url: '/enshrouded/weapons/' }] }));
    urls.push(weaponUrl(w.name));
  }
  const wTypes = [...new Set(weapons.map(w => w.type).filter(Boolean))].sort();
  const widx = `<h1>Enshrouded weapons list: all ${weapons.length} weapons by type</h1>
<p class="lead">Every weapon with its type, speed and where it drops or is found. Filter by weapon type or search by perk.</p>
<input class="searchbox" id="q" placeholder="Search a weapon, perk or location…" autocomplete="off">
<div class="tool-bar" id="ef"><button class="chip on" data-e="">All</button>${wTypes.map(f => `<button class="chip" data-e="${esc(f)}">${esc(f)}</button>`).join('')}</div>
<div class="table-wrap"><table id="pt"><thead><tr><th>Weapon</th><th>Type</th><th>Found in</th></tr></thead><tbody>
${weapons.map(w => `<tr data-s="${esc((w.name + ' ' + w.type + ' ' + w.perks.join(' ') + ' ' + w.sources.join(' ')).toLowerCase())}" data-st="${esc(w.type)}"><td><a href="${weaponUrl(w.name)}">${esc(w.name)}</a></td><td>${esc(w.type)}</td><td><small>${esc(list(w.sources.slice(0, 2)))}</small></td></tr>`).join('\n')}
</tbody></table></div>
<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];let st='';const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!((!v||r.dataset.s.includes(v))&&(!st||r.dataset.st===st))})};q.oninput=f;document.getElementById('ef').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;st=b.dataset.e;document.querySelectorAll('#ef .chip').forEach(c=>c.classList.toggle('on',c===b));f()}})()</script>
${attribution}`;
  write('enshrouded/weapons/index.html', T.wrap(site, { title: `Enshrouded weapons list – all ${weapons.length} weapons, perks & locations`, description: `All ${weapons.length} Enshrouded weapons by type (swords, axes, bows, staffs, wands, daggers) with perks and where to find each one.`, url: '/enshrouded/weapons/' }, widx, { crumbs: crumbsRoot }));
  urls.push('/enshrouded/weapons/');

  return {
    urls,
    hubTools: [
      { label: '🔨 Recipes & materials', url: '/enshrouded/items/', text: `${pageItems.length} items: recipes, stations, where to find` },
      { label: '👹 Enemies & drops', url: '/enshrouded/creatures/', text: `${cPages.length} enemies and animals with locations` },
      { label: '⚔️ Weapons list', url: '/enshrouded/weapons/', text: `${weapons.length} weapons with perks and sources` }
    ]
  };
};
