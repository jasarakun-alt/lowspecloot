// Strani za Fields of Mistria iz data/fields-of-mistria/*.json (vir: Fields of Mistria Wiki, CC BY-SA 4.0).
'use strict';

const SEASON_ICON = { Spring: '🌸', Summer: '☀️', Fall: '🍂', Winter: '❄️' };
const SEASON_ORDER = ['Spring', 'Summer', 'Fall', 'Winter'];
const SEASON_DAYS = 28;

module.exports = function ({ site, game, data, T, write, esc, slugify }) {
  const villagers = data.villagers || [], crops = data.crops || [], fish = data.fish || [];
  if (!villagers.length || !crops.length || !fish.length) return { hubTools: [], urls: [] };
  const urls = [];
  const G = '/fields-of-mistria';
  const cropSet = new Map(crops.map(c => [c.name, c]));
  const fishSet = new Map(fish.map(f => [f.name, f]));
  const url = (kind, n) => `${G}/${kind}/${slugify(n)}/`;
  const itemLink = n => cropSet.has(n) ? `<a href="${url('crops', n)}">${esc(n)}</a>` : fishSet.has(n) ? `<a href="${url('fish', n)}">${esc(n)}</a>` : esc(n);
  const seasonBadges = s => (s.length === 4 ? ['All seasons'] : s).map(x => `<span class="pill">${SEASON_ICON[x] || '🌍'} ${esc(x)}</span>`).join(' ');
  const attribution = `<p class="note">Data from the <a href="https://fieldsofmistria.wiki.gg" rel="noopener">Fields of Mistria Wiki</a>, licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license noopener">CC BY-SA 4.0</a>; our reformatted data is shared under the same license. Fields of Mistria is a trademark of NPC Studio; this site is not affiliated with the game's developer or publisher. Game data can change with updates (last check: ${esc((data.source && data.source.fetched || '').slice(0, 10))}).</p>`;
  const crumbs = extra => [{ label: 'Fields of Mistria', url: G + '/' }, ...extra];
  const searchScript = (inputId, tableId, chipsId) => `<script>(()=>{const q=document.getElementById('${inputId}'),rows=[...document.querySelectorAll('#${tableId} tbody tr')];let f='';const run=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!((!v||r.dataset.s.includes(v))&&(!f||r.dataset.f.split(' ').includes(f)))})};q.oninput=run;const c=document.getElementById('${chipsId}');if(c)c.onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;f=b.dataset.f;c.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));run()}})()</script>`;
  const chips = (id, arr) => `<div class="tool-bar" id="${id}"><button class="chip on" data-f="">All</button>${arr.map(x => `<button class="chip" data-f="${esc(slugify(x))}">${esc(x)}</button>`).join('')}</div>`;
  const faq = qa => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const join = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  // Tesserae (t) = valuta igre
  const gold = n => n == null ? '–' : `${n.toLocaleString('en-US')}t`;

  // ===================== VILLAGERS =====================
  const lovedBy = new Map(); // item -> villagers that love it
  for (const v of villagers) for (const i of v.loves) { if (!lovedBy.has(i)) lovedBy.set(i, []); lovedBy.get(i).push(v.name); }
  const giftTable = (title, items, hint) => items.length ? `<h3>${title}</h3>${hint ? `<p>${hint}</p>` : ''}<ul>${items.map(i => `<li>${itemLink(i)}</li>`).join('')}</ul>` : '';
  for (const v of villagers) {
    const bday = /^(Spring|Summer|Fall|Winter) \d+$/.test(v.birthday) ? v.birthday : '';
    const best = v.loves.slice(0, 3);
    const html = `
<h1>${esc(v.name)} gifts & birthday in Fields of Mistria</h1>
<p class="lead">${esc(v.name)}${v.occupation ? ` (${esc(v.occupation)})` : ''} loves ${esc(join(v.loves.slice(0, 5)))}${v.loves.length > 5 ? ` and ${v.loves.length - 5} more gifts` : ''}.${bday ? ` Their birthday is on <strong>${esc(bday)}</strong>, the best day to hand over a loved gift.` : ''}</p>
<div class="stats">${[['Birthday', bday || 'Unknown'], ['Loved gifts', v.loves.length], ['Liked gifts', v.likes.length], ['Hated gifts', v.hates.length], ['Romanceable', v.romanceable ? 'Yes' : 'No']].map(([k, x]) => `<div class="stat"><b>${esc(x)}</b><span>${k}</span></div>`).join('')}</div>
<h2 id="loved">Loved gifts for ${esc(v.name)}</h2>
${giftTable('Loved (best reaction)', v.loves, 'Give one of these for the biggest friendship boost.')}
<h2 id="liked">Liked gifts</h2>
${giftTable('Liked (safe, good reaction)', v.likes)}
${v.hates.length ? `<h2 id="hated">Gifts ${esc(v.name)} hates</h2>${giftTable('Hated (avoid)', v.hates, 'These cost you friendship points. Do not give them.')}` : ''}
${v.dislikes.length ? `<p class="note">${esc(v.name)} also dislikes ${v.dislikes.length} other items (most bugs, trash and raw materials). Anything not listed above is neutral or disliked, so stick to the loved and liked lists.</p>` : ''}
<p><a class="btn" href="${G}/villagers/">All villagers and birthdays</a> <a class="btn ghost" href="${G}/birthdays/">Birthday calendar</a></p>
${attribution}`;
    write(`fields-of-mistria/villagers/${slugify(v.name)}/index.html`, T.wrap(site, {
      title: `${v.name} gifts: loved & liked items – Fields of Mistria`,
      description: `${v.name}'s loved, liked and hated gifts in Fields of Mistria${bday ? `, plus birthday (${bday})` : ''}. Best gifts: ${best.join(', ')}.`.slice(0, 200),
      url: url('villagers', v.name),
      jsonld: faq([[`What does ${v.name} love in Fields of Mistria?`, `${v.name} loves ${v.loves.join(', ')}.`], ...(bday ? [[`When is ${v.name}'s birthday in Fields of Mistria?`, `${v.name}'s birthday is ${bday}.`]] : [])])
    }, html, { crumbs: crumbs([{ label: 'Villagers', url: G + '/villagers/' }]) }));
    urls.push(url('villagers', v.name));
  }

  const bdOrder = v => { const m = v.birthday.match(/^(\w+) (\d+)$/); return m ? SEASON_ORDER.indexOf(m[1]) * 100 + +m[2] : 9999; };
  const withBday = villagers.filter(v => bdOrder(v) < 9999).sort((a, b) => bdOrder(a) - bdOrder(b));
  const vlist = `<h1>Fields of Mistria villagers: gifts & birthdays</h1>
<p class="lead">${villagers.length} villagers with their birthdays, romance status and loved gifts. Click a name for the full loved, liked and hated lists.</p>
<input class="searchbox" id="q" placeholder="Search a villager or a gift (e.g. Reina, honey)…" autocomplete="off">
${chips('vf', ['Romanceable'])}
<div class="table-wrap"><table id="vt"><thead><tr><th>Villager</th><th>Birthday</th><th>Role</th><th>Top loved gifts</th></tr></thead><tbody>
${villagers.map(v => `<tr data-s="${esc((v.name + ' ' + v.occupation + ' ' + v.loves.join(' ')).toLowerCase())}" data-f="${v.romanceable ? 'romanceable' : ''}"><td><a href="${url('villagers', v.name)}">${esc(v.name)}</a>${v.romanceable ? ' 💗' : ''}</td><td>${esc(v.birthday)}</td><td><small>${esc(v.occupation)}</small></td><td><small>${esc(v.loves.slice(0, 4).join(', '))}</small></td></tr>`).join('\n')}
</tbody></table></div>
${searchScript('q', 'vt', 'vf')}
<p>See also the <a href="${G}/birthdays/">birthday calendar</a> so you never miss a gift day.</p>
${attribution}`;
  write('fields-of-mistria/villagers/index.html', T.wrap(site, { title: `Fields of Mistria villagers: gifts, birthdays & romance list`, description: `All ${villagers.length} Fields of Mistria villagers with birthdays, loved gifts and romance options. Searchable gift guide.`, url: G + '/villagers/' }, vlist, { crumbs: crumbs([]) }));
  urls.push(G + '/villagers/');

  const cal = `<h1>Fields of Mistria birthday calendar</h1>
<p class="lead">Every villager birthday by season. A loved gift on a birthday is worth far more than a normal gift, so plan ahead.</p>
${SEASON_ORDER.map(s => { const list = withBday.filter(v => v.birthday.startsWith(s + ' ')); return list.length ? `<h2 id="${slugify(s)}">${SEASON_ICON[s]} ${s} birthdays</h2><div class="table-wrap"><table><thead><tr><th>Date</th><th>Villager</th><th>Good gifts</th></tr></thead><tbody>${list.map(v => `<tr><td>${esc(v.birthday)}</td><td><a href="${url('villagers', v.name)}">${esc(v.name)}</a></td><td><small>${esc(v.loves.slice(0, 3).join(', '))}</small></td></tr>`).join('')}</tbody></table></div>` : ''; }).join('\n')}
${attribution}`;
  write('fields-of-mistria/birthdays/index.html', T.wrap(site, { title: 'Fields of Mistria birthdays – full calendar by season', description: 'Fields of Mistria birthday calendar: every villager birthday for Spring, Summer, Fall and Winter with quick gift ideas.', url: G + '/birthdays/' }, cal, { crumbs: crumbs([]) }));
  urls.push(G + '/birthdays/');

  // ===================== CROPS =====================
  const perf = c => {
    const grow = c.growthDays, reg = c.regrowDays;
    if (!c.sellPrice || c.seedPrice == null) return null;
    const harvests = reg ? 1 + Math.floor((SEASON_DAYS - grow) / reg) : Math.floor(SEASON_DAYS / grow);
    return { harvests, profit: harvests * c.sellPrice - (reg ? c.seedPrice : harvests * c.seedPrice), perDay: Math.round((harvests * c.sellPrice - (reg ? c.seedPrice : harvests * c.seedPrice)) / SEASON_DAYS) };
  };
  for (const c of crops) {
    const p = perf(c);
    const same = crops.filter(x => x.name !== c.name && x.seasons.some(s => c.seasons.includes(s)) && perf(x)).sort((a, b) => perf(b).perDay - perf(a).perDay).slice(0, 5);
    const rec = villagers.filter(v => v.loves.includes(c.name) || v.likes.includes(c.name));
    const html = `
<h1>${esc(c.name)} in Fields of Mistria: growth time, price & season</h1>
<p class="lead">${esc(c.name)} grows in ${esc(c.seasons.length === 4 ? 'every season' : join(c.seasons.map(s => s.toLowerCase())))} and takes <strong>${c.growthDays} days</strong> to mature${c.regrowDays ? `, then regrows every ${c.regrowDays} days` : ' (single harvest)'}. It sells for ${gold(c.sellPrice)}.</p>
<p>${seasonBadges(c.seasons)}</p>
<div class="stats">${[['Season', c.seasons.length === 4 ? 'All' : c.seasons.join(', ')], ['Growth time', c.growthDays + ' days'], ['Regrow', c.regrowDays ? c.regrowDays + ' days' : 'None'], ['Sell price', gold(c.sellPrice)], ['Seed', c.seed], ['Seed price', c.seedPrice != null ? gold(c.seedPrice) : 'Not sold'], ['Museum set', c.museumSet || '–']].map(([k, x]) => `<div class="stat"><b>${esc(x)}</b><span>${k}</span></div>`).join('')}</div>
${c.description ? `<p>${esc(c.description)}</p>` : ''}
${c.seedPrice != null ? `<h2 id="where">Where to buy ${esc(c.seed)}</h2><p>${esc(c.seed)} is sold at the <strong>${esc(c.seedShop)}</strong> for ${gold(c.seedPrice)}. Some seeds also come from other sources, see the wiki page for the full list.</p>` : `<h2 id="where">Where to get ${esc(c.seed)}</h2><p>This one is not sold in the standard shops. It is usually found by foraging or as a drop, so check the wiki page for details.</p>`}
${p ? `<h2 id="profit">Is ${esc(c.name)} worth planting?</h2>
<p>Planting on day 1 of a ${SEASON_DAYS}-day season, ${esc(c.name)} gives roughly <strong>${p.harvests} harvest${p.harvests > 1 ? 's' : ''}</strong>, about <strong>${gold(p.profit)}</strong> profit per tile (about ${gold(p.perDay)} per day) at normal quality. This is a simple estimate that ignores quality bonuses, watering gaps and the cost of replanting in other seasons.</p>
${same.length ? `<h3>Other ${c.seasons.length === 4 ? '' : esc(c.seasons[0].toLowerCase()) + ' '}crops to compare</h3><ul>${same.map(x => `<li><a href="${url('crops', x.name)}">${esc(x.name)}</a>: ${gold(perf(x).perDay)} per day (${x.growthDays} days${x.regrowDays ? ', regrows' : ''})</li>`).join('')}</ul>` : ''}` : ''}
${rec.length ? `<h2 id="gifts">Villagers who like ${esc(c.name)}</h2><p>${rec.map(v => `<a href="${url('villagers', v.name)}">${esc(v.name)}</a> (${v.loves.includes(c.name) ? 'loves' : 'likes'})`).join(', ')}.</p>` : ''}
<p><a class="btn" href="${G}/crops/">All crops</a></p>
${attribution}`;
    write(`fields-of-mistria/crops/${slugify(c.name)}/index.html`, T.wrap(site, {
      title: `${c.name} – growth time, season & sell price | Fields of Mistria`,
      description: `${c.name} in Fields of Mistria: grows in ${c.seasons.length === 4 ? 'all seasons' : c.seasons.join('/')}, ${c.growthDays} days to grow${c.regrowDays ? `, regrows every ${c.regrowDays} days` : ''}, sells for ${c.sellPrice != null ? c.sellPrice + 't' : '?'}.`,
      url: url('crops', c.name),
      jsonld: faq([[`How long does ${c.name} take to grow in Fields of Mistria?`, `${c.name} takes ${c.growthDays} days to grow${c.regrowDays ? ` and regrows every ${c.regrowDays} days` : ''}.`], [`What season does ${c.name} grow in?`, `${c.name} grows in ${c.seasons.join(', ')}.`]])
    }, html, { crumbs: crumbs([{ label: 'Crops', url: G + '/crops/' }]) }));
    urls.push(url('crops', c.name));
  }
  const clist = `<h1>Fields of Mistria crops: growth time, seasons & sell prices</h1>
<p class="lead">All ${crops.length} crops and forageable plants with season, days to grow, regrow time and sell price. Estimated profit assumes planting on day 1 of a ${SEASON_DAYS}-day season.</p>
<input class="searchbox" id="q" placeholder="Search crops…" autocomplete="off">
${chips('cf', SEASON_ORDER)}
<div class="table-wrap"><table id="ct"><thead><tr><th>Crop</th><th>Season</th><th>Grow</th><th>Regrow</th><th>Sells</th><th>Seed</th><th>Profit/day*</th></tr></thead><tbody>
${crops.slice().sort((a, b) => ((perf(b) || {}).perDay ?? -1) - ((perf(a) || {}).perDay ?? -1)).map(c => { const p = perf(c); return `<tr data-s="${esc((c.name + ' ' + c.seasons.join(' ')).toLowerCase())}" data-f="${c.seasons.map(slugify).join(' ')}"><td><a href="${url('crops', c.name)}">${esc(c.name)}</a></td><td>${c.seasons.length === 4 ? 'All' : esc(c.seasons.join(', '))}</td><td>${c.growthDays}d</td><td>${c.regrowDays ? c.regrowDays + 'd' : '–'}</td><td>${gold(c.sellPrice)}</td><td>${gold(c.seedPrice)}</td><td>${p ? gold(p.perDay) : '–'}</td></tr>`; }).join('\n')}
</tbody></table></div>
<p class="note">*Rough estimate at normal quality, sorted best first. Crops without a shop seed price (foraged plants) show a dash.</p>
${searchScript('q', 'ct', 'cf')}
${attribution}`;
  write('fields-of-mistria/crops/index.html', T.wrap(site, { title: `Fields of Mistria crops – seasons, growth days & prices`, description: `Every Fields of Mistria crop with season, growth time, regrow days, seed and sell price, ranked by estimated profit per day.`, url: G + '/crops/' }, clist, { crumbs: crumbs([]) }));
  urls.push(G + '/crops/');

  // ===================== FISH =====================
  for (const f of fish) {
    const how = [f.fishing ? 'fishing rod' : '', f.diving ? 'diving' : ''].filter(Boolean);
    const rel = fish.filter(x => x.name !== f.name && x.location === f.location && x.seasons.some(s => f.seasons.includes(s))).sort((a, b) => (b.sellPrice || 0) - (a.sellPrice || 0)).slice(0, 6);
    const rec = villagers.filter(v => v.loves.includes(f.name) || v.likes.includes(f.name));
    const seasonTxt = f.seasons.length === 4 ? 'all year' : f.seasons.length ? 'in ' + join(f.seasons.map(s => s.toLowerCase())) : 'during certain seasons';
    const html = `
<h1>How to catch ${esc(f.name)} in Fields of Mistria</h1>
<p class="lead">${esc(f.name)} is a ${esc(f.rarity.toLowerCase())} ${esc(f.size.toLowerCase())} fish found ${f.location ? `in the <strong>${esc(f.location.toLowerCase())}</strong> ` : ''}${seasonTxt}${f.sellPrice != null ? ` and sells for ${gold(f.sellPrice)}` : ''}.</p>
<p>${seasonBadges(f.seasons)}</p>
<div class="stats">${[['Location', f.location || '–'], ['Rarity', f.rarity || '–'], ['Size', f.size || '–'], ['Weather', f.weather || '–'], ['Sell price', gold(f.sellPrice)], ['Method', how.length ? how.join(' or ') : 'Fish trap / special']].map(([k, x]) => `<div class="stat"><b>${esc(x)}</b><span>${k}</span></div>`).join('')}</div>
${f.description ? `<p>${esc(f.description)}</p>` : ''}
<h2 id="how">How to get ${esc(f.name)}</h2>
<p>${f.location === 'Fish Trap' ? `${esc(f.name)} is not caught with a rod. It turns up in a Fish Trap, so set traps and check them regularly.` : `Fish at the ${esc((f.location || 'right').toLowerCase())} during ${f.seasons.length === 4 ? 'any season' : esc(join(f.seasons))}${f.weather && !/^any/i.test(f.weather) ? `, and wait for ${esc(f.weather.toLowerCase())}` : ''}. ${f.diving && f.fishing ? 'You can also find it while diving.' : f.diving ? 'It can be collected while diving.' : ''}`}</p>
${rel.length ? `<h2 id="related">Other fish in the same place and season</h2><ul>${rel.map(x => `<li><a href="${url('fish', x.name)}">${esc(x.name)}</a> (${esc(x.rarity.toLowerCase())}, ${gold(x.sellPrice)})</li>`).join('')}</ul>` : ''}
${rec.length ? `<h2 id="gifts">Villagers who like ${esc(f.name)}</h2><p>${rec.map(v => `<a href="${url('villagers', v.name)}">${esc(v.name)}</a> (${v.loves.includes(f.name) ? 'loves' : 'likes'})`).join(', ')}.</p>` : ''}
<p><a class="btn" href="${G}/fish/">All fish</a></p>
${attribution}`;
    write(`fields-of-mistria/fish/${slugify(f.name)}/index.html`, T.wrap(site, {
      title: `How to catch ${f.name} – location, season & price | Fields of Mistria`,
      description: `${f.name} in Fields of Mistria: ${f.rarity.toLowerCase()} ${f.size.toLowerCase()} fish, ${f.location ? f.location.toLowerCase() + ', ' : ''}${f.seasons.length === 4 ? 'all seasons' : f.seasons.join('/')}, sells for ${f.sellPrice != null ? f.sellPrice + 't' : '?'}.`.slice(0, 200),
      url: url('fish', f.name),
      jsonld: faq([[`Where do you catch ${f.name} in Fields of Mistria?`, `${f.name} is found ${f.location ? 'in the ' + f.location.toLowerCase() + ' ' : ''}${seasonTxt}.`]])
    }, html, { crumbs: crumbs([{ label: 'Fish', url: G + '/fish/' }]) }));
    urls.push(url('fish', f.name));
  }
  const locs = [...new Set(fish.map(f => f.location).filter(Boolean))].sort();
  const flist = `<h1>Fields of Mistria fish list: locations, seasons & prices</h1>
<p class="lead">All ${fish.length} fish with where and when to catch them and what they sell for. Filter by location or search by name.</p>
<input class="searchbox" id="q" placeholder="Search fish…" autocomplete="off">
${chips('ff', locs)}
<div class="table-wrap"><table id="ft"><thead><tr><th>Fish</th><th>Location</th><th>Season</th><th>Rarity</th><th>Sells</th></tr></thead><tbody>
${fish.slice().sort((a, b) => (b.sellPrice || 0) - (a.sellPrice || 0)).map(f => `<tr data-s="${esc((f.name + ' ' + f.location + ' ' + f.seasons.join(' ')).toLowerCase())}" data-f="${esc(slugify(f.location))}"><td><a href="${url('fish', f.name)}">${esc(f.name)}</a></td><td>${esc(f.location)}</td><td>${f.seasons.length === 4 ? 'All' : esc(f.seasons.join(', ')) || '–'}</td><td>${esc(f.rarity)}</td><td>${gold(f.sellPrice)}</td></tr>`).join('\n')}
</tbody></table></div>
${searchScript('q', 'ft', 'ff')}
${attribution}`;
  write('fields-of-mistria/fish/index.html', T.wrap(site, { title: `Fields of Mistria fish list – locations, seasons & prices`, description: `Complete Fields of Mistria fish list with location, season, rarity and sell price. Search and filter every fish.`, url: G + '/fish/' }, flist, { crumbs: crumbs([]) }));
  urls.push(G + '/fish/');

  return {
    urls,
    hubTools: [
      { label: '🎁 Villager gifts', url: G + '/villagers/', text: `${villagers.length} villagers: loved gifts and birthdays` },
      { label: '🎂 Birthday calendar', url: G + '/birthdays/', text: 'Never miss a birthday gift' },
      { label: '🌾 Crops', url: G + '/crops/', text: `${crops.length} crops: seasons, growth days, profit` },
      { label: '🎣 Fish list', url: G + '/fish/', text: `${fish.length} fish: location, season, price` }
    ]
  };
};
