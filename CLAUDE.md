# CLAUDE.md – Börsen-Atlas

Lies zuerst diese Datei, dann `PROGRESS.md` (wo wir stehen) und `DECISIONS.md` (warum etwas so ist). Der ganze Auftrag steht in `docs/MASTER_PROMPT.md`. Vorbild für Stack, Tooling und Design ist das öffentliche Repo «Forward First» (`Hnd7k02/FX-and-ETD-Learning-File`).

## Produkt in einem Satz

Eine Lern-Web-App fürs iPhone, mit der man ein Gefühl für die grössten Firmen der Schweiz, der USA und der Welt bekommt: was sie machen, wie gross sie sind und wo sie in der KI-Kette sitzen. 225 Karten, Wischen ist die Hauptbedienung.

**Auslieferung:** statische Astro-Seite auf GitHub Pages (`https://hnd7k02.github.io/Aktien-Lernkarten/`), ab Phase 5 als PWA auf dem Homescreen installierbar und offline nutzbar (D-01, D-05).

## Regeln, die immer gelten

- **Öffentliches Repo (D-02).** Keine Logos, Farben oder Schriften von Banken, keine internen Infos, keine persönlichen Daten: keine Namen von Personen in Code, Doku, Commits oder Screenshots. UBS kommt nur als eine der Schweizer Firmen und als Vergleichsanker vor.
- **Lernhilfe, keine Anlageberatung.** Footer und README: «Lernhilfe, keine Anlageberatung. Börsenwerte Stand …». Das Datum kommt immer aus `data/meta.json` (`asOf`), nie von Hand (D-06).
- **Daten sind Eingabe (D-08).** `data/companies.json` und `data/meta.json` sind die einzige Quelle, dazu `data/ah-listings.json` für die A+H-Bewertung (D-16). Texte nicht umformulieren. Fehler oder Veraltetes in `PROGRESS.md` melden, mit Quelle, nicht still ändern. Neue Firmen nur als Vorschlag mit Quelle in `PROGRESS.md`. Börsenwerte, Ränge und `asOf` ändert nur `npm run data:update` (D-10), bei A+H-Firmen `npm run data:ah` (D-16).
- **Zahlen de-CH:** ’ als Tausendertrennzeichen, Punkt als Dezimalzeichen, typografisches Minus, «USD 391 Mrd.», «USD 5.14 Bio.», «8 %». Immer über `src/lib/format.ts`, nie von Hand.
- **Sprache:** Deutsch, Schweizer Schreibweise (ss statt ß), Du-Form, kurze Sätze.
- **Design:** Tokens von Forward First 1:1 (`src/styles/tokens.css`): hell (Fläche `#f4f5f7`), weisse Karten, feine Linien, Radius 24 px, schwarze Pill-Buttons, Plus Jakarta Sans für Text, JetBrains Mono für Zahlen und Ticker, Farben nur zum Hervorheben. Akzente: Schweiz teal, USA blau, Welt violett, KI-Kette orange; gewusst grün, nochmal amber. Einen Tick futuristischer als Forward First (Ticker-Zahlen, Federn statt linearer Übergänge, leichte Glasflächen für Kopf- und Tab-Leiste), aber kein Neon und keine Effekte ohne Zweck. Kein Dark Mode in V1.
- **iPhone zuerst** (390 × 844): Safe Areas, Modi als Tab-Leiste unten, Deck-Wahl oben als Segmented Control, Filter in einem Sheet. Karte und Bewertungs-Buttons im ersten Screen. iPad und Desktop sauber mit.
- **Barrierefreiheit:** WCAG 2.2 AA, echte `<button>`/`<a>`/`<input>` mit Labels, sichtbarer Fokus, Touch-Ziele ≥ 44 px, `prefers-reduced-motion` respektieren, kein horizontaler Scroll ab 390 px. Jede Grafik mit `aria-label` und Textalternative.
- **Keine schweren Libraries (D-03).** Gesten mit Pointer Events und eigener Feder-Animation, Grafiken als handgeschriebenes SVG. Keine Netzaufrufe zur Laufzeit, im Build oder in CI.
- **Lernstand** in `localStorage`, mit Fallback ohne Speicher: Ist der Speicher gesperrt, läuft die App weiter, nur ohne Gedächtnis.

## Stack und Befehle

Astro 7 (static) · TypeScript strict · Preact-Islands · Vitest · Playwright + axe · ESLint · Prettier · Node 24 (`.nvmrc`). Versionen in D-04.

- `npm run check` = `astro check` + ESLint + Prettier-Check + Vitest mit Coverage (≥ 90 % Zeilen in `src/lib`). Der Exit-Code entscheidet.
- `npm run build` = Astro-Build nach `dist/`, mit Basis-Pfad `/Aktien-Lernkarten/` (D-05).
- `npm run e2e` = Playwright gegen `astro preview` (braucht vorher `npm run build`): WebKit iPhone 390 × 844, WebKit iPad 820 × 1180, Chromium 1440 × 900 und Chromium 390 × 844 mit Touch, jeweils mit axe. Die Sandbox hat kein WebKit: lokal `npm run e2e -- --project=chromium-390 --project=chromium-1440`; WebKit läuft in CI.
- `npm run data:update -- <export.csv> [weitere.csv] [--as-of=JJJJ-MM-TT] [--usd-chf=0.84] [--dry-run] [--verbose] [--accept-jumps]` liest CSV-Exporte von companiesmarketcap.com, aktualisiert `marketCapUsdBn`, Ränge, `asOf` und das Datum im README und meldet, was nicht passt (D-10). Kein Netz. Exit-Code 0 = geschrieben oder Probelauf ohne Sperre, 1 = gesperrt, 2 = falscher Aufruf. `--root=<ordner>` nur für Tests.
- `npm run data:normalize -- [--dry-run]` gleicht die Typografie aller Textfelder in `data/` an (’ zwischen Ziffern, geschütztes Leerzeichen vor %) und zeigt alt → neu (D-15). `npm run check` scheitert, solange «\d%» oder «\d'\d» in einem Text steht.
- `npm run data:ah -- [--dry-run]` rechnet die A+H-Firmen aus `data/ah-listings.json` (A-Aktien × A-Kurs + H-Aktien × H-Kurs, in USD zu CFETS-Mittelkursen), zeigt die Rechnung und ordnet neu (D-16). Der Stand der Datei muss `meta.asOf` entsprechen; `data:update` übernimmt diese Firmen nie aus der CSV.
- `npm run icons` zeichnet die App-Icons aus `src/pwa/*.svg` nach `public/icons/` (braucht Chromium; die PNGs sind eingecheckt).
- CI: `.github/workflows/ci.yml` auf `ubuntu-24.04` bei jedem Push auf `main` und `claude/**`. Deploy: `.github/workflows/pages.yml` bei jedem Push auf `main` (Pages-Quelle «GitHub Actions», D-23).

Kein Netz im Build: Astro-Telemetrie ist in `astro.config.mjs` aus (D-14). Astro 7 startet `astro preview` und `astro dev` sonst im Hintergrund; die Playwright-Config setzt darum `ASTRO_PREVIEW_BACKGROUND=0`. Ein verwaister Hintergrund-Server stoppt mit `npx astro preview stop`.

Sandbox-Hinweis: Node 24 liegt in `/opt/node24/bin`; vor den vorinstallierten Node 22 in den `PATH` stellen (`export PATH=/opt/node24/bin:$PATH`). `@playwright/test` 1.63.0 passt zum vorinstallierten Chromium in `/opt/pw-browsers`; Screenshots für eigene Kontrollen mit `deviceScaleFactor: 1`, für den Auftraggeber mit 2.

## Wo was liegt

- `data/` Eingabedaten (JSON, kanonisch formatiert, Prettier ignoriert sie) und ihre Beschreibung `data/README.md`; `data/ah-listings.json` Eingaben der A+H-Bewertung (D-16).
- `docs/MASTER_PROMPT.md` Auftrag · `docs/prototype/` Prototyp v1 (nur Logik-Referenz, Design nicht übernehmen) · `docs/feedback/` Screenshots zum Wiederholungs-Bug von v1.
- `src/config.ts` alle änderbaren Entscheidungen an einem Ort (Anker pro Deck, Skalen, `data:update`).
- `src/lib/format.ts` Zahlen und Daten de-CH · `src/lib/data/` Typen (`types.ts`), Zugriff (`index.ts`), Schema- und Konsistenzprüfung (`schema.ts`, `validate.ts`), Typografie der Texte (`text.ts`), A+H-Bewertung (`ah.ts`), CSV-Update (`csv.ts`, `update.ts`).
- `src/lib/learn/` Lernlogik (Runde, Boxen, Filter, Speicher) · `src/lib/modes/` Fragen der Quiz-Modi, Suche · `src/lib/motion.ts` Feder und Wisch-Regeln · `src/lib/treemap.ts` · `src/lib/pwa.ts` Offline-Liste.
- `src/styles/` Tokens und Basis-CSS · `src/layouts/` · `src/components/` (`card/` Stapel, Flip, Grössenbalken, Ticker; `modes/` die fünf übrigen Modi) · `src/pages/`.
- `src/pwa/` Service Worker (Vorlage, der Build füllt die Dateiliste ein) und Icon-Quellen · `public/` Manifest, Icons, Favicon · `docs/screenshots/` Bilder fürs README.
- `scripts/data-update.ts`, `scripts/normalize-text.ts` und `scripts/ah-update.ts`: Kommandozeilen für `npm run data:update`, `data:normalize` und `data:ah`.
- `tests/unit` Vitest · `tests/e2e` Playwright + axe · `tests/fixtures` Test-CSV.

## Phasen und Modelle

Stand und nächster Schritt in `PROGRESS.md`. Ab Phase 1 gilt D-17: Phase 1 (Design-System und 2–3 Kernscreens) endet mit dem einzigen Stopp, iPhone-Screenshots bei 390 × 844. Nach dem OK laufen die Phasen 2–5 am Stück, ohne Zwischenstopp und ohne Modellwechsel. Die Daten sind bis dahin eingefroren: keine Datenrunden, bis die App läuft.

Ursprüngliche Zuordnung (Auftrag): Design, Karten-Gefühl, Animationen, Grafiken mit Claude Fable 5.2; Daten, Lernlogik, Tests, Deployment mit Claude Opus 5.5 (Effort high, Schlussprüfung xhigh).

## Arbeitsweise

- Kleine Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `data:`, `chore:`, `ci:`), Commit-Texte auf Englisch wie in Forward First (D-07).
- Jede Entscheidung in `DECISIONS.md`: `D-xx · Datum · Herkunft`, dann Frage, Entscheid, Grund. Herkunft ist «Auftrag» (aus `docs/MASTER_PROMPT.md`), «Auftraggeber» (spätere Anweisung), «Claude» oder «Claude, bestätigt» (vom Auftraggeber bestätigt). `PROGRESS.md` aktuell halten.
- Exit-Codes prüfen, nicht Zusammenfassungen.
- Nichts bauen, was nicht im Auftrag steht, ausser es macht das Lernerlebnis deutlich besser. Ideen als eine Zeile in `PROGRESS.md` (D-17).
- Tests: Lernlogik und Datenprüfung behalten; für die Oberfläche ein Smoke-Test pro Modus. 100 % Coverage ist kein Ziel; die Schwelle bleibt 90 % Zeilen in `src/lib`.
- Berichte an den Auftraggeber: höchstens fünf Zeilen, nämlich was fertig ist, was offen ist und was gebraucht wird.
- Unsicher? Entscheiden, die Wahl in `src/config.ts` änderbar halten und in `DECISIONS.md` notieren.
