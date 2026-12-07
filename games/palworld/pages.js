// Strani za Palworld, ustvarjene iz podatkov data/palworld/*.json (vir: Palworld Wiki, CC BY-SA 4.0).
'use strict';
const fs = require('fs');
const path = require('path');
const Breeding = require('./breeding.js');

const EL_COLORS = { Neutral: '#d6c7b0', Fire: '#ff7a59', Water: '#4fc3f7', Grass: '#8bd16a', Electric: '#ffd54f', Ice: '#a5e8ff', Ground: '#c99a5b', Dark: '#b388ff', Dragon: '#9fa8ff' };
const WORK_ICON = { Kindling: '🔥', Watering: '💧', Planting: '🌱', 'Generating Electricity': '⚡', Handiwork: '🔨', Gathering: '🍃', Lumbering: '🪓', Mining: '⛏️', 'Medicine Production': '💊', Cooling: '❄️', Transporting: '📦', Farming: '🐑' };

module.exports = function ({ site, game, data, T, write, esc, slugify, root, out }) {
  const pals = data.pals || [], rules = data['breeding-rules'];
  if (!pals.length || !rules) return { hubTools: [], urls: [] };
  const B = Breeding.create(pals, rules);
  const slug = n => slugify(n);
  const url = n => `/palworld/pals/${slug(n)}/`;
  const link = n => `<a href="${url(n)}">${esc(n)}</a>`;
  const ava = p => `<span class="pal-ava" style="background:${EL_COLORS[p.elements[0]] || '#888'}">${esc(p.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase())}</span>`;
  const els = p => p.elements.map(e => `<span class="el el-${esc(e)}">${esc(e)}</span>`).join('');
  const work = p => Object.entries(p.work).sort((a, b) => b[1] - a[1]).map(([w, l]) => `${WORK_ICON[w] || ''} ${esc(w)} ${l}`).join(' · ');
  const attribution = `<p class="note">${game.attribution} Breeding results follow the game's breeding-rank rules; special combinations are listed on the wiki's Breeding page. Last data check: ${esc((data.source && data.source.fetched || '').slice(0, 10))}.</p>`;
  const urls = [];
  const sameOnly = new Set(rules.sameSpecies);
  const specialChild = new Map(rules.special.map(s => [s.child, s.parents]));

  // javni podatki za kalkulator
  fs.mkdirSync(path.join(out, 'data/palworld'), { recursive: true });
  fs.writeFileSync(path.join(out, 'data/palworld/pals.json'), JSON.stringify(pals.map(p => ({ name: p.name, no: p.no, breedingRank: p.breedingRank, eligibleChild: p.eligibleChild, elements: p.elements }))));
  fs.writeFileSync(path.join(out, 'data/palworld/breeding-rules.json'), JSON.stringify(rules));
  fs.mkdirSync(path.join(out, 'js'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'breeding.js'), path.join(out, 'js/pal-breeding.js'));

  // ---------- stran za vsakega pala ----------
  for (const p of pals) {
    const parents = B.parentsOf(p.name).filter(x => x.a !== x.b || x.a !== p.name);
    let how; const sortedFor = new Map();
    if (sameOnly.has(p.name)) how = `<p><strong>${esc(p.name)} can only be bred from two ${esc(p.name)} parents.</strong> No other combination produces it, so you need to catch two first.</p>`;
    else if (specialChild.has(p.name)) { const [a, b] = specialChild.get(p.name); how = `<p><strong>${esc(p.name)} has one special combination:</strong></p><p class="combo">${link(a)} + ${link(b)} = <strong>${esc(p.name)}</strong></p><p>It does not come out of the normal breeding-rank system, so this pair (or two ${esc(p.name)}) is the only way.</p>`; }
    else if (!parents.length) how = `<p>${esc(p.name)} cannot be produced by breeding other Pals. Breed two ${esc(p.name)} together, or catch it.</p>`;
    else {
      // najprej pari z navadnimi pali (brez podvrst) z nizkimi številkami v Paldecku = zgodnji del igre
      const hard = n => sameOnly.has(n) || specialChild.has(n) || /\bB$/.test(B.byName.get(n).no) ? 1 : 0;
      const cost = x => (hard(x.a) + hard(x.b)) * 1000 + Breeding.indexKey(B.byName.get(x.a).no) + Breeding.indexKey(B.byName.get(x.b).no);
      const sorted = parents.slice().sort((x, y) => cost(x) - cost(y)); sortedFor.set(p.name, sorted);
      how = `<p>There are <strong>${parents.length}</strong> parent combinations that give ${esc(p.name)}. These use early-game Pals first (lowest Paldeck numbers, no subspecies):</p>
<div class="table-wrap"><table><thead><tr><th>Parent 1</th><th></th><th>Parent 2</th></tr></thead><tbody>${sorted.slice(0, 24).map(x => `<tr class="combo"><td>${link(x.a)}</td><td>+</td><td>${link(x.b)}${x.when ? ` <small>(${esc(x.when)})</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
${parents.length > 24 ? `<p><a class="btn ghost" href="/palworld/breeding-calculator/?child=${encodeURIComponent(p.name)}">See all ${parents.length} combinations →</a></p>` : ''}`;
    }
    // kaj nastane, če ga križaš z drugimi (združeno po otroku)
    const results = new Map();
    for (const q of pals) for (const r of B.child(p.name, q.name)) { if (!results.has(r.child)) results.set(r.child, []); results.get(r.child).push(q.name + (r.when ? ` (${r.when})` : '')); }
    const resRows = [...results.entries()].filter(([c]) => c !== p.name).sort((a, b) => B.byName.get(a[0]).breedingRank - B.byName.get(b[0]).breedingRank);
    const workRows = Object.entries(p.work).sort((a, b) => b[1] - a[1]);
    const s = p.stats || {};
    const html = `
<div class="pal-head">${ava(p)}<div><h1>${esc(p.name)}: breeding combos, stats & work</h1><div>${els(p)} <span class="note">Paldeck #${esc(p.no)}</span></div></div></div>
<p class="lead">${esc(p.name)} is a ${p.elements.join('/')} Pal${p.size ? ` (size ${esc(p.size)})` : ''}${p.partnerSkill ? ` with the partner skill <strong>${esc(p.partnerSkill)}</strong>` : ''}. ${workRows.length ? `It is best at ${workRows.slice(0, 2).map(([w, l]) => `${w.toLowerCase()} (level ${l})`).join(' and ')}.` : ''} Its breeding rank is ${p.breedingRank} (lower ranks are rarer and harder to breed).</p>
<h2 id="how-to-breed">How to breed ${esc(p.name)}</h2>
${how}
<h2 id="stats">Stats</h2>
<div class="stats">${[['HP', s.hp], ['Attack', s.attack], ['Defense', s.defense], ['Work speed', s.workSpeed], ['Stamina', s.stamina], ['Run speed', s.runSpeed], ['Breeding rank', p.breedingRank], ['Sell price', p.sellPrice], ['Food', p.hunger]].filter(x => x[1] != null && !Number.isNaN(x[1])).map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${k}</span></div>`).join('')}</div>
${workRows.length ? `<h2 id="work">Work suitability</h2><div class="table-wrap"><table><thead><tr><th>Job</th><th>Level</th></tr></thead><tbody>${workRows.map(([w, l]) => `<tr><td>${WORK_ICON[w] || ''} <a href="/palworld/best-pals-for-work/#${slugify(w)}">${esc(w)}</a></td><td>${'★'.repeat(l)} ${l}</td></tr>`).join('')}</tbody></table></div>` : ''}
<h2 id="breeding-results">What ${esc(p.name)} breeds into</h2>
<p>Breed ${esc(p.name)} with the Pals on the right to get the Pal on the left.</p>
<div class="table-wrap"><table><thead><tr><th>Result</th><th>Partner</th></tr></thead><tbody>${resRows.map(([c, partners]) => `<tr class="combo"><td>${link(c)}</td><td>${partners.slice(0, 8).map(n => link(n.replace(/ \(.*\)$/, '')) + (/\(/.test(n) ? ` <small>${esc(n.match(/\(.*\)/)[0])}</small>` : '')).join(', ')}${partners.length > 8 ? ` <small>+${partners.length - 8} more</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
<p><a class="btn" href="/palworld/breeding-calculator/?a=${encodeURIComponent(p.name)}">Open ${esc(p.name)} in the breeding calculator</a></p>
${attribution}`;
    const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: `How do you breed ${p.name} in Palworld?`, acceptedAnswer: { '@type': 'Answer', text: sameOnly.has(p.name) ? `${p.name} can only be bred from two ${p.name}.` : specialChild.has(p.name) ? `Breed ${specialChild.get(p.name).join(' and ')}.` : parents.length ? `For example ${(sortedFor.get(p.name) || parents).slice(0, 3).map(x => `${x.a} + ${x.b}`).join(', ')}. There are ${parents.length} combinations in total.` : `Breed two ${p.name}.` } }] };
    write(`palworld/pals/${slug(p.name)}/index.html`, T.wrap(site, { title: `How to breed ${p.name} in Palworld – combos & stats`, description: `${p.name} breeding combos (${parents.length || 1} parent pairs), stats, work suitability and what it breeds into. Palworld ${p.elements.join('/')} Pal #${p.no}.`, url: url(p.name), jsonld: faq }, html, { crumbs: [{ label: 'Palworld', url: '/palworld/' }, { label: 'Pals', url: '/palworld/pals/' }] }));
    urls.push(url(p.name));
  }

  // ---------- baza palov ----------
  const allEls = [...new Set(pals.flatMap(p => p.elements))];
  const list = `<h1>Palworld Pal list (${pals.length} Pals)</h1>
<p class="lead">Every Pal with elements, best jobs and breeding rank. Click a Pal for all its breeding combinations.</p>
<input class="searchbox" id="q" placeholder="Search a Pal, element or job (e.g. mining, fire)…" autocomplete="off">
<div class="tool-bar" id="ef"><button class="chip on" data-e="">All</button>${allEls.map(e => `<button class="chip" data-e="${esc(e)}">${esc(e)}</button>`).join('')}</div>
<div class="table-wrap"><table id="pt"><thead><tr><th></th><th>#</th><th>Pal</th><th>Element</th><th>Work</th><th>Rank</th></tr></thead><tbody>
${pals.map(p => `<tr class="pal-row" data-s="${esc((p.name + ' ' + p.elements.join(' ') + ' ' + Object.keys(p.work).join(' ')).toLowerCase())}" data-e="${esc(p.elements.join(' '))}"><td>${ava(p)}</td><td>${esc(p.no)}</td><td>${link(p.name)}</td><td>${els(p)}</td><td><small>${work(p)}</small></td><td>${p.breedingRank}</td></tr>`).join('\n')}
</tbody></table></div>
<script>(()=>{const q=document.getElementById('q'),rows=[...document.querySelectorAll('#pt tbody tr')];let el='';const f=()=>{const v=q.value.toLowerCase().trim();rows.forEach(r=>{r.hidden=!((!v||r.dataset.s.includes(v))&&(!el||r.dataset.e.split(' ').includes(el)))})};q.oninput=f;document.getElementById('ef').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;el=b.dataset.e;document.querySelectorAll('#ef .chip').forEach(c=>c.classList.toggle('on',c===b));f()}})()</script>
${attribution}`;
  write('palworld/pals/index.html', T.wrap(site, { title: `Palworld Pal list – all ${pals.length} Pals with elements & work`, description: `Searchable list of all ${pals.length} Palworld Pals with elements, work suitability, breeding rank and links to every Pal's breeding combos.`, url: '/palworld/pals/' }, list, { crumbs: [{ label: 'Palworld', url: '/palworld/' }] }));
  urls.push('/palworld/pals/');

  // ---------- najboljši pali za vsako delo ----------
  const works = [...new Set(pals.flatMap(p => Object.keys(p.work)))].sort();
  const bw = `<h1>Best Pals for every base job in Palworld</h1>
<p class="lead">The highest-level Pals for each work type, so you can staff your base properly. Higher level = faster work and access to better production lines.</p>
<div class="tool-bar">${works.map(w => `<a class="chip" href="#${slugify(w)}">${WORK_ICON[w] || ''} ${esc(w)}</a>`).join('')}</div>
${works.map(w => { const top = pals.filter(p => p.work[w]).sort((a, b) => b.work[w] - a.work[w] || a.breedingRank - b.breedingRank); return `<h2 id="${slugify(w)}">${WORK_ICON[w] || ''} Best Pals for ${esc(w)}</h2><div class="table-wrap"><table><thead><tr><th>Pal</th><th>Level</th><th>Element</th><th>Also good at</th></tr></thead><tbody>${top.slice(0, 12).map(p => `<tr class="combo"><td>${link(p.name)}</td><td>${p.work[w]}</td><td>${els(p)}</td><td><small>${Object.entries(p.work).filter(([k]) => k !== w).map(([k, l]) => `${k} ${l}`).join(', ')}</small></td></tr>`).join('')}</tbody></table></div><p class="note">${top.length} Pals can do ${esc(w.toLowerCase())} in total.</p>`; }).join('\n')}
${attribution}`;
  write('palworld/best-pals-for-work/index.html', T.wrap(site, { title: 'Best Pals for each job in Palworld (mining, kindling, handiwork…)', description: 'The best Palworld Pals for every base job – mining, kindling, watering, handiwork, transporting and more – ranked by work level.', url: '/palworld/best-pals-for-work/' }, bw, { crumbs: [{ label: 'Palworld', url: '/palworld/' }] }));
  urls.push('/palworld/best-pals-for-work/');

  // ---------- kalkulator ----------
  const calc = `<h1>Palworld breeding calculator</h1>
<p class="lead">Pick two parents to see the child, or pick the Pal you want to see every way to breed it. Uses the current breeding ranks and all special combinations.</p>
<datalist id="pl">${pals.map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>
<div class="form"><h2 style="margin:0">Parents → child</h2>
<div class="calc"><label>Parent 1<input id="a" list="pl" placeholder="e.g. Lamball"></label><span class="plus">+</span><label>Parent 2<input id="b" list="pl" placeholder="e.g. Chikipi"></label></div>
<div id="res1" class="result" hidden></div></div>
<div class="form"><h2 style="margin:0">Child → all parent pairs</h2>
<label>Pal I want<input id="c" list="pl" placeholder="e.g. Anubis"></label>
<label>Only pairs that include (optional)<input id="must" list="pl" placeholder="a Pal you already have"></label>
<div id="res2"></div></div>
<script src="/js/pal-breeding.js"></script>
<script>(async()=>{
const [pals,rules]=await Promise.all([fetch('/data/palworld/pals.json').then(r=>r.json()),fetch('/data/palworld/breeding-rules.json').then(r=>r.json())]);
const B=PalBreeding.create(pals,rules),$=id=>document.getElementById(id),names=new Set(pals.map(p=>p.name));
const slug=n=>n.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const L=n=>'<a href="/palworld/pals/'+slug(n)+'/">'+n+'</a>';
const one=()=>{const a=$('a').value.trim(),b=$('b').value.trim(),r=$('res1');if(!names.has(a)||!names.has(b)){r.hidden=true;return}
const res=B.child(a,b);r.hidden=false;r.innerHTML='<span class="pill">Result</span>'+res.map(x=>'<h2>'+L(x.child)+'</h2>'+(x.when?'<p>if '+x.when+'</p>':'')).join('');sync()};
const two=()=>{const c=$('c').value.trim(),m=$('must').value.trim(),o=$('res2');if(!names.has(c)){o.innerHTML='';return}
let ps=B.parentsOf(c).filter(x=>!(x.a===c&&x.b===c));if(names.has(m))ps=ps.filter(x=>x.a===m||x.b===m);
o.innerHTML='<p><strong>'+ps.length+'</strong> combinations for '+L(c)+(names.has(m)?' with '+L(m):'')+'</p>'+(ps.length?'<div class="table-wrap"><table><tbody>'+ps.slice(0,400).map(x=>'<tr class="combo"><td>'+L(x.a)+'</td><td>+</td><td>'+L(x.b)+(x.when?' <small>('+x.when+')</small>':'')+'</td></tr>').join('')+'</tbody></table></div>':'<p>Only two '+c+' parents can produce it.</p>');sync()};
const sync=()=>{const u=new URLSearchParams();['a','b','c','must'].forEach(k=>{const v=$(k).value.trim();if(v)u.set(k==='c'?'child':k,v)});history.replaceState(null,'',u.toString()?'?'+u:location.pathname)};
const qs=new URLSearchParams(location.search);$('a').value=qs.get('a')||'';$('b').value=qs.get('b')||'';$('c').value=qs.get('child')||'';$('must').value=qs.get('must')||'';
['a','b'].forEach(k=>$(k).addEventListener('input',one));['c','must'].forEach(k=>$(k).addEventListener('input',two));one();two();
})()</script>
<h2>How Palworld breeding works</h2>
<p>Every Pal has a hidden <strong>breeding rank</strong>. The child's rank is the average of both parents' ranks (rounded), and you get the Pal whose rank is closest. Pals with the same distance are decided by the lower Paldeck number. Some Pals – mostly subspecies such as Lux, Cryst, Ignis or Noct variants – only come from one specific pair, and a few legendaries can only be bred from two of their own kind. Read our full <a href="/palworld/how-breeding-works/">breeding guide</a>.</p>
${attribution}`;
  write('palworld/breeding-calculator/index.html', T.wrap(site, { title: 'Palworld Breeding Calculator – parents, child & all combos', description: 'Free Palworld breeding calculator: pick two parents to see the child or pick a Pal to get every parent combination. Updated with current breeding ranks.', url: '/palworld/breeding-calculator/' }, calc, { crumbs: [{ label: 'Palworld', url: '/palworld/' }] }));
  urls.push('/palworld/breeding-calculator/');

  return {
    urls,
    hubTools: [
      { label: '🧬 Breeding calculator', url: '/palworld/breeding-calculator/', text: 'Parents → child, or every way to breed a Pal' },
      { label: '📖 All Pals', url: '/palworld/pals/', text: `${pals.length} Pals with combos, stats and work` },
      { label: '⛏️ Best Pals for each job', url: '/palworld/best-pals-for-work/', text: 'Mining, kindling, handiwork and more' }
    ]
  };
};
