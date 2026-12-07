'use strict';
// Skupni HTTP pomočnik za zbiralnike: vljuden User-Agent, ponovitve, premor med zahtevki.
const UA = 'Mozilla/5.0 (compatible; LowSpecLoot-data-bot/1.0; +https://github.com/jasarakun-alt/lowspecloot)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
      if (r.status === 429 || r.status >= 500) throw new Error(`HTTP ${r.status}`);
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} ${url}`), { fatal: true });
      return r;
    } catch (e) {
      if (e.fatal || i >= tries) throw e;
      await sleep(1500 * i);
    }
  }
}
const getJSON = async url => (await get(url)).json();
module.exports = { get, getJSON, sleep, UA };
