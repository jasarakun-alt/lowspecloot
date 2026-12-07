# LowSpecLoot – igričarska stran z oglasi

**Živa stran:** https://jasarakun-alt.github.io/lowspecloot/ (GitHub Pages, samodejno osveževanje vsake 3 ure)

Angleška stran: sledilnik brezplačnih iger + PC orodja + vodiči. Ideja, raziskava in načrt: **docs/IDEJA-IN-NACRT.md**.

## Ogled na svojem računalniku

V Terminal prilepi:

```bash
cd "/Volumes/NO NAME/Igricarski-blog" && node scripts/fetch-free-games.js && node build.js --serve
```

Nato odpri http://localhost:4321

## Kaj je kje

| Mapa / datoteka | Kaj |
|---|---|
| `site.json` | ime strani, meni, kategorije, **AdSense ID-ji** |
| `content/posts/` | članki (Markdown). V članek napiši `{{ad}}` za oglas na tistem mestu |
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
