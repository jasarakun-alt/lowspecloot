# LowSpecLoot – igričarska stran z oglasi

**Živa stran:** https://jasarakun-alt.github.io/lowspecloot/ (GitHub Pages, samodejno osveževanje vsake 3 ure)

Angleška stran z **vodiči za posamezne igre** (Palworld, Stardew Valley …). Za vsako igro je zbiralnik podatkov, ki **vsak teden** preveri spremembe in odpre seznam vodičev za posodobitev. Dodatno: sledilnik brezplačnih iger in PC nasveti. Ideja, raziskava in načrt: **docs/IDEJA-IN-NACRT.md**.

## Ogled na svojem računalniku

V Terminal prilepi:

```bash
cd "/Volumes/NO NAME/Igricarski-blog" && node scripts/fetch-free-games.js && node build.js --serve
```

Nato odpri http://localhost:4321

## Igre

| Igra | Podatki (samodejno) | Vir in licenca |
|---|---|---|
| Palworld | 286 palov, križanje, kalkulator | palworld.wiki.gg · CC BY-SA 4.0 |
| Enshrouded | recepti, bitja, orožja | enshrouded.wiki.gg · CC BY-SA 4.0 |
| Fields of Mistria | vaščani + darila, pridelki, ribe | fieldsofmistria.wiki.gg · CC BY-SA 4.0 |
| Baldur's Gate 3 | orožja, oprema (kje jo najdeš) | bg3.wiki · CC BY-SA 4.0 |
| Valheim | hrana, bitja, oprema, materiali | valheim.fandom.com · CC BY-SA |
| RimWorld | živali, orožja | rimworldwiki.com · CC BY-SA 3.0 |
| Monster Hunter Wilds | pošasti (slabosti), materiali | monsterhunter.fandom.com · CC BY-SA |
| Stardew Valley | samo nadzor (wiki je nekomercialen) | – |
| Subnautica 2 | samo nadzor (wiki še premalo popoln) | – |

## Kako deluje tedenski nadzor

Vsak ponedeljek ob 7.00 (po slovenskem času) GitHub sam zažene `scripts/update-games.js`, ki za vsako igro:

1. **prenese podatke** (Palworld: vsi pali, rangi za križanje, posebne kombinacije) in jih primerja s prejšnjim tednom,
2. preveri **uradne novice na Steamu** (popravki in posodobitve),
3. preveri, ali so se spremenile **wiki strani**, na katere se opirajo naši vodiči (polje `sources:` v glavi vodiča).

Če se kaj spremeni, na GitHubu dobiš **issue** (obvestilo na e-pošto) z naslovom »Tedenski pregled iger«, kjer je seznam vodičev, ki jih moraš pregledati, s povezavami do razlik. Podatkovne strani (npr. stran vsakega pala) se posodobijo **same**, besedila vodičev posodobiš ti.

Ročni zagon: na GitHubu → Actions → *Weekly game check* → *Run workflow*. Lokalno:

```bash
cd "/Volumes/NO NAME/Igricarski-blog" && node scripts/update-games.js
```

Poročila so v mapi `reports/`.

## Nova igra

1. Ustvari `games/<ime-igre>/scrape.js` (glej `games/stardew-valley/scrape.js` za igro brez podatkov ali `games/palworld/scrape.js` za igro s podatki). Vpiši Steam ID igre in wiki API.
2. Po želji `games/<ime-igre>/pages.js` – strani, ki se ustvarijo iz podatkov.
3. V `site.json` pod `games` dodaj ime, barvo in opis.
4. Vodiči za to igro dobijo v glavi `game: <ime-igre>` in `sources: [wiki strani]`.

**Pozor glede `robots.txt`:** skupni modul `scripts/lib/http.js` pred vsakim zahtevkom preveri pravila strežnika in prepovedan naslov zavrne. wiki.gg (Palworld, Enshrouded, Fields of Mistria) in bg3.wiki robotom prepovedujeta API, zato njihovi zbiralniki berejo samo navadne strani člankov (`revisionMode: 'html'`). Fandom, RimWorld in Stardew API dovolijo. Če kakšen wiki blokira GitHub ali zahteva preverjanje »nisi robot«, tega NE obhajamo – nadzor za to igro zaženi lokalno.

**Pozor glede licenc:** podatke smemo prenašati samo z virov, ki dovolijo komercialno rabo (npr. Palworld wiki: CC BY-SA). Stardew wiki je *nekomercialen*, zato ga le spremljamo, vodiče pa pišemo sami. Nikoli ne kopiraj besedil z IGN, Game8 ipd.

## Kaj je kje

| Mapa / datoteka | Kaj |
|---|---|
| `site.json` | ime strani, meni, kategorije, **AdSense ID-ji** |
| `content/posts/` | vodiči in članki (Markdown). `game:` = igra, `sources:` = wiki strani za nadzor, `{{ad}}` = oglas |
| `games/<igra>/` | zbiralnik podatkov (`scrape.js`) in generator strani (`pages.js`) za vsako igro |
| `data/<igra>/` | preneseni podatki + stanje nadzora |
| `reports/` | tedenska poročila o spremembah |
| `content/pages/` | O nas, Kontakt, Zasebnost, 404 |
| `src/tools/` | orodji: brezplačne igre, PC tier |
| `src/templates.js` | videz HTML strani |
| `public/` | CSS, ikona, podatki o igrah |
| `scripts/fetch-free-games.js` | prenese trenutne brezplačne igre |
| `dist/` | zgrajena stran (to se objavi) |

## Nov članek

Kopiraj obstoječi `.md` v `content/posts/`, spremeni glavo (title, description, date, category, tags) in besedilo. Zaženi `node build.js`.

## Vklop oglasov

1. Ko te AdSense odobri, v `site.json` vpiši `adsenseClient` (npr. `ca-pub-123…`) in ID-je oglasnih enot pod `slots`.
2. `showPlaceholders` nastavi na `false`.
3. V AdSense vklopi **Zasebnost in sporočila → Evropski predpisi** (obvezno za EU).
4. `ads.txt` se ustvari samodejno.

## Objava

Stran je na GitHub Pages: vsaka sprememba, ki jo pošlješ na GitHub (`git push`), se objavi v ~1 minuti. Seznam brezplačnih iger se osveži sam vsake 3 ure.

**Ko kupiš domeno:** v `site.json` spremeni `url` na novo domeno in `base` na `""`, v nastavitvah repozitorija (Settings → Pages) vpiši domeno, pri ponudniku domene pa dodaj DNS zapis, ki ga GitHub pokaže.

**Discord obvestila (neobvezno):** v Discord kanalu ustvari webhook (Nastavitve kanala → Integracije → Webhooki) in ga dodaj v GitHub kot skrivnost `DISCORD_WEBHOOK_URL` (Settings → Secrets and variables → Actions).

**Nov članek na spletu:** dodaj `.md` v `content/posts/`, nato `git add -A && git commit -m "nov članek" && git push`.

Brez zunanjih knjižnic – potreben je samo Node.js 18+. Slika za deljenje: `python3 scripts/make-og.py`.
