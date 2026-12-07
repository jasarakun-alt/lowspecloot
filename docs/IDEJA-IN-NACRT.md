# LowSpecLoot – ideja, raziskava in načrt

*Pripravljeno 7. 12. 2026. Ime LowSpecLoot (LootRadar je bil zaseden). lowspecloot.com je bila 7. 12. prosta – še ni kupljena.*

**Stanje 7. 12. 2026:** stran živa na https://jasarakun-alt.github.io/lowspecloot/ · 15 člankov · sledilnik brezplačnih iger (EN + SL) · PC tier · Discord obvestila pripravljena (manjka webhook) · AdSense še ne (pogoj: lastna domena).

## 1. Ideja v enem stavku

Angleška igričarska stran, ki **namesto splošnih novic gradi orodja**: živi sledilnik brezplačnih iger (Epic, Steam, GOG, Prime, itch …), PC orodja („kakšne nastavitve zmore moj PC") in kratki, pošteni vodiči za velike izide (GTA VI na PC, Fable, Metro 2039 …). Zaslužek: oglasi (najprej Google AdSense).

## 2. Zakaj tako (kaj je pokazala raziskava)

| Ugotovitev | Posledica za nas |
|---|---|
| Slovenski promet prinaša zelo malo: ocenjeno ~0,5–2 $ na 1000 ogledov (ocena, ni uradnega podatka); ZDA/VB okoli 5–12 $ | Stran je v **angleščini**; slovenski del kasneje kot dodatek |
| V Sloveniji ni močnega modernega igričarskega bloga (Slo-Tech ~440 tisoč obiskov/mesec je forum, Joker usiha) | Slovenski del je dobra *blagovna znamka*, ne glavni vir denarja |
| Googlovi AI povzetki (AI Overviews) jemljejo promet splošnim vodičem in novicam | Gradimo **orodja in podatke**, ki jih AI ne nadomesti, ter ljudi, ki se vračajo |
| Brezplačne igre: Epic je v 2025 podelil 100 iger in zabeležil 662 mio prevzemov | Veliko povpraševanja, uporabniki se **vračajo vsak teden** |
| GTA VI je izšel 19. 11. 2026 na konzolah, datum za PC še ni znan | Dolgoročno iskanje „GTA 6 PC" – stran že čaka |
| Veliki portali (IGN, GameRant) ne delajo interaktivnih orodij | Naša prednost: hitro kodiranje orodij z AI |

*Opomba: številke so iz javnih virov in ocen (Similarweb, oglaševalski blogi). Pred večjo odločitvijo preveri sam.*

## 3. Vsebinski stebri

1. **Sledilnik brezplačnih iger** (`/free-games/`) – samodejno osvežen večkrat na dan. Vsak teden kratek članek „Free games this week" (enostavno, ponavljajoče, dobro za Reddit/Discord).
2. **PC zmogljivost** – orodje PC tier + članki tipa „best settings for [igra] on low-end PC", „can my PC run [igra]".
3. **Veliki izidi** – ena stran na igro (datum izida, zahteve, PC novice), sprotno posodabljanje.
4. **Kasneje:** kalkulator/orodje za eno priljubljeno igro (test), slovenski razdelek „Brezplačne igre ta teden".

## 4. Zaslužek – realna pričakovanja

| Faza | Obiski/mesec | Oglasna mreža | Ocena zaslužka/mesec* |
|---|---|---|---|
| Začetek (0–3 mes.) | < 1.000 | AdSense (ko odobrijo) | 0–5 € |
| Rast (3–9 mes.) | 1.000–20.000 | AdSense → **Journey by Mediavine** (od 1.000 sej/mesec) | 5–100 € |
| Uspeh (9–18 mes.) | 50.000+ | Mediavine (od 50.000 sej) ali Raptive | 200–600 €+ |

*Ocena za pretežno ameriški/britanski promet pri ~4–10 € na 1000 ogledov. Ni zagotovljeno – odvisno od prometa in držav obiskovalcev.

Drugi viri (kasneje): partnerske povezave (trgovine s ključi iger, strojna oprema), Discord/e-novice s sponzorji.

## 5. Pravila in obveznosti (EU)

- **Soglasje za piškotke:** Google za obiskovalce iz EU zahteva certificiran CMP (IAB TCF). Najlažje: brezplačno orodje **„Zasebnost in sporočila" (Privacy & messaging)** v AdSense – vklopiš sporočilo za „Evropske predpise".
- **ads.txt** – generator ga ustvari sam, ko v `site.json` vpišeš AdSense ID.
- **Politika zasebnosti** – predloga je v `content/pages/privacy.md` (vpiši ime in kraj; naj jo nekdo preveri).
- **Davki:** dohodek iz AdSense je treba prijaviti. Za študenta pride v poštev študentski s.p. (normiranec) ali prijava kot drugi dohodek – **pred prvim izplačilom vprašaj FURS ali računovodjo**. Raziskava ni našla uradnih navodil FURS posebej za AdSense.
- **Pogoj za AdSense:** starost 18+, lastna domena, dovolj izvirne vsebine (cilj: vsaj 15–20 kakovostnih člankov pred prijavo), strani O nas / Kontakt / Zasebnost.

## 6. Pridobivanje obiskovalcev

- **SEO:** dolgi rep („free games epic this week", „best settings fable low end pc", „gta 6 pc release date").
- **Reddit:** r/FreeGameFindings, r/pcgaming, r/lowendgaming – deli koristne stvari, ne oglašuj.
- **Discord bot / e-novice:** obvestilo, ko je nova brezplačna igra (ljudje se vračajo).
- **Kratki videi (TikTok/YouTube Shorts):** „3 brezplačne igre ta teden" – 30 sekund, vsak četrtek.
- Ne kupuj prometa in ne klikaj lastnih oglasov (AdSense za to zapre račun).

## 7. Načrt 90 dni

| Teden | Naloga |
|---|---|
| 1 | Izberi ime, kupi domeno, objavi stran (Cloudflare Pages – brezplačno), Google Search Console |
| 1–2 | Samodejno osveževanje sledilnika (GitHub Actions vsake 3 ure) |
| 2–6 | 2–3 članki na teden → skupaj 15–20; vsak četrtek „Free games this week" |
| 4 | Discord strežnik + bot za obvestila; prvi Reddit/TikTok objave |
| 6–8 | Prijava v AdSense, vklop soglasja (CMP), vpis ID-jev v `site.json` |
| 8–12 | Strani za velike izide 2027 (Metro 2039 – 4. 2., Fable – 23. 2.), orodje za eno igro |
| 12 | Pregled: promet, države, prihodki → odločitev o slovenskem razdelku in Journey by Mediavine |

## 8. Tveganja

- AI povzetki v Googlu zmanjšajo promet → zato orodja, Discord, e-novice.
- AdSense zavrne „premalo vsebine" → najprej 15+ dobrih člankov.
- Napačni podatki v sledilniku → vir je samodejen, na strani je opozorilo; občasno preveri.
- Blagovne znamke iger: ne uporabljaj logotipov iger v svojem logotipu; slike iger samo iz uradnih trgovin.

## Viri raziskave (izbor)

- Google: zahteva za certificiran CMP – https://support.google.com/adsense/answer/13554116
- Journey by Mediavine (1.000 sej) – https://www.productiveblogging.com/everything-you-need-to-know-about-journey-by-mediavine/
- Raptive znižal prag – https://www.searchenginejournal.com/raptive-drops-traffic-requirement-by-75-to-25000-views/558780/
- Slo-Tech promet – https://www.similarweb.com/website/slo-tech.com/
- Epic 2025 statistika – https://insider-gaming.com/epic-games-store-give-away-662-million-games/
- GTA VI PC – https://www.thegamer.com/gta-6-pc-port-confirmed/
- Študentski s.p. – https://data.si/blog/studentski-s-p-2/
- Izkušnja spletne igre z AdSense (opozorilo o zaprtju računa) – https://dev.to/yitao/post-mortem-how-my-web-game-hit-130k-mau-with-0-marketing-and-survived-an-adsense-ban-883
