// Strani za RimWorld iz podatkov data/rimworld/*.json (vir: RimWorld Wiki, CC BY-SA 3.0).
'use strict';

module.exports = function ({ site, game, data, T, write, esc, slugify }) {
  const animals = data.animals || [], weapons = data.weapons || [];
  if (!animals.length && !weapons.length) return { hubTools: [], urls: [] };
  const urls = [], hubTools = [];
  const fetched = esc(((data.source && data.source.fetched) || '').slice(0, 10));
  const attribution = `<p class="note">Data adapted from the <a href="https://rimworldwiki.com" target="_blank" rel="noopener">RimWorld Wiki</a>, licensed <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>. Our RimWorld data pages are shared under the same license. Values can differ between game versions and mods. Last data check: ${fetched}. RimWorld is a trademark of Ludeon Studios.</p>`;
  const crumbs = [{ label: 'RimWorld', url: '/rimworld/' }];
  const fmt = n => (n == null ? '' : Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
  const pct = n => `${Math.round(n * 100)}%`;
  const stat = rows => `<div class="stats">${rows.filter(r => r[1] != null && r[1] !== '').map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>`;
  const filterScript = `<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!(!v||r.dataset.s.includes(v))})};q.oninput=f;const p=new URLSearchParams(location.search).get('q');if(p){q.value=p;f()}})()</script>`;
  const faqLd = qa => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

  // ---------------- ŽIVALI ----------------
  const aUrl = a => `/rimworld/animals/${slugify(a.name)}/`;
  const wildLabel = w => w == null ? '' : w === 0 ? 'Domestic (not found wild)' : w <= 0.35 ? 'Easy to tame' : w <= 0.6 ? 'Moderate' : w <= 0.85 ? 'Hard to tame' : 'Very hard to tame';
  const lower = s => String(s).toLowerCase();

  for (const a of animals) {
    const tr = a.train || {};
    const trained = [['Attack', tr.attack], ['Guard', tr.guard], ['Haul', tr.haul], ['Rescue', tr.rescue], ['Thrumbo roar', tr.roar]].filter(x => x[1]).map(x => x[0]);
    const prods = [];
    if (a.meat) prods.push(['Meat', `${fmt(a.meat)} per carcass`]);
    if (a.leather) prods.push([a.leather.name, `${fmt(a.leather.amount)} per carcass`]);
    if (a.wool) prods.push([a.wool.name, `${fmt(a.wool.amount)} every ${fmt(a.wool.days)} days (about ${fmt(a.wool.amount / a.wool.days)} per day)`]);
    if (a.milk) prods.push([a.milk.name, `${fmt(a.milk.amount)} every ${fmt(a.milk.days)} day${a.milk.days === 1 ? '' : 's'}`]);
    if (a.eggs) prods.push([a.eggs.name, `${fmt(a.eggs.amount)} every ${fmt(a.eggs.days)} days`]);
    const same = animals.filter(x => x.name !== a.name && x.intelligence === a.intelligence && Math.abs((x.wildness ?? 0) - (a.wildness ?? 0)) <= 0.1).slice(0, 8);
    const tameText = a.wildness === 0
      ? `${a.name} has a wildness of 0, so it is a domestic animal rather than something you hunt down and tame; colonists usually get it from traders or start with it.`
      : `${a.name} has a wildness of ${fmt(a.wildness)}${a.minHandling != null ? ` and needs a handler with Animals skill ${fmt(a.minHandling)} or more to train` : ''}. Higher wildness makes taming attempts fail more often and makes the animal more demanding to keep tame.`;
    const intelText = a.intelligence === 'None' ? 'It cannot be trained to do any special jobs.' : a.intelligence === 'Hauling only' ? 'It can only learn hauling.' : a.intelligence ? `Its trainable intelligence is ${lower(a.intelligence)}, so ${trained.length ? 'it can learn: ' + trained.join(', ').toLowerCase() : 'it can be trained'}.` : '';
    const html = `
<h1>${esc(a.name)} in RimWorld: taming, stats & uses</h1>
<p class="lead">${a.description ? esc(a.description) : ''}</p>
<h2 id="taming">Can you tame ${esc(a.name)}?</h2>
<p>${esc(tameText)} ${esc(intelText)}</p>
${stat([['Wildness', a.wildness != null ? fmt(a.wildness) : null], ['Taming', wildLabel(a.wildness)], ['Min. handling skill', a.minHandling], ['Trainability', a.intelligence], ['Market value', a.marketValue != null ? fmt(a.marketValue) + ' silver' : null]])}
${a.manhunterWhenAttacked != null || a.manhunterWhenTaming != null ? `<p>Chance to go manhunter when attacked: <strong>${a.manhunterWhenAttacked != null ? pct(a.manhunterWhenAttacked) : 'n/a'}</strong>; when a taming attempt fails: <strong>${a.manhunterWhenTaming != null ? pct(a.manhunterWhenTaming) : 'n/a'}</strong>.</p>` : ''}
${trained.length ? `<h3>Trainable skills</h3><p>${trained.map(t => `<span class="chip">${esc(t)}</span>`).join(' ')}</p>` : ''}
<h2 id="stats">Stats</h2>
${stat([['Combat power', a.combatPower], ['Move speed', a.moveSpeed != null ? fmt(a.moveSpeed) + ' c/s' : null], ['Body size', a.bodySize != null ? fmt(a.bodySize) : null], ['Health scale', a.healthScale != null ? fmt(a.healthScale) : null], ['Average DPS', a.dps != null ? fmt(a.dps) : null], ['Carrying capacity', a.carrying != null ? fmt(a.carrying) : null], ['Pack capacity', a.packCapacity != null ? fmt(a.packCapacity) : null], ['Riding speed', a.ridingSpeed != null ? fmt(a.ridingSpeed) : null]])}
<div class="table-wrap"><table><tbody>
${[['Diet', (a.diet || []).join(', ')], ['Predator', a.predator == null ? '' : a.predator ? 'Yes' : 'No'], ['Food needed', a.hunger != null ? fmt(a.hunger) + ' nutrition per day' : ''], ['Comfortable temperature', a.minTemp != null && a.maxTemp != null ? `${fmt(a.minTemp)} to ${fmt(a.maxTemp)} °C` : ''], ['Lifespan', a.lifespan != null ? fmt(a.lifespan) + ' years' : ''], ['Pregnancy', a.gestationDays != null ? fmt(a.gestationDays) + ' days' : ''], ['Offspring per birth', a.offspring != null ? fmt(a.offspring) : ''], ['Armor (sharp / blunt / heat)', a.armorSharp != null ? `${fmt(a.armorSharp)}% / ${fmt(a.armorBlunt)}% / ${fmt(a.armorHeat)}%` : ''], ['Toxic resistance', a.toxicResistance != null ? pct(a.toxicResistance) : '']].filter(r => r[1]).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
</tbody></table></div>
${prods.length ? `<h2 id="products">What ${esc(a.name)} gives you</h2><div class="table-wrap"><table><thead><tr><th>Product</th><th>Amount</th></tr></thead><tbody>${prods.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>` : ''}
${a.biomes && a.biomes.length ? `<h2 id="where">Where to find ${esc(a.name)}</h2><p>Wild ${esc(lower(a.name))} spawn in these biomes: ${a.biomes.map(b => `<span class="chip">${esc(b)}</span>`).join(' ')}</p>` : ''}
${same.length ? `<h2 id="similar">Similar animals</h2><p>${same.map(x => `<a href="${aUrl(x)}">${esc(x.name)}</a>`).join(', ')}</p>` : ''}
<p><a class="btn" href="/rimworld/animals/">Browse all RimWorld animals</a></p>
${attribution}`;
    const qa = [[`Can you tame a ${lower(a.name)} in RimWorld?`, a.wildness === 0 ? `${a.name} is a domestic animal with wildness 0; it is usually obtained from traders or comes with the colony.` : `Yes. Its wildness is ${fmt(a.wildness)}${a.minHandling != null ? ` and the minimum handling skill to train it is ${fmt(a.minHandling)}` : ''}.`]];
    if (a.intelligence) qa.push([`What can a ${lower(a.name)} be trained to do?`, a.intelligence === 'None' ? `Nothing; its trainable intelligence is none.` : trained.length ? `It can be trained for: ${trained.join(', ').toLowerCase()}.` : `Its trainable intelligence is ${lower(a.intelligence)}.`]);
    const desc = `${a.name} in RimWorld: wildness ${a.wildness != null ? fmt(a.wildness) : 'n/a'}, ${a.intelligence ? lower(a.intelligence) + ' trainability, ' : ''}${prods.length ? prods.slice(0, 2).map(p => lower(p[0])).join(' and ') + ', ' : ''}combat power ${a.combatPower ?? 'n/a'}, biomes and taming tips.`;
    write(`rimworld/animals/${slugify(a.name)}/index.html`, T.wrap(site, { title: `${a.name} in RimWorld – taming, stats & uses`, description: desc.slice(0, 200), url: aUrl(a), jsonld: faqLd(qa) }, html, { crumbs: [...crumbs, { label: 'Animals', url: '/rimworld/animals/' }] }));
    urls.push(aUrl(a));
  }
  if (animals.length) {
    const list = `<h1>RimWorld animals (${animals.length}): taming, wildness & uses</h1>
<p class="lead">Every animal with wildness, trainability, combat power and the resources it provides. Click one for full taming and biome details.</p>
<input class="searchbox" id="q" placeholder="Search an animal, product or trait (e.g. wool, advanced, thrumbo)…" autocomplete="off">
<div class="table-wrap"><table id="pt"><thead><tr><th>Animal</th><th>Wildness</th><th>Training</th><th>Combat power</th><th>Value</th><th>Gives</th></tr></thead><tbody>
${animals.map(a => { const gives = [a.wool && a.wool.name, a.milk && a.milk.name, a.eggs && a.eggs.name].filter(Boolean); return `<tr data-s="${esc(lower([a.name, a.intelligence, gives.join(' '), (a.biomes || []).join(' '), (a.diet || []).join(' ')].join(' ')))}"><td><a href="${aUrl(a)}">${esc(a.name)}</a></td><td>${a.wildness != null ? fmt(a.wildness) : ''}</td><td>${esc(a.intelligence || '')}</td><td>${a.combatPower ?? ''}</td><td>${a.marketValue != null ? fmt(a.marketValue) : ''}</td><td><small>${esc(gives.join(', '))}</small></td></tr>`; }).join('\n')}
</tbody></table></div>
${filterScript}
${attribution}`;
    write('rimworld/animals/index.html', T.wrap(site, { title: `RimWorld animals list – all ${animals.length} animals with wildness & taming`, description: `Searchable list of all ${animals.length} RimWorld animals with wildness, trainability, combat power, market value and the wool, milk or meat they provide.` , url: '/rimworld/animals/' }, list, { crumbs }));
    urls.push('/rimworld/animals/');
    hubTools.push({ label: 'Animal database', url: '/rimworld/animals/', text: `Wildness, taming, products and biomes for ${animals.length} animals.` });
  }

  // ---------------- ORUŽJE ----------------
  const wUrl = w => `/rimworld/weapons/${slugify(w.name)}/`;
  for (const w of weapons) {
    const ranged = w.kind === 'ranged';
    const acc = w.accuracy;
    const same = weapons.filter(x => x.name !== w.name && x.kind === w.kind && x.class === w.class).slice(0, 10);
    const craft = w.cost && w.cost.length;
    const html = `
<h1>${esc(w.name)} in RimWorld: stats${craft ? ', cost' : ''} & how to get it</h1>
<p class="lead">${esc(w.description || '')}</p>
${ranged
  ? stat([['Damage', w.damage], ['Armor penetration', w.armorPen != null ? pct(w.armorPen / 100) : null], ['Range', w.range != null ? fmt(w.range) + ' tiles' : null], ['DPS (max)', w.dps != null ? fmt(w.dps) : null], ['Burst', w.burst], ['Cooldown', w.cooldown != null ? fmt(w.cooldown) + ' ticks' : null], ['Stopping power', w.stoppingPower != null ? fmt(w.stoppingPower) : null]])
  : stat([['Attacks', (w.attacks || []).length], ['Best hit', Math.max(...(w.attacks || [{ damage: 0 }]).map(x => x.damage)) + ' dmg'], ['Mass', w.mass != null ? fmt(w.mass) + ' kg' : null]])}
${ranged ? `<h2 id="stats">Stats</h2><div class="table-wrap"><table><tbody>
${[['Mode', w.mode], ['Damage type', w.damageType], ['Tech level', w.techLevel], ['Mass', w.mass != null ? fmt(w.mass) + ' kg' : ''], ['Market value', w.marketValue != null ? fmt(w.marketValue) + ' silver' : ''], ['Has quality', w.quality == null ? '' : w.quality ? 'Yes' : 'No']].filter(r => r[1]).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
</tbody></table></div>
${acc ? `<h3>Accuracy by distance</h3><div class="table-wrap"><table><thead><tr><th>Touch</th><th>Short</th><th>Medium</th><th>Long</th></tr></thead><tbody><tr><td>${fmt(acc.touch)}%</td><td>${fmt(acc.short)}%</td><td>${fmt(acc.medium)}%</td><td>${fmt(acc.long)}%</td></tr></tbody></table></div>` : ''}`
  : `<h2 id="attacks">Melee attacks</h2><div class="table-wrap"><table><thead><tr><th>Part</th><th>Type</th><th>Damage</th><th>Cooldown (s)</th><th>Armor pen.</th></tr></thead><tbody>${(w.attacks || []).map(x => `<tr><td>${esc(x.part || '')}</td><td>${esc(x.type || '')}</td><td>${fmt(x.damage)}</td><td>${fmt(x.cooldown)}</td><td>${x.ap != null ? fmt(x.ap) : ''}</td></tr>`).join('')}</tbody></table></div>
<p class="note">Melee pawns pick from the attacks above. The handle or stock attack is a weak fallback; the blade or point attacks are the real damage. Tech level: ${esc(w.techLevel || 'n/a')}.</p>`}
<h2 id="get">How to get ${esc(w.name)}</h2>
${craft ? `<p>You can craft it${w.research ? ` after researching <strong>${esc(w.research)}</strong>` : ''}${w.facilities && w.facilities.length ? ` at a ${esc(w.facilities.join(' or '))}` : ''}${w.craftingSkill ? ` with Crafting skill ${fmt(w.craftingSkill)}` : ''}.</p>
<div class="table-wrap"><table><thead><tr><th>Ingredient</th><th>Amount</th></tr></thead><tbody>${w.cost.map(c => `<tr><td>${esc(c.item)}</td><td>${fmt(c.amount)}</td></tr>`).join('')}</tbody></table></div>
${w.workToMake ? `<p>Work to make: <strong>${fmt(w.workToMake)}</strong> (higher means longer at the bench).</p>` : ''}`
  : `<p>The wiki lists no crafting recipe for ${esc(w.name)}. Weapons like this usually come from traders, raids, quests or loot.</p>`}
${same.length ? `<h2 id="similar">Other ${esc((w.class || '').toLowerCase())}</h2><p>${same.map(x => `<a href="${wUrl(x)}">${esc(x.name)}</a>`).join(', ')}</p>` : ''}
<p><a class="btn" href="/rimworld/weapons/">Compare all RimWorld weapons</a></p>
${attribution}`;
    const qa = [[`How do you get the ${w.name} in RimWorld?`, craft ? `Craft it${w.research ? ` after researching ${w.research}` : ''}${w.facilities && w.facilities.length ? ` at a ${w.facilities.join(' or ')}` : ''}. It costs ${w.cost.map(c => `${fmt(c.amount)} ${c.item}`).join(' and ')}.` : `It has no crafting recipe on the wiki; look for it from traders, raids and loot.`]];
    if (ranged && w.damage != null) qa.push([`How strong is the ${w.name}?`, `It deals ${fmt(w.damage)} damage per shot with ${fmt(w.armorPen ?? 0)}% armor penetration and a range of ${fmt(w.range ?? 0)} tiles.`]);
    write(`rimworld/weapons/${slugify(w.name)}/index.html`, T.wrap(site, { title: `${w.name} in RimWorld – stats${craft ? ', cost' : ''} & how to get it`, description: `${w.name} in RimWorld: ${ranged && w.damage != null ? `${fmt(w.damage)} damage, ${fmt(w.range ?? 0)} range, ` : ''}${craft ? `crafting cost (${w.cost.map(c => `${fmt(c.amount)} ${c.item}`).join(', ')}), ` : ''}research and where it comes from.`.slice(0, 200), url: wUrl(w), jsonld: faqLd(qa) }, html, { crumbs: [...crumbs, { label: 'Weapons', url: '/rimworld/weapons/' }] }));
    urls.push(wUrl(w));
  }
  if (weapons.length) {
    const list = `<h1>RimWorld weapons (${weapons.length}): damage, range & crafting cost</h1>
<p class="lead">All ranged and melee weapons with damage, range, DPS and tech level. Click a weapon for its recipe, research and accuracy.</p>
<input class="searchbox" id="q" placeholder="Search a weapon, tech level or class (e.g. rifle, spacer, melee)…" autocomplete="off">
<div class="table-wrap"><table id="pt"><thead><tr><th>Weapon</th><th>Type</th><th>Tech</th><th>Damage</th><th>Range</th><th>DPS</th><th>Research</th></tr></thead><tbody>
${weapons.map(w => `<tr data-s="${esc(lower([w.name, w.kind, w.mode, w.techLevel, w.class, w.research].join(' ')))}"><td><a href="${wUrl(w)}">${esc(w.name)}</a></td><td>${esc(w.kind === 'melee' ? 'Melee' : w.mode || 'Ranged')}</td><td>${esc(w.techLevel || '')}</td><td>${w.damage != null ? fmt(w.damage) : (w.attacks ? fmt(Math.max(...w.attacks.map(x => x.damage))) : '')}</td><td>${w.range != null ? fmt(w.range) : ''}</td><td>${w.dps != null ? fmt(w.dps) : ''}</td><td><small>${esc(w.research || '')}</small></td></tr>`).join('\n')}
</tbody></table></div>
${filterScript}
${attribution}`;
    write('rimworld/weapons/index.html', T.wrap(site, { title: `RimWorld weapons list – damage, range, DPS & cost (${weapons.length} weapons)`, description: `Searchable table of ${weapons.length} RimWorld weapons with damage, range, DPS, tech level, research and crafting cost for every gun and melee weapon.`, url: '/rimworld/weapons/' }, list, { crumbs }));
    urls.push('/rimworld/weapons/');
    hubTools.push({ label: 'Weapon database', url: '/rimworld/weapons/', text: `Damage, range, cost and research for ${weapons.length} weapons.` });
  }
  return { urls, hubTools };
};
