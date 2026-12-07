// Pravila križanja v Palworldu – deluje v Node (build) in v brskalniku (kalkulator).
// child rank = floor((A + B + 1) / 2); izbere se "eligible" pal z najbližjim rangom; pri izenačenju nižja številka v Paldecku.
// Posebne kombinacije (podvrste, Celesdir …) imajo prednost; nekatere pale dobiš samo iz dveh istih staršev.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PalBreeding = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const indexKey = no => { const m = String(no).match(/^(\d+)(B?)/); return m ? +m[1] * 2 + (m[2] ? 1 : 0) : 9999; };

  function create(pals, rules) {
    const byName = new Map(pals.map(p => [p.name, p]));
    const blocked = new Set([...(rules.sameSpecies || []), ...rules.special.map(s => s.child), ...(rules.genderDependent || []).flatMap(g => g.results.map(r => r.child))]);
    const eligible = pals.filter(p => p.eligibleChild && !blocked.has(p.name)).sort((a, b) => a.breedingRank - b.breedingRank || indexKey(a.no) - indexKey(b.no));
    const key = (a, b) => [a, b].sort().join('+');
    const special = new Map();
    for (const s of rules.special) special.set(key(s.parents[0], s.parents[1]), [{ child: s.child }]);
    for (const g of rules.genderDependent || []) special.set(key(g.parents[0], g.parents[1]), g.results);

    function nearest(rank) {
      // binarno iskanje + preverjanje sosedov
      let lo = 0, hi = eligible.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (eligible[mid].breedingRank < rank) lo = mid + 1; else hi = mid; }
      let best = null;
      for (let i = Math.max(0, lo - 3); i <= Math.min(eligible.length - 1, lo + 3); i++) {
        const p = eligible[i], d = Math.abs(p.breedingRank - rank);
        if (!best || d < best.d || (d === best.d && indexKey(p.no) < indexKey(best.p.no))) best = { p, d };
      }
      return best && best.p;
    }

    // Vrne seznam možnih rezultatov [{child, when?}]
    function child(a, b) {
      if (a === b) return [{ child: a }];
      const s = special.get(key(a, b));
      if (s) return s;
      const A = byName.get(a), B = byName.get(b);
      if (!A || !B) return [];
      const r = Math.floor((A.breedingRank + B.breedingRank + 1) / 2);
      const n = nearest(r);
      return n ? [{ child: n.name }] : [];
    }

    // Vsi pari staršev za vsakega otroka (enkrat izračunano)
    let cache = null;
    function allParents() {
      if (cache) return cache;
      cache = new Map();
      const names = pals.map(p => p.name);
      for (let i = 0; i < names.length; i++) for (let j = i; j < names.length; j++) {
        for (const res of child(names[i], names[j])) {
          if (!cache.has(res.child)) cache.set(res.child, []);
          cache.get(res.child).push({ a: names[i], b: names[j], when: res.when });
        }
      }
      return cache;
    }
    const parentsOf = name => allParents().get(name) || [];
    return { child, parentsOf, byName, eligible };
  }
  return { create, indexKey };
});
