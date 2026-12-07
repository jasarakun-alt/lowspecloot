#!/usr/bin/env node
// Pošlje obvestilo na Discord kanal za nove brezplačne igre (zadnje 3 ure).
// Potrebuje okoljsko spremenljivko DISCORD_WEBHOOK_URL (Discord: Nastavitve kanala → Integracije → Webhooki).
// Brez nje se tiho preskoči. Teče v GitHub Actions takoj po fetch-free-games.js.
'use strict';
const fs = require('fs');
const path = require('path');
const hook = process.env.DISCORD_WEBHOOK_URL;
const site = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site.json'), 'utf8'));
if (!hook) { console.log('ℹ DISCORD_WEBHOOK_URL ni nastavljen – preskočeno'); process.exit(0); }
const WINDOW_H = Number(process.env.NOTIFY_WINDOW_HOURS || 3);
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'free-games.json'), 'utf8'));
const now = Date.now();
const fresh = data.games.filter(g => g.status === 'active' && g.start && now - new Date(g.start) < WINDOW_H * 36e5 && now >= new Date(g.start));
(async () => {
  if (!fresh.length) return console.log('ℹ ni novih iger za obvestilo');
  const embeds = fresh.slice(0, 10).map(g => ({
    title: `🎁 FREE: ${g.title}`, url: g.url, color: 0x7cf29a,
    description: `${g.source}${g.worth ? ` · normally ${g.worth}` : ''}${g.end ? `\nEnds <t:${Math.floor(new Date(g.end) / 1000)}:R>` : ''}`,
    image: g.image ? { url: g.image } : undefined
  }));
  const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: site.name, content: `New free games · all of them: ${site.url}/free-games/`, embeds }) });
  console.log(r.ok ? `✔ poslano ${embeds.length} obvestil` : `⚠ Discord HTTP ${r.status}`);
})();
