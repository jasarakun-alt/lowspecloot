#!/usr/bin/env node
// Zbere aktualne brezplačne igre in jih zapiše v public/data/free-games.json.
// Viri: Epic Games Store (javni promocijski JSON) + GamerPower API (Steam, GOG, Prime, Ubisoft, itch …).
// GamerPower zahteva navedbo vira – stran jo prikaže pod seznamom.
// Zaženi pred vsakim buildom (lokalno ali v GitHub Actions vsakih nekaj ur).
'use strict';
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'data', 'free-games.json');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; free-games-tracker/1.0)' };

async function getJSON(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${url} -> HTTP ${r.status}`);
  return r.json();
}

async function epic() {
  const j = await getJSON('https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US');
  const out = [];
  for (const e of j?.data?.Catalog?.searchStore?.elements || []) {
    const cur = e.promotions?.promotionalOffers?.[0]?.promotionalOffers?.[0];
    const next = e.promotions?.upcomingPromotionalOffers?.[0]?.promotionalOffers?.[0];
    const offer = cur || next;
    if (!offer || offer.discountSetting?.discountPercentage !== 0) continue; // samo 100 % popust
    const slug = e.catalogNs?.mappings?.[0]?.pageSlug || e.productSlug || e.urlSlug;
    const img = (e.keyImages || []).find(k => k.type === 'OfferImageWide') || (e.keyImages || [])[0];
    out.push({
      title: e.title, platform: 'epic', source: 'Epic Games Store',
      url: slug ? `https://store.epicgames.com/en-US/p/${slug}` : 'https://store.epicgames.com/en-US/free-games',
      image: img?.url || '', worth: e.price?.totalPrice?.fmtPrice?.originalPrice || '',
      start: offer.startDate, end: offer.endDate, status: cur ? 'active' : 'upcoming'
    });
  }
  return out;
}

const PLAT = [[/steam/, 'steam'], [/gog/, 'gog'], [/prime gaming|amazon/, 'prime'], [/ubisoft/, 'ubisoft'], [/itch\.io/, 'itch'], [/battle\.net/, 'battlenet'], [/ea app|origin/, 'ea'], [/xbox/, 'xbox'], [/playstation|ps[45]/, 'playstation'], [/\(indiegala\)|indiegala/, 'indiegala'], [/android|ios|\(mobile\)/, 'mobile'], [/vr|\(rift\)/, 'vr']];
async function gamerpower() {
  const j = await getJSON('https://www.gamerpower.com/api/giveaways?type=game&sort-by=date');
  return (Array.isArray(j) ? j : []).filter(g => !/epic/i.test(g.platforms)).map(g => {
    const p = (PLAT.find(([re]) => re.test((g.platforms + ' ' + g.title).toLowerCase())) || [, 'other'])[1];
    return {
      title: g.title.replace(/\s*\((Steam|GOG|Prime Gaming|Itch\.io|Ubisoft)\)\s*Giveaway$/i, '').replace(/\s+Giveaway$/i, '').replace(/\s*\((IndieGala|Stove|Rift|Mobile|Android|iOS)\)\s*$/i, ''),
      platform: p, source: g.platforms, url: g.open_giveaway_url || g.gamerpower_url,
      image: g.image || g.thumbnail, worth: g.worth !== 'N/A' ? g.worth : '',
      start: g.published_date ? new Date(g.published_date.replace(' ', 'T') + 'Z').toISOString() : null,
      end: g.end_date && g.end_date !== 'N/A' ? new Date(g.end_date.replace(' ', 'T') + 'Z').toISOString() : null,
      status: 'active'
    };
  });
}

(async () => {
  const results = await Promise.allSettled([epic(), gamerpower()]);
  const games = [];
  results.forEach((r, i) => r.status === 'fulfilled' ? games.push(...r.value) : console.warn(`⚠ vir ${i ? 'GamerPower' : 'Epic'} ni uspel:`, r.reason.message));
  if (!games.length && fs.existsSync(OUT)) { console.warn('⚠ ni podatkov – ohranjam prejšnjo datoteko'); return; }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString(), games }, null, 1));
  console.log(`✔ ${games.length} brezplačnih iger (${games.filter(g => g.platform === 'epic').length} Epic) -> public/data/free-games.json`);
})();
