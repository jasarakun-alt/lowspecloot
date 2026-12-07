'use strict';
// Skupni HTTP pomočnik za zbiralnike.
// - vljuden User-Agent, ponovitve, premor med zahtevki na isti strežnik
// - SPOŠTUJE robots.txt (RFC 9309): pred vsakim zahtevkom preveri pravila strežnika in zavrne prepovedane naslove.
//   Skupine "User-agent: *" se združijo, velja najdaljše ujemanje (Allow zmaga pri enaki dolžini).
const UA_TOKEN = 'LowSpecLoot-data-bot';
const UA = `Mozilla/5.0 (compatible; ${UA_TOKEN}/1.0; +https://github.com/jasarakun-alt/lowspecloot)`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIN_GAP_MS = Number(process.env.SCRAPE_GAP_MS || 700); // največ ~1,4 zahtevka/s na strežnik

const robotsCache = new Map();
const lastHit = new Map();

function parseRobots(txt) {
  const groups = []; let cur = null, lastWasUA = false;
  for (let line of txt.split(/\r?\n/)) {
    line = line.replace(/#.*/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (!lastWasUA) { cur = { ua: [], rules: [] }; groups.push(cur); } cur.ua.push(v.toLowerCase()); lastWasUA = true; }
    else { if ((k === 'allow' || k === 'disallow') && cur) cur.rules.push({ allow: k === 'allow', path: v }); lastWasUA = false; }
  }
  const me = UA_TOKEN.toLowerCase();
  const specific = groups.filter(g => g.ua.some(u => u !== '*' && me.includes(u)));
  const chosen = specific.length ? specific : groups.filter(g => g.ua.includes('*'));
  return chosen.flatMap(g => g.rules).filter(r => r.path);
}
function isAllowed(rules, pathAndQuery) {
  let best = null;
  for (const r of rules) {
    const re = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(pathAndQuery) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return !best || best.allow;
}
async function robotsFor(origin) {
  if (robotsCache.has(origin)) return robotsCache.get(origin);
  let rules = [];
  try {
    const r = await fetch(origin + '/robots.txt', { headers: { 'User-Agent': UA } });
    if (r.ok) rules = parseRobots(await r.text());
    // 4xx = ni pravil (RFC 9309 dovoli dostop); 5xx/omrežna napaka = previdno, vse prepovedano
    else if (r.status >= 500) rules = [{ allow: false, path: '/' }];
  } catch { rules = [{ allow: false, path: '/' }]; }
  robotsCache.set(origin, rules);
  return rules;
}
async function assertAllowed(url) {
  const u = new URL(url);
  const rules = await robotsFor(u.origin);
  if (!isAllowed(rules, u.pathname + u.search)) {
    throw Object.assign(new Error(`robots.txt prepoveduje: ${u.origin}${u.pathname}${u.search.slice(0, 60)} – uporabi dovoljene strani (npr. /wiki/Članek)`), { fatal: true, robots: true });
  }
}

async function get(url, tries = 3, accept = 'application/json') {
  await assertAllowed(url);
  const host = new URL(url).host;
  const wait = (lastHit.get(host) || 0) + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  for (let i = 1; ; i++) {
    lastHit.set(host, Date.now());
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': accept } });
      if (r.status === 429 || r.status >= 500) throw new Error(`HTTP ${r.status}`);
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} ${url}`), { fatal: true });
      return r;
    } catch (e) {
      if (e.fatal || i >= tries) throw e;
      await sleep(2000 * i);
    }
  }
}
const getJSON = async url => (await get(url)).json();
const getText = async url => (await get(url, 3, 'text/html')).text();

// Prebere ID revizije iz navadne strani članka (MediaWiki ga vstavi v RLCONF), brez API-ja.
function revisionFromHtml(html) {
  const id = html.match(/"wgRevisionId":(\d+)/), ts = html.match(/"wgPageName":"([^"]+)"/);
  return id ? { revid: +id[1], page: ts ? ts[1] : null } : null;
}

module.exports = { get, getJSON, getText, sleep, UA, assertAllowed, isAllowed, parseRobots, revisionFromHtml };
