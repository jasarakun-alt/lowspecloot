// Strani za Baldur's Gate 3, ustvarjene iz data/baldurs-gate-3/{weapons,armour}.json
// (vir: BG3 Wiki, CC BY-SA 4.0). Brez slik – samo podatki in lastno besedilo.
'use strict';

const RARITIES = ['common', 'uncommon', 'rare', 'very rare', 'legendary', 'story'];
const RCOLOR = { common: '#cfd3e6', uncommon: '#6fd26f', rare: '#5aa9ff', 'very rare': '#b57bff', legendary: '#ffb347', story: '#ff8a8a' };
const KIND_ICON = { Helmet: '🪖', Boots: '🥾', Gloves: '🧤', Cloak: '🧥', Amulet: '📿', Ring: '💍', Shield: '🛡️', 'Light armour': '🥋', 'Medium armour': '🦺', 'Heavy armour': '🛡️', Clothing: '👕' };

module.exports = function ({ site, game, data, T, write, esc, slugify }) {
  const weapons = (data.weapons || []).map(x => ({ ...x, section: 'weapons' }));
  const armour = (data.armour || []).map(x => ({ ...x, section: 'armour' }));
  if (!weapons.length || !armour.length) return { hubTools: [], urls: [] };
  const fetched = esc(((data.source && data.source.fetched) || '').slice(0, 10));
  const attribution = `<p class="note">Item data adapted from the <a href="https://bg3.wiki" rel="noopener">BG3 Wiki</a> (community-maintained, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a>; this page is shared under the same license). Locations and stats can change with patches; last data check: ${fetched}. Baldur's Gate 3 is a trademark of Larian Studios; this site is not affiliated with Larian.</p>`;
  const pageable = r => r.where.length || (r.effects && r.effects.length) || (r.passives && r.passives.length);
  const urlOf = r => `/baldurs-gate-3/${r.section}/${slugify(r.name)}/`;
  const link = r => `<a href="${urlOf(r)}">${esc(r.name)}</a>`;
  const badge = r => `<span class="el" style="background:${RCOLOR[r.rarity]}">${esc(r.rarity)}</span>`;
  const noun = r => { const l = (r.section === 'weapons' ? r.type.replace(/s$/, '') : r.slot).toLowerCase(); return /^(gloves|boots)$/.test(l) ? `pair of ${l}` : l; };
  const label = r => r.section === 'weapons' ? r.type : r.slot;
  const rIdx = r => RARITIES.indexOf(r.rarity);
  const urls = [];

  // enolični slugi znotraj sklopa
  const used = new Map();
  for (const r of [...weapons, ...armour]) { const k = urlOf(r); if (used.has(k)) r.name = `${r.name} (${r.type})`; used.set(k, 1); }
  const pages = [...weapons, ...armour].filter(pageable);
  const bySection = { weapons: pages.filter(r => r.section === 'weapons'), armour: pages.filter(r => r.section === 'armour') };

  const whereHtml = r => r.where.length ? `<ul>${r.where.map(w => `<li>${w.text.split('\n').map(esc).join('<br>')}${w.location ? ` <span class="note">(map area: ${esc(w.location)})</span>` : ''}</li>`).join('')}</ul>` : '<p>The wiki lists no fixed source for this item.</p>';
  const first = r => (r.where[0] ? r.where[0].text.split('\n')[0] : '').replace(/\.$/, '');

  for (const r of pages) {
    const isW = r.section === 'weapons';
    const stats = [];
    stats.push(['Rarity', r.rarity], ['Type', label(r)]);
    if (r.enchantment) stats.push(['Enchantment', r.enchantment]);
    if (isW) {
      if (r.damage) stats.push(['Damage', `${r.damage} ${r.damageType}`.trim()]);
      if (r.versatileDamage) stats.push(['Two-handed', r.versatileDamage]);
      if (r.extraDamage) stats.push(['Bonus damage', r.extraDamage]);
      if (r.range) stats.push(['Range', `${r.range} m`]);
      if (r.handedness) stats.push(['Grip', r.handedness]);
    } else {
      if (r.armourClass) stats.push(['Armour Class', r.armourClass]);
      if (r.acBonus) stats.push(['AC bonus', r.acBonus]);
      if (r.proficiency) stats.push(['Proficiency', r.proficiency]);
      if (r.stealthDisadvantage) stats.push(['Stealth', 'disadvantage']);
    }
    if (r.weight != null) stats.push(['Weight', `${r.weight} kg`]);
    if (r.price != null) stats.push(['Base price', `${r.price} gp`]);
    const props = isW && r.properties.length ? r.properties.concat(r.ranged ? ['ranged'] : []) : [];
    const summary = isW
      ? `${r.name} is a ${r.rarity} ${noun(r)}${r.damage ? ` dealing ${r.damage} ${r.damageType.toLowerCase()} damage` : ''}.`
      : `${r.name} is a ${r.rarity} ${noun(r)}${r.proficiency ? ` (${r.proficiency.toLowerCase()})` : ''}.`;
    const related = [...pages.filter(x => x !== r && x.section === r.section && label(x) === label(r))]
      .sort((a, b) => rIdx(b) - rIdx(a) || a.name.localeCompare(b.name)).slice(0, 8);
    const nearby = r.where.find(w => w.location) ? pages.filter(x => x !== r && x.where.some(w => w.location && w.location === r.where.find(q => q.location).location)).slice(0, 8) : [];
    const html = `
<h1>${esc(r.name)} – how to get it & what it does</h1>
<p class="lead">${esc(summary)} ${r.where.length ? `You can get it: ${esc(first(r))}.` : ''}</p>
<p>${badge(r)} <span class="note">${KIND_ICON[r.slot] || (isW ? '⚔️' : '')} ${esc(label(r))}</span></p>
<h2 id="where-to-find">Where to find ${esc(r.name)}</h2>
${whereHtml(r)}
<h2 id="stats">Stats</h2>
<div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
${props.length ? `<p>Properties: ${props.map(p => `<span class="pill">${esc(p)}</span>`).join(' ')}</p>` : ''}
${r.effects && r.effects.length ? `<h2 id="effects">Effects</h2><ul>${r.effects.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
${r.passives && r.passives.length ? `<h2 id="passives">Passives</h2><p>${r.passives.map(esc).join(' · ')}</p>` : ''}
${isW && r.actions.length ? `<h2 id="actions">Weapon actions</h2><p>${r.actions.map(esc).join(' · ')}</p>` : ''}
${r.description ? `<h2 id="about">In short</h2><p>${esc(r.description)}</p>` : ''}
${related.length ? `<h2 id="related">Similar ${esc(label(r).toLowerCase())}</h2><div class="table-wrap"><table><thead><tr><th>Item</th><th>Rarity</th><th>Where</th></tr></thead><tbody>${related.map(x => `<tr class="combo"><td>${link(x)}</td><td>${badge(x)}</td><td><small>${esc(first(x).slice(0, 90))}</small></td></tr>`).join('')}</tbody></table></div>` : ''}
${nearby.length ? `<h2 id="same-area">Also found around ${esc(r.where.find(w => w.location).location)}</h2><p>${nearby.map(link).join(' · ')}</p>` : ''}
<p><a class="btn" href="/baldurs-gate-3/${r.section}/">Browse all ${isW ? 'weapons' : 'armour & accessories'}</a></p>
${attribution}`;
    const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `Where do you get ${r.name} in Baldur's Gate 3?`, acceptedAnswer: { '@type': 'Answer', text: r.where.length ? r.where.map(w => w.text.replace(/\n/g, ' ')).join(' Alternatively: ').slice(0, 600) : `${r.name} has no fixed source listed.` } }] };
    const verb = isW ? 'stats' : 'effects';
    write(`baldurs-gate-3/${r.section}/${slugify(r.name)}/index.html`, T.wrap(site, {
      title: `How to get ${r.name} in Baldur's Gate 3 (${verb} & location)`,
      description: `${r.name}: ${r.rarity} ${noun(r)} in BG3. ${r.where.length ? first(r) + '. ' : ''}${isW && r.damage ? r.damage + ' ' + r.damageType.toLowerCase() + ' damage. ' : ''}Stats, effects and similar items.`.replace(/\s+/g, ' ').slice(0, 158),
      url: urlOf(r), jsonld: faq
    }, html, { crumbs: [{ label: "Baldur's Gate 3", url: '/baldurs-gate-3/' }, { label: isW ? 'Weapons' : 'Armour & accessories', url: `/baldurs-gate-3/${r.section}/` }] }));
    urls.push(urlOf(r));
  }

  // ---------- indeksa ----------
  const index = (section, title, h1, lead, filters) => {
    const rows = bySection[section].slice().sort((a, b) => rIdx(b) - rIdx(a) || a.name.localeCompare(b.name));
    const html = `<h1>${h1} (${rows.length})</h1>
<p class="lead">${lead}</p>
<input class="searchbox" id="q" placeholder="Search by name, type or location (e.g. ring, Act 1, Nautiloid)…" autocomplete="off">
<div class="tool-bar" id="rf"><button class="chip on" data-v="">All rarities</button>${RARITIES.map(x => `<button class="chip" data-v="${x}">${x}</button>`).join('')}</div>
<div class="tool-bar" id="tf"><button class="chip on" data-v="">All types</button>${filters.map(x => `<button class="chip" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
<div class="table-wrap"><table id="pt"><thead><tr><th>Item</th><th>Type</th><th>Rarity</th><th>${section === 'weapons' ? 'Damage' : 'AC / effect'}</th><th>How to get</th></tr></thead><tbody>
${rows.map(r => `<tr data-s="${esc((r.name + ' ' + label(r) + ' ' + r.rarity + ' ' + r.where.map(w => w.text + ' ' + w.location).join(' ')).toLowerCase().replace(/\n/g, ' '))}" data-r="${r.rarity}" data-t="${esc(label(r))}"><td>${link(r)}</td><td>${esc(label(r))}</td><td>${badge(r)}</td><td><small>${esc(section === 'weapons' ? `${r.damage} ${r.damageType}` : (r.armourClass ? 'AC ' + r.armourClass : (r.effects && r.effects[0]) || (r.passives && r.passives[0]) || '').slice(0, 60))}</small></td><td><small>${esc(first(r).slice(0, 110))}</small></td></tr>`).join('\n')}
</tbody></table></div>
<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];let r='',t='';const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(x=>{x.hidden=!((!v||x.dataset.s.includes(v))&&(!r||x.dataset.r===r)&&(!t||x.dataset.t===t))})};q.oninput=f;for(const [id,set] of [['rf',v=>r=v],['tf',v=>t=v]])document.getElementById(id).onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;set(b.dataset.v);document.querySelectorAll('#'+id+' .chip').forEach(c=>c.classList.toggle('on',c===b));f()}})()</script>
${attribution}`;
    write(`baldurs-gate-3/${section}/index.html`, T.wrap(site, { title, description: `${lead.replace(/<[^>]+>/g, '')}`.slice(0, 158), url: `/baldurs-gate-3/${section}/` }, html, { crumbs: [{ label: "Baldur's Gate 3", url: '/baldurs-gate-3/' }] }));
    urls.push(`/baldurs-gate-3/${section}/`);
  };
  const types = s => [...new Set(bySection[s].map(label))].sort();
  index('weapons', `Baldur's Gate 3 weapons list – all ${bySection.weapons.length} weapons & locations`, "Baldur's Gate 3 weapons", 'Every obtainable weapon in BG3 with damage, rarity and where to find it. Search by name, weapon type or location.', types('weapons'));
  index('armour', `Baldur's Gate 3 armour, rings & amulets list – ${bySection.armour.length} items & locations`, "Baldur's Gate 3 armour &amp; accessories", 'Every armour piece, helmet, ring, amulet, cloak, glove and boot in BG3 with rarity and where to find it. Search by name, slot or location.', types('armour'));

  // ---------- redke predmete ----------
  const rare = (rar, slug, title, h1, intro) => {
    const rows = pages.filter(r => r.rarity === rar).sort((a, b) => a.section.localeCompare(b.section) || label(a).localeCompare(label(b)) || a.name.localeCompare(b.name));
    if (rows.length < 5) return;
    const html = `<h1>${h1} (${rows.length})</h1><p class="lead">${intro}</p>
<div class="table-wrap"><table><thead><tr><th>Item</th><th>Type</th><th>How to get</th></tr></thead><tbody>
${rows.map(r => `<tr class="combo"><td>${link(r)}</td><td>${esc(label(r))}</td><td><small>${esc(first(r).slice(0, 140))}</small></td></tr>`).join('\n')}</tbody></table></div>
<p>Looking for something specific? Use the searchable <a href="/baldurs-gate-3/weapons/">weapon list</a> or <a href="/baldurs-gate-3/armour/">armour and accessories list</a>.</p>${attribution}`;
    write(`baldurs-gate-3/${slug}/index.html`, T.wrap(site, { title, description: intro.replace(/<[^>]+>/g, '').slice(0, 158), url: `/baldurs-gate-3/${slug}/` }, html, { crumbs: [{ label: "Baldur's Gate 3", url: '/baldurs-gate-3/' }] }));
    urls.push(`/baldurs-gate-3/${slug}/`);
  };
  rare('legendary', 'legendary-items', "All legendary items in Baldur's Gate 3 & where to get them", "Baldur's Gate 3 legendary items", 'Every legendary weapon, armour piece and accessory in BG3 with the quick answer to where it comes from.');
  rare('very rare', 'very-rare-items', "All very rare items in Baldur's Gate 3 & where to find them", "Baldur's Gate 3 very rare items", 'Every very rare weapon, armour piece and accessory in BG3, grouped by type, with where to get each one.');

  return {
    urls,
    hubTools: [
      { label: '⚔️ Weapons list', url: '/baldurs-gate-3/weapons/', text: `${bySection.weapons.length} weapons with damage and locations` },
      { label: '🛡️ Armour & accessories', url: '/baldurs-gate-3/armour/', text: `${bySection.armour.length} items: rings, amulets, cloaks and more` },
      { label: '🏆 Legendary items', url: '/baldurs-gate-3/legendary-items/', text: 'Where to get every legendary item' }
    ]
  };
};
