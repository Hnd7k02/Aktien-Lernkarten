# Börsen-Atlas

Lernkarten fürs iPhone zu den grössten Firmen der Schweiz, der USA und der Welt: was sie machen, wie gross sie sind und wo sie in der KI-Kette sitzen. 225 Karten, Wischen ist die Hauptbedienung.

> Lernhilfe, keine Anlageberatung. Börsenwerte Stand <!-- asof -->30.11.2026<!-- /asof -->.

**App:** <https://hnd7k02.github.io/Aktien-Lernkarten/>, sobald GitHub Pages eingeschaltet ist (siehe «Veröffentlichen»). Läuft im Browser und als App auf dem Homescreen, auch offline.

<p>
  <img src="docs/screenshots/01-karte-vorne.png" width="200" alt="Karte vorne: Roche, Deck Schweiz, Basel, Branche Pharma und Gesundheit, darunter die Buttons Nochmal und Gewusst">
  <img src="docs/screenshots/02-wischen.png" width="200" alt="Wischen nach rechts: Die Karte kippt, das grüne Label Gewusst erscheint, dahinter liegt die nächste Karte">
  <img src="docs/screenshots/03-karte-hinten.png" width="200" alt="Karte hinten: Roche mit USD 391 Mrd., Rang 1 von 50, 1.5 mal Nestlé, Grössenbalken mit den Ankern UBS und Nestlé">
</p>
<p>
  <img src="docs/screenshots/04-wer-bin-ich.png" width="200" alt="Wer bin ich?: Beschreibung einer Firma ohne Namen und vier Namen zur Wahl">
  <img src="docs/screenshots/05-groessen-karte.png" width="200" alt="Übersicht: Grössen-Karte aller Firmen, die Fläche entspricht dem Börsenwert, Apple ist die grösste">
  <img src="docs/screenshots/06-ki-kette.png" width="200" alt="KI-Kette: Stationen Chipdesign und Chip-Maschinen mit Firmen als Chips">
</p>

## So lernst du

- **Karten:** Tippen dreht die Karte. Nach rechts wischen heisst gewusst, nach links nochmal; die Buttons darunter tun dasselbe, ↶ nimmt die letzte Bewertung zurück. Eine Runde hat eine feste Grösse. Was du nicht wusstest, kommt danach als kurzer Stapel nochmal.
- **Gedächtnis:** Leitner-Boxen 1–3 merken sich über alle Runden, was sitzt. «Nur Lücken» im Filter übt Box 1 und 2.
- **Wer bin ich?:** Beschreibung ohne Namen, vier Namen zur Wahl.
- **Grösser?:** Wer ist mehr wert? Mit Serie und Rekord.
- **Quiz:** Was macht die Firma, wo sitzt sie in der KI-Kette, wie gross ist sie, wo ist der Hauptsitz?
- **Übersicht:** Grössen-Karte (Fläche = Börsenwert) und Liste mit Suche; jede Firma öffnet ihre Karte.
- **KI-Kette:** 13 Stationen vom Chipdesign bis zur Robotik, die Firmen als Chips.
- **Auswahl:** Oben das Deck (Schweiz, USA, Welt, Alle); im Filter-Sheet Branche, Gruppe, nur KI, nur Lücken und die Einstellungen («Wischen = nur blättern», gemischte Reihenfolge, Grössenbalken log oder linear).
- **Tastatur:** → gewusst, ← nochmal, Leertaste dreht, Z macht rückgängig; in den Quiz-Modi 1–4 und Enter.

## Aufs iPhone

1. <https://hnd7k02.github.io/Aktien-Lernkarten/> in Safari öffnen.
2. Teilen-Symbol → «Zum Home-Bildschirm» → «Hinzufügen».
3. Die App einmal mit Internet öffnen. Danach läuft sie auch offline.

Der Lernstand bleibt auf dem Gerät (localStorage), getrennt für Safari und die installierte App; nichts geht ins Netz. Sperrt der Browser den Speicher (z.B. beim privaten Surfen), läuft die App ohne Gedächtnis weiter.

## Veröffentlichen

Einmal im Repo einstellen: **Settings → Pages → Build and deployment → Source: «GitHub Actions»**. Danach prüft, baut und veröffentlicht `.github/workflows/pages.yml` jeden Push auf `main`. Die Umgebung `github-pages` veröffentlicht nur vom Standard-Branch. Neue Versionen lädt die installierte App beim nächsten Öffnen mit Internet.

## Entwickeln

Node 24 (`.nvmrc`).

```sh
npm ci
npm run dev      # http://localhost:4321/Aktien-Lernkarten/
npm run check    # Typen, ESLint, Prettier, Unit-Tests mit Coverage
npm run build    # nach dist/, mit Service Worker (dist/sw.js)
npm run e2e      # Playwright nach dem Build: WebKit iPhone und iPad, Chromium 1440 und 390, mit axe
npm run icons    # App-Icons aus src/pwa/*.svg neu zeichnen (braucht Chromium)
```

Stack wie [Forward First](https://github.com/Hnd7k02/FX-and-ETD-Learning-File): Astro (statisch), TypeScript strict, Preact-Islands, Vitest, Playwright mit axe. Keine schweren Libraries: Wischen mit Pointer Events und eigener Feder, Grafiken als handgeschriebenes SVG, Service Worker von Hand. Keine Netzaufrufe zur Laufzeit, im Build oder in CI (ausser `npm ci` und dem Browser-Download für die Tests).

## Börsenwerte aktualisieren

Ohne Netzzugriff im Build: Die Werte kommen aus einer CSV-Datei, die du von companiesmarketcap.com herunterlädst («Download CSV», globale Liste oder pro Land).

```sh
npm run data:update -- ~/Downloads/companies.csv --dry-run --verbose   # nur Bericht
npm run data:update -- ~/Downloads/companies.csv                       # schreibt data/ und README
```

Das Skript aktualisiert `marketCapUsdBn`, die Ränge pro Deck, `asOf` und das Datum oben. Es schreibt nichts, wenn eine Firma fehlt, ein Wert verdächtig springt oder die Datenprüfung scheitert. Firmen, die neu in eine Rangliste gehören würden, meldet es nur; sie kommen als Vorschlag in [PROGRESS.md](PROGRESS.md). Details: [DECISIONS.md](DECISIONS.md), D-10.

## Lizenz

- Code: MIT ([LICENSE](LICENSE)).
- Texte und Daten: CC BY 4.0 ([LICENSE-DATA.md](LICENSE-DATA.md)), Quellen in `data/meta.json`.
- Schriften: Plus Jakarta Sans und JetBrains Mono, SIL Open Font License 1.1, selbst gehostet über `@fontsource`.
- Keine Logos, Farben oder Schriften von Banken; die Firmen erscheinen nur mit Namen und Zahlen.

## Projektdateien

[CLAUDE.md](CLAUDE.md) (Regeln und Befehle) · [PROGRESS.md](PROGRESS.md) (Stand) · [DECISIONS.md](DECISIONS.md) (Entscheidungen) · [docs/MASTER_PROMPT.md](docs/MASTER_PROMPT.md) (Auftrag)
