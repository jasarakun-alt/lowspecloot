# LowSpecLoot – igričarska stran z oglasi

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

Najlažje Cloudflare Pages (brezplačno). Datoteka `.github/workflows/deploy.yml` stran samodejno osveži vsake 3 ure. Lahko tudi Hostinger – naloži vsebino mape `dist/`.

Brez zunanjih knjižnic – potreben je samo Node.js 18+.
