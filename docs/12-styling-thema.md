# Styling en thema

## Kleurenpalet

Alle kleuren staan als CSS-variabelen in `src/app/globals.css` en worden in `tailwind.config.ts` gemapt op Tailwind-tokens (`paper`, `surface`, `inverse`, `inverse-fg`, `ink-50..950`, `signal`, `signal-soft`, `signal-deep`, `moss`, `moss-soft`).

### Licht thema

| Token | Waarde | Gebruik |
|---|---|---|
| `paper` | `244 247 250` | Pagina-achtergrond (koel slate) |
| `surface` | `255 255 255` | Kaarten en panelen |
| `ink-950` | `15 23 42` | Hoofdtekst |
| `signal` | `13 148 136` | Primaire actie / links (teal) |
| `signal-deep` | `15 118 110` | Hover / diepere teal |
| `moss` | `217 119 6` | Accent (amber) |

### Donker thema

| Token | Waarde | Gebruik |
|---|---|---|
| `paper` | `11 18 32` | Pagina-achtergrond (diep navy) |
| `surface` | `17 26 44` | Kaarten en panelen |
| `ink-950` | `241 245 249` | Hoofdtekst |
| `signal` | `45 212 191` | Primaire actie / links (helder teal) |
| `on-signal` | `11 18 32` | Tekst op `signal` in donker thema (donkere tekst op teal) |
| `signal-deep` | `20 184 166` | Hover / diepere teal |
| `moss` | `251 191 36` | Accent (amber) |

## Thema wisselen

- `ThemeToggle` in de header wisselt tussen licht en donker.
- De keuze wordt opgeslagen in `localStorage` (`th-theme`).
- Zonder opgeslagen keuze volgt de site `prefers-color-scheme`.
- Een inline script in `src/app/layout.tsx` zet de `.dark`-class op `<html>` vóór de eerste paint (geen flits).

## Componentclasses

`globals.css` definieert herbruikbare classes: `.card`, `.panel`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.field`, `.chip`, `.status`, `.link`.

## Categoriekleuren

Elk tijdlijnmoment kan een categorie hebben (`src/lib/categories.ts`). De kleur staat als CSS-variabele in `globals.css` en heeft een eigen waarde in licht en donker thema:

| Categorie | Variabele | Licht | Donker |
|---|---|---|---|
| Vertrek | `--cat-start` | `15 118 110` | `45 212 191` |
| Transport | `--cat-transport` | `29 78 216` | `96 165 250` |
| Overnachting | `--cat-hotel` | `109 40 217` | `167 139 250` |
| Eten | `--cat-food` | `161 98 7` | `251 191 36` |
| Bezienswaardigheid | `--cat-sightseeing` | `190 24 93` | `244 114 182` |
| Activiteit | `--cat-activity` | `21 128 61` | `74 222 128` |
| Bedrijfsbezoek | `--cat-business` | `71 85 105` | `148 163 184` |
| Einde reis | `--cat-end` | `220 38 38` | `248 113 113` |

Dezelfde variabele kleurt de tijdlijnstip, de categoriebadge en de pin op de kaart.

## Contrast en toegankelijkheid

- Licht thema: `ink-400` (#5C6B7F), `ink-500` (#4C5B6F), `ink-600` (#404E62) en `signal` (#0F766E) halen minstens WCAG AA (4.5:1) op `paper` en wit. Gebruik voor leesbare metadata geen lichtere tinten dan `ink-400`.
- Donker thema: `ink-400/500/600` zijn opgehelderd; primaire knoppen gebruiken `rgb(var(--c-on-signal))` (donker) i.p.v. wit op helder teal. Categorie-chips gebruiken in donker thema donkere tekst (`dark:text-[#0b1220]`).
- Foutmeldingen gebruiken de `danger`-tokens (`--c-danger` / `--c-danger-soft`), niet `signal`.
- Koppen en display-tekst gebruiken `text-wrap: balance`, alinea's `text-wrap: pretty`.
- Functionele microtekst is minimaal 11px; tapdoelen voor header- en kaartbediening zijn waar mogelijk 44px.

## Typografie

- Display: **Fraunces** (koppen).
- Body: **Nunito Sans**.
- Mono: **JetBrains Mono** (labels, metadata).

## Iconen en logo

- `LogoMark` is een eigen SVG-mark (geen emoji).
- Geen decoratieve eyebrow-labels; koppen dragen de hiërarchie.
