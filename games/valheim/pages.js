// Valheim data pages from data/valheim/*.json (source: Valheim Wiki on Fandom, CC BY-SA 3.0).
'use strict';

module.exports = function ({ site, game, data, T, write, esc, slugify }) {
  const items = data.items || [], creatures = data.creatures || [], gear = data.gear || [];
  if (!items.length || !creatures.length || !gear.length) return { hubTools: [], urls: [] };
  const FOOD = new Set(['food', 'mead', 'feast']);
  const foods = items.filter(i => FOOD.has(i.type) && i.health != null);
  const mats = items.filter(i => !FOOD.has(i.type));
  const urls = [];
  const fetched = esc(((data.source && data.source.fetched) || '').slice(0, 10));
  const attribution = `<p class="note">Data from the <a href="https://valheim.fandom.com" rel="noopener">Valheim Wiki on Fandom</a>, licensed <a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener">CC BY-SA 3.0</a>; this table is shared under the same license. Last data check: ${fetched}. Valheim is a trademark of Iron Gate AB; this site is not affiliated with or endorsed by Iron Gate or Coffee Stain.</p>`;

  const S = slugify;
  const where = new Map();
  const reg = (n, u, pri) => { const k = S(n); if (!where.has(k) || where.get(k).pri < pri) where.set(k, { u, pri }); };
  const usedIn = new Map();
  const addUse = (item, rec, url, qty) => { const k = S(item); if (!usedIn.has(k)) usedIn.set(k, []); const a = usedIn.get(k); if (!a.some(x => x.url === url)) a.push({ name: rec, url, qty }); };
  const dropFrom = new Map();
  for (const c of creatures) for (const d of c.drops) { const k = S(d.item); if (!dropFrom.has(k)) dropFrom.set(k, []); dropFrom.get(k).push({ c, qty: d.qty }); }
  for (const f of items) for (const r of f.recipe || []) addUse(r.item, f.name, `${FOOD.has(f.type) && f.health != null ? '/valheim/food/' : '/valheim/materials/'}${S(f.name)}/`, r.qty);
  for (const g of gear) for (const r of g.recipe || []) addUse(r.item, g.name, `/valheim/gear/${S(g.name)}/`, r.qty);
  const matPages = mats.filter(m => m.source || (usedIn.get(S(m.name)) || []).length || dropFrom.has(S(m.name)));
  for (const c of creatures) reg(c.name, `/valheim/creatures/${S(c.name)}/`, 1);
  for (const g of gear) reg(g.name, `/valheim/gear/${S(g.name)}/`, 2);
  for (const m of matPages) reg(m.name, `/valheim/materials/${S(m.name)}/`, 3);
  for (const f of foods) reg(f.name, `/valheim/food/${S(f.name)}/`, 4);
  // fix uses that point at material pages which do not exist
  const matSet = new Set(matPages.map(m => S(m.name)));
  for (const arr of usedIn.values()) for (const x of arr) if (x.url.startsWith('/valheim/materials/') && !matSet.has(x.url.split('/')[3])) x.url = null;
  for (const [k, arr] of usedIn) usedIn.set(k, arr.filter(x => x.url));

  const link = n => { const w = where.get(S(n)); return w ? `<a href="${w.u}">${esc(n)}</a>` : esc(n); };
  const recipeTable = (r, head = 'Ingredient') => `<div class="table-wrap"><table><thead><tr><th>${head}</th><th>Amount</th></tr></thead><tbody>${r.map(x => `<tr><td>${link(x.item)}</td><td>${x.qty}</td></tr>`).join('')}</tbody></table></div>`;
  const stats = a => `<div class="stats">${a.filter(x => x[1] != null && x[1] !== '' && !Number.isNaN(x[1])).map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>`;
  const crumbs = (l, u) => [{ label: 'Valheim', url: '/valheim/' }].concat(l ? [{ label: l, url: u }] : []);
  const faq = qa => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const mins = s => s ? `${Math.round(s / 60)} min` : '';
  const tier = f => f.health + f.stamina + (f.eitr || 0);
  const searchScript = (inputId, chipId) => `<script>(()=>{const q=document.getElementById('${inputId}'),rows=[...document.querySelectorAll('tbody tr')];let t='';const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!((!v||r.dataset.s.includes(v))&&(!t||r.dataset.t===t))})};q.oninput=f;const c=document.getElementById('${chipId}');if(c)c.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;t=b.dataset.t;c.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));f()}})()</script>`;
  const chips = (id, arr) => `<div class="tool-bar" id="${id}"><button class="chip on" data-t="">All</button>${arr.map(e => `<button class="chip" data-t="${esc(e)}">${esc(e)}</button>`).join('')}</div>`;
  const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const clip = s => s.length > 158 ? s.slice(0, 157).replace(/\s+\S*$/, '') + '.' : s;

  // ================= FOOD =================
  for (const f of foods) {
    const u = `/valheim/food/${S(f.name)}/`;
    const eff = (f.eitr ? `${f.eitr} Eitr, ` : '') + `${f.health} health and ${f.stamina} stamina`;
    const uses = usedIn.get(S(f.name)) || [];
    const html = `
<h1>${esc(f.name)} in Valheim: stats${f.recipe ? ' & recipe' : ''}</h1>
<p class="lead">${esc(f.name)} is ${f.type === 'mead' ? 'a mead' : f.type === 'feast' ? 'a feast' : 'a food item'} that gives ${esc(eff)}${f.duration ? ` for ${mins(f.duration)}` : ''}${f.healing ? ` and heals ${esc(f.healing)}` : ''}.${f.source ? ` Made or found at: ${esc(f.source)}.` : ''}</p>
${stats([['Health', f.health], ['Stamina', f.stamina], ['Eitr', f.eitr], ['Duration', mins(f.duration)], ['Healing', f.healing], ['Stack', f.stack], ['Weight', f.weight]])}
${f.recipe ? `<h2 id="recipe">${esc(f.name)} recipe</h2><p>${f.source ? `Crafted at: <strong>${esc(f.source)}</strong>.` : ''}${f.yield ? ` One batch makes ${f.yield}.` : ''}</p>${recipeTable(f.recipe)}` : `<h2 id="where">Where to get ${esc(f.name)}</h2><p>${f.source ? esc(f.source) : 'No source listed.'}${f.biomes ? ` It can be grown in: ${esc(f.biomes)}.` : ''}</p>`}
${f.effect ? `<h2>Special effect</h2><p>${esc(f.effect)}</p>` : ''}
${uses.length ? `<h2 id="used-in">Used to make</h2><ul>${uses.map(x => `<li><a href="${x.url}">${esc(x.name)}</a> (x${x.qty})</li>`).join('')}</ul>` : ''}
<p><a class="btn ghost" href="/valheim/food/">Compare all Valheim food</a></p>
${attribution}`;
    write(`valheim/food/${S(f.name)}/index.html`, T.wrap(site, { title: `${f.name} in Valheim – ${f.recipe ? 'recipe, ' : ''}health & stamina`, description: clip(`${f.name} gives ${f.health} health and ${f.stamina} stamina${f.duration ? ` for ${mins(f.duration)}` : ''} in Valheim.${f.recipe ? ' Full recipe and cooking station inside.' : ''} ${f.source ? 'Source: ' + f.source + '.' : ''}`), url: u, jsonld: faq([[`How much health and stamina does ${f.name} give in Valheim?`, `${f.name} gives ${eff}${f.duration ? ` for ${mins(f.duration)}` : ''}.`], ...(f.recipe ? [[`How do you make ${f.name} in Valheim?`, `At ${f.source || 'a cooking station'} with ${f.recipe.map(r => `${r.qty} ${r.item}`).join(', ')}.`]] : [])]) }, html, { crumbs: crumbs('Food', '/valheim/food/') }));
    urls.push(u);
  }
  const sortedFoods = foods.slice().sort((a, b) => tier(b) - tier(a));
  const foodIdx = `<h1>Valheim food list: health, stamina and recipes (${foods.length} items)</h1>
<p class="lead">Every food, mead and feast with its stats, sorted by total health + stamina. Click one for the recipe. Rule of thumb: eat three different foods at once; health-heavy ones keep you alive, stamina-heavy ones let you run, sprint and swing.</p>
<input class="searchbox" id="q" placeholder="Search food or ingredient (e.g. boar, carrot)…" autocomplete="off">
${chips('tf', ['food', 'mead', 'feast'].filter(t => foods.some(f => f.type === t)))}
<div class="table-wrap"><table><thead><tr><th>Name</th><th>Type</th><th>HP</th><th>Stamina</th><th>Eitr</th><th>Time</th><th>Made at</th><th>Ingredients</th></tr></thead><tbody>
${sortedFoods.map(f => `<tr data-t="${esc(f.type)}" data-s="${esc((f.name + ' ' + (f.recipe || []).map(r => r.item).join(' ') + ' ' + f.type).toLowerCase())}"><td><a href="/valheim/food/${S(f.name)}/">${esc(f.name)}</a></td><td>${esc(cap1(f.type))}</td><td>${f.health}</td><td>${f.stamina}</td><td>${f.eitr || ''}</td><td>${mins(f.duration)}</td><td><small>${esc(f.source)}</small></td><td><small>${(f.recipe || []).map(r => `${r.qty} ${link(r.item)}`).join(', ')}</small></td></tr>`).join('\n')}
</tbody></table></div>
${searchScript('q', 'tf')}
${attribution}`;
  write('valheim/food/index.html', T.wrap(site, { title: `Valheim food list – all ${foods.length} foods, meads & feasts with stats`, description: 'Searchable Valheim food list: health, stamina, Eitr, duration and recipe for every food, mead and feast. Find the best food for each biome.', url: '/valheim/food/' }, foodIdx, { crumbs: crumbs() }));
  urls.push('/valheim/food/');

  // ================= CREATURES =================
  const resRows = c => [['Very weak to', c.veryWeak], ['Weak to', c.weak], ['Resistant to', c.resistant], ['Very resistant to', c.veryResistant], ['Immune to', c.immune]].filter(r => r[1].length);
  for (const c of creatures) {
    const u = `/valheim/creatures/${S(c.name)}/`;
    const res = resRows(c);
    const weakTxt = [c.veryWeak.length ? 'very weak to ' + c.veryWeak.join(', ') : '', c.weak.length ? 'weak to ' + c.weak.join(', ') : ''].filter(Boolean).join('; ');
    const html = `
<h1>${esc(c.name)} in Valheim${c.boss ? ': boss guide, weakness & drops' : ': weakness, drops & location'}</h1>
<p class="lead">${esc(c.name)} is ${c.boss ? 'a boss' : 'a creature'}${c.locations.length ? ` found in ${esc(c.locations.join(', '))}` : ''} with ${c.health} health${c.healthStars[0] ? ` (${c.healthStars[0]} at 1 star, ${c.healthStars[1] || '?'} at 2 stars)` : ''}.${weakTxt ? ` It is ${esc(weakTxt)}.` : ' It has no listed damage weaknesses.'}${c.immune.length ? ` Immune to ${esc(c.immune.join(', '))}.` : ''}</p>
${stats([['Health', c.health], ['1-star HP', c.healthStars[0]], ['2-star HP', c.healthStars[1]], ['Stagger', c.stagger], ['Tameable', c.tameable == null ? '' : c.tameable ? 'Yes' : 'No']])}
${c.summon ? `<h2 id="summon">How to summon ${esc(c.name)}</h2><p>Offer <strong>${esc(c.summon)}</strong> at its Forsaken Altar${c.locations[0] ? ` (${link(c.locations[0])} biome)` : ''}.</p>` : ''}
<h2 id="weakness">${esc(c.name)} weakness and resistances</h2>
${res.length ? `<div class="table-wrap"><table><thead><tr><th>Effect</th><th>Damage types</th></tr></thead><tbody>${res.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v.join(', '))}</td></tr>`).join('')}</tbody></table></div>` : '<p>No resistances or weaknesses are listed, so it takes normal damage from everything.</p>'}
${c.damage.length ? `<h2 id="attacks">Attacks (base damage)</h2><ul>${c.damage.slice(0, 8).map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
${c.drops.length ? `<h2 id="drops">${esc(c.name)} drops</h2><ul>${c.drops.map(d => `<li>${link(d.item)}${d.qty > 1 ? ` x${d.qty}` : ''}</li>`).join('')}</ul>` : ''}
<p><a class="btn ghost" href="/valheim/creatures/">All Valheim creatures and bosses</a></p>
${attribution}`;
    write(`valheim/creatures/${S(c.name)}/index.html`, T.wrap(site, { title: `${c.name} weakness, drops & location – Valheim`, description: clip(`${c.name} in Valheim: ${c.health} HP${weakTxt ? ', ' + weakTxt : ''}. Drops${c.locations.length ? ', ' + c.locations.join('/') + ' location' : ''}${c.summon ? ' and summoning item' : ''}.`), url: u, jsonld: faq([[`What is ${c.name} weak to in Valheim?`, weakTxt ? `${c.name} is ${weakTxt}.` : `${c.name} has no listed damage weakness.`], ...(c.drops.length ? [[`What does ${c.name} drop in Valheim?`, c.drops.map(d => (d.qty > 1 ? d.qty + ' ' : '') + d.item).join(', ') + '.']] : [])]) }, html, { crumbs: crumbs('Creatures', '/valheim/creatures/') }));
    urls.push(u);
  }
  const bosses = creatures.filter(c => c.boss).sort((a, b) => a.health - b.health);
  const others = creatures.filter(c => !c.boss);
  const crTable = arr => `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Biome</th><th>HP</th><th>Weak to</th><th>Immune to</th><th>Drops</th></tr></thead><tbody>${arr.map(c => `<tr data-s="${esc((c.name + ' ' + c.locations.join(' ') + ' ' + c.drops.map(d => d.item).join(' ')).toLowerCase())}"><td><a href="/valheim/creatures/${S(c.name)}/">${esc(c.name)}</a></td><td>${esc(c.locations.join(', '))}</td><td>${c.health}</td><td>${esc(c.veryWeak.concat(c.weak).join(', '))}</td><td>${esc(c.immune.join(', '))}</td><td><small>${c.drops.map(d => esc(d.item)).join(', ')}</small></td></tr>`).join('')}</tbody></table></div>`;
  const crIdx = `<h1>Valheim creatures and bosses: weaknesses, drops and biomes</h1>
<p class="lead">${bosses.length} bosses and ${others.length} creatures with health, damage weaknesses and drops. Search by name, biome or drop (for example "Leather scraps").</p>
<input class="searchbox" id="q" placeholder="Search creature, biome or drop…" autocomplete="off">
<h2>Bosses</h2>${crTable(bosses)}<h2>Creatures</h2>${crTable(others)}
${searchScript('q', 'none')}
${attribution}`;
  write('valheim/creatures/index.html', T.wrap(site, { title: 'Valheim creatures & bosses – weaknesses, drops, locations', description: `Searchable list of ${creatures.length} Valheim creatures and bosses with HP, damage weaknesses, immunities, drops and biome.`, url: '/valheim/creatures/' }, crIdx, { crumbs: crumbs() }));
  urls.push('/valheim/creatures/');

  // ================= GEAR =================
  const STAT_LABEL = { slash: 'Slash', pierce: 'Pierce', blunt: 'Blunt', chop: 'Chop', pickaxe: 'Pickaxe', fire: 'Fire', frost: 'Frost', lightning: 'Lightning', poison: 'Poison', spirit: 'Spirit', knockback: 'Knockback', stamina: 'Stamina use', 'block armor': 'Block armor', parry: 'Parry', armor: 'Armor', durability: 'Durability', weight: 'Weight', 'movement speed': 'Move speed', backstab: 'Backstab', eitr: 'Eitr use', quantity: 'Quantity' };
  for (const g of gear) {
    const u = `/valheim/gear/${S(g.name)}/`;
    const st = Object.entries(g.stats);
    const html = `
<h1>${esc(g.name)} in Valheim: recipe, stats & upgrade cost</h1>
<p class="lead">${esc(g.name)} is ${g.kind === 'armor' ? 'an armor piece' : 'a weapon'}${g.type ? ` (${esc(g.type)})` : ''}${g.station ? ` crafted at the <strong>${esc(g.station)}</strong>` : ''}${g.craftingLevel ? ` at station level ${g.craftingLevel}` : ''}.</p>
${st.length ? stats(st.map(([k, v]) => [STAT_LABEL[k] || k, v])) : ''}
<h2 id="recipe">${esc(g.name)} crafting recipe</h2>${recipeTable(g.recipe)}
${g.upgrades.length ? `<h2 id="upgrades">Upgrade cost per level</h2><p>Each upgrade also needs a higher-level station.${g.repairLevel ? ` Repair level: ${g.repairLevel}.` : ''}</p><div class="table-wrap"><table><thead><tr><th>Quality</th><th>Materials</th></tr></thead><tbody>${g.upgrades.map((m, i) => `<tr><td>Level ${i + 2}</td><td>${m.map(x => `${x.qty} ${link(x.item)}`).join(', ')}</td></tr>`).join('')}</tbody></table></div>` : ''}
<p><a class="btn ghost" href="/valheim/gear/">All Valheim weapons and armor</a></p>
${attribution}`;
    write(`valheim/gear/${S(g.name)}/index.html`, T.wrap(site, { title: `${g.name} in Valheim – recipe, stats & upgrades`, description: clip(`How to craft the ${g.name} in Valheim: ${g.recipe.map(r => `${r.qty} ${r.item}`).join(', ')}${g.station ? ' at the ' + g.station : ''}. Stats and upgrade costs.`), url: u, jsonld: faq([[`How do you craft the ${g.name} in Valheim?`, `${g.station ? 'At the ' + g.station + ' with ' : 'With '}${g.recipe.map(r => `${r.qty} ${r.item}`).join(', ')}.`]]) }, html, { crumbs: crumbs('Weapons & armor', '/valheim/gear/') }));
    urls.push(u);
  }
  const gIdx = `<h1>Valheim weapons and armor: recipes and stats (${gear.length} items)</h1>
<p class="lead">Crafting recipes for every weapon and armor piece with its crafting station. Click an item for upgrade costs.</p>
<input class="searchbox" id="q" placeholder="Search item or material (e.g. bronze, sword)…" autocomplete="off">
${chips('tf', [...new Set(gear.map(g => g.kind))])}
<div class="table-wrap"><table><thead><tr><th>Name</th><th>Kind</th><th>Type</th><th>Station</th><th>Recipe</th></tr></thead><tbody>
${gear.map(g => `<tr data-t="${esc(g.kind)}" data-s="${esc((g.name + ' ' + g.type + ' ' + g.recipe.map(r => r.item).join(' ')).toLowerCase())}"><td><a href="/valheim/gear/${S(g.name)}/">${esc(g.name)}</a></td><td>${esc(cap1(g.kind))}</td><td>${esc(g.type)}</td><td>${esc(g.station)}</td><td><small>${g.recipe.map(r => `${r.qty} ${link(r.item)}`).join(', ')}</small></td></tr>`).join('\n')}
</tbody></table></div>
${searchScript('q', 'tf')}
${attribution}`;
  write('valheim/gear/index.html', T.wrap(site, { title: 'Valheim weapons & armor list – crafting recipes and stats', description: `All ${gear.length} Valheim weapons and armor pieces with crafting station, materials and stats. Search by item or material.`, url: '/valheim/gear/' }, gIdx, { crumbs: crumbs() }));
  urls.push('/valheim/gear/');

  // ================= MATERIALS =================
  for (const m of matPages) {
    const u = `/valheim/materials/${S(m.name)}/`;
    const uses = usedIn.get(S(m.name)) || [], drops = dropFrom.get(S(m.name)) || [];
    const html = `
<h1>How to get ${esc(m.name)} in Valheim</h1>
<p class="lead">${esc(m.name)} is a ${esc(m.type)} item${m.source ? ` obtained from: ${esc(m.source)}` : ''}.${m.usage ? ` Used for: ${esc(m.usage.toLowerCase())}.` : ''}${drops.length ? ` Dropped by ${esc(drops.slice(0, 4).map(d => d.c.name).join(', '))}.` : ''}</p>
${stats([['Stack', m.stack], ['Weight', m.weight], ['Teleportable', m.teleport == null ? '' : m.teleport ? 'Yes' : 'No']])}
${m.recipe ? `<h2 id="recipe">How to make ${esc(m.name)}</h2><p>${m.source ? `At: <strong>${esc(m.source)}</strong>.` : ''}</p>${recipeTable(m.recipe)}` : ''}
${drops.length ? `<h2 id="dropped-by">Creatures that drop ${esc(m.name)}</h2><ul>${drops.map(d => `<li><a href="/valheim/creatures/${S(d.c.name)}/">${esc(d.c.name)}</a>${d.c.locations.length ? ` (${esc(d.c.locations.join(', '))})` : ''}${d.qty > 1 ? ` x${d.qty}` : ''}</li>`).join('')}</ul>` : ''}
${uses.length ? `<h2 id="used-in">What ${esc(m.name)} is used for</h2><ul>${uses.slice(0, 60).map(x => `<li><a href="${x.url}">${esc(x.name)}</a> (x${x.qty})</li>`).join('')}</ul>${uses.length > 60 ? `<p class="note">+${uses.length - 60} more recipes.</p>` : ''}` : ''}
<p><a class="btn ghost" href="/valheim/materials/">All Valheim materials</a></p>
${attribution}`;
    write(`valheim/materials/${S(m.name)}/index.html`, T.wrap(site, { title: `${m.name} in Valheim – where to get it & what it's for`, description: clip(`Where to find ${m.name} in Valheim${m.source ? ' (' + m.source + ')' : ''} and every recipe that uses it.`), url: u, jsonld: faq([[`Where do you get ${m.name} in Valheim?`, m.source ? `${m.name}: ${m.source}.` : `Dropped by ${drops.map(d => d.c.name).join(', ')}.`]]) }, html, { crumbs: crumbs('Materials', '/valheim/materials/') }));
    urls.push(u);
  }
  const mIdx = `<h1>Valheim materials and resources: where to find them (${matPages.length})</h1>
<p class="lead">Ores, metals, woods and crafting materials with their source and every recipe that uses them.</p>
<input class="searchbox" id="q" placeholder="Search material or source (e.g. copper, Troll)…" autocomplete="off">
${chips('tf', [...new Set(matPages.map(m => m.type))].sort())}
<div class="table-wrap"><table><thead><tr><th>Name</th><th>Type</th><th>Source</th><th>Used for</th></tr></thead><tbody>
${matPages.map(m => `<tr data-t="${esc(m.type)}" data-s="${esc((m.name + ' ' + m.source + ' ' + m.type).toLowerCase())}"><td><a href="/valheim/materials/${S(m.name)}/">${esc(m.name)}</a></td><td>${esc(cap1(m.type))}</td><td><small>${esc(m.source)}</small></td><td><small>${esc(m.usage)}</small></td></tr>`).join('\n')}
</tbody></table></div>
${searchScript('q', 'tf')}
${attribution}`;
  write('valheim/materials/index.html', T.wrap(site, { title: 'Valheim materials list – where to find every resource', description: `${matPages.length} Valheim materials with source, type and the recipes that use them. Find ores, woods, metals and trophies fast.`, url: '/valheim/materials/' }, mIdx, { crumbs: crumbs() }));
  urls.push('/valheim/materials/');

  return {
    urls,
    hubTools: [
      { label: '🍖 Food list', url: '/valheim/food/', text: `${foods.length} foods, meads and feasts with recipes` },
      { label: '👹 Creatures & bosses', url: '/valheim/creatures/', text: 'Weaknesses, drops and biomes' },
      { label: '⚔️ Weapons & armor', url: '/valheim/gear/', text: `${gear.length} recipes with upgrade costs` },
      { label: '⛏️ Materials', url: '/valheim/materials/', text: 'Where to find every resource' }
    ]
  };
};
