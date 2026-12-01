# Master-Prompt für Claude Code: Börsen-Atlas

Du baust mit mir den «Börsen-Atlas» neu: eine Lern-Web-App fürs iPhone, mit der ich ein Gefühl für die grössten Firmen der Schweiz, der USA und der Welt bekomme – was sie machen, wie gross sie sind und wo sie in der KI-Kette sitzen. Daten (225 Firmen) und ein funktionierender Prototyp existieren schon. Übernimm diese Vorarbeit, gestalte die App neu und ergänze nur, wo es nötig ist.

## Arbeitsweise (zuerst lesen)
- Arbeite in Phasen (unten). Sag mir zu Beginn jeder Phase, welches Modell und welche Effort-Stufe ich wählen soll. Braucht die nächste Phase ein anderes Modell, stopp und sag es mir.
  - Design, Karten-Gefühl, Animationen, Grafiken: Claude Fable 5.2, Effort high
  - Daten, Lernlogik, Tests, Deployment: Claude Opus 5.5, Effort high (Schlussprüfung xhigh)
- Lege zuerst CLAUDE.md, PROGRESS.md und DECISIONS.md an, wie im Repo «Forward First» (Hnd7k02/FX-and-ETD-Learning-File, öffentlich, klonen erlaubt). Jede Entscheidung als D-xx · Datum · Herkunft · Grund.
- Kleine Conventional Commits. Ist etwas unklar: entscheide, halte die Wahl in einem Config-Objekt änderbar und notiere sie.
- Prüfe Exit-Codes, nicht Zusammenfassungen.

## Repo
- Öffentliches Repo (lege ich an). Auslieferung über GitHub Pages, installierbar auf dem iPhone-Homescreen (PWA, offline nutzbar). Sag mir, was ich in den Repo-Einstellungen aktivieren muss.
- Öffentlich heisst: keine Logos, Farben oder Schriften von Banken, keine internen Infos, keine persönlichen Daten. UBS kommt nur als eine der Schweizer Firmen und als Vergleichsanker vor.
- Lizenz: Code MIT, Texte und Daten CC BY 4.0 mit Quellen. Footer und README: «Lernhilfe, keine Anlageberatung. Börsenwerte Stand …» (Datum aus `data/meta.json`).

## Eingaben im Repo
- `data/companies.json`, `data/meta.json`, `data/README.md`: 225 Karten mit Schema, Quellen, KI-Kette (13 Stationen), Stand-Datum, USD/CHF. Texte nicht umformulieren; Fehler oder Veraltetes melden statt still ändern.
- `docs/prototype/boersen-atlas-v1.html`: funktionierender Prototyp. Logik und Modi als Referenz (z.B. Schwärzen der Namen, Quiz-Typen); das Design NICHT übernehmen.
- `docs/feedback/*.png`: zwei Screenshots zum Wiederholungs-Bug (unten Punkt 1).
- Design und Stack: Forward First (`src/styles/tokens.css`, `docs/design/*.dc.html`, `CLAUDE.md` dort).

## Stack
Wie Forward First: Astro (static) · TypeScript strict · Preact-Islands · Vitest · Playwright + axe · ESLint · Prettier · Node 24. Übernimm Configs, `format.ts` (de-CH: ’ als Tausender, . als Dezimal), Fonts (self-hosted) und Test-Setup. Keine schweren Libraries: Gesten mit Pointer Events plus eigener Feder-Animation, Grafiken als handgeschriebenes SVG.

## Design
- Basis sind die Tokens von Forward First 1:1: hell (Fläche #f4f5f7, weisse Karten), feine Linien, Radius 24 px, schwarze Pill-Buttons, Plus Jakarta Sans für Text, JetBrains Mono für Zahlen und Ticker, Farben nur zum Hervorheben. Kein Dark Mode in V1.
- Einen Tick futuristischer als Forward First: Zahlen rollen beim Aufdecken hoch (Ticker-Effekt), Federn statt linearer Übergänge, leichte Glas-Flächen (backdrop-blur) für Kopf- und Tab-Leiste. Kein Neon, keine Effekte ohne Zweck. `prefers-reduced-motion` respektieren.
- Akzente aus der Forward-First-Palette: Schweiz teal, USA blau, Welt violett, KI-Kette orange; gewusst grün, nochmal amber.
- iPhone zuerst (390 × 844): Safe Areas, Modi als Tab-Leiste unten in der Daumenzone, Deck-Wahl oben als Segmented Control, Filter in einem Sheet. Karte und Bewertungs-Buttons im ersten Screen. iPad und Desktop sauber mit. Touch-Ziele ≥ 44 px, WCAG 2.2 AA.
- Sprache: Deutsch, Schweizer Schreibweise (ss statt ß), Du-Form.

## Was sich gegenüber v1 ändern muss (mein Feedback)
1. **Wischen bleibt die Hauptbedienung**, das gefällt mir. Bug in v1: «Nochmal» (Wisch nach links) schob die Karte 5 Plätze weiter wieder ein. Der Zähler wuchs (54 → 77 → 82) und dieselben Firmen kamen immer wieder (Screenshots). Neu:
   - Feste Runde: der Zähler wächst nie («25 / 54»). Nochmal-Karten kommen erst nach der Runde als kurzer Wiederholungsstapel («12 Karten nochmal üben?»).
   - Rechts = gewusst, links = nochmal. Beim Ziehen kippt die Karte leicht, ein klares Label erscheint (grün/amber), die nächste Karte liegt sichtbar dahinter; Schwelle nach Weg oder Tempo, sonst federt sie zurück. Rückgängig für den letzten Wisch.
   - Einfache Leitner-Boxen (1–3) über mehrere Runden; «Lücken üben» nimmt Box 1–2.
   - Einstellung «Wischen = nur blättern» (vor/zurück ohne Bewertung).
2. **Kopfbereich ruhiger:** ein segmentierter Fortschrittsbalken (gewusst/nochmal/offen) statt mehrerer Zähler.
3. **Grössenbalken behalten, aber besser.** Den globalen Bereich 1 Mrd bis 10 Bio ersetzt eine Skala pro Deck, damit die Sprünge kleiner wirken:
   - Bereich aus den Daten berechnen und auf schöne Werte runden (heute: Schweiz 7.8–391 Mrd, USA 32 Mrd–5.1 Bio, Welt 24 Mrd–1.8 Bio), log mit 1-2-5-Ticks, «Alle» mit globaler Skala.
   - Anker pro Deck (konfigurierbar): Schweiz UBS + Nestlé, USA Apple + JPMorgan, Welt TSMC + HSBC. Dazu Rang («#5 von 50»), Vergleich zum Anker («≈ 1.9× UBS») und bei der Schweiz der Franken-Wert.
   - Private Bewertungen mit gestricheltem Marker und Datum; Firmen ohne Bewertung (Rolex, MSC, Vitol, Trafigura) ohne Balken, mit Umsatzhinweis.
   - Beim Aufdecken gleitet der Marker an seinen Platz. Optional ein Umschalter log ↔ linear (linear zeigt die echten Proportionen).
4. **Kartenhöhe:** In v1 wurde die Vorderseite so hoch wie die Rückseite. Beide Seiten bekommen eine eigene Höhe, Umdrehen als 3D-Flip.

## Modi (aus v1, neu gestaltet)
Karten · Wer bin ich? (Beschreibung ohne Namen, 4 Optionen) · Grösser? (wer ist mehr wert, Serie und Rekord) · Quiz (Was macht …, KI-Rolle, Grösse, Hauptsitz/Land) · Übersicht (Liste mit Suche und Sortierung plus Grössen-Karte als Treemap: Fläche = Börsenwert, Tippen öffnet die Karte) · KI-Kette (13 Stationen vom Chipdesign bis zur Robotik, Firmen als Chips). Filter: Deck, Branche, Gruppe (Rangliste/privat/KI-Bonus), nur KI, nur Lücken. Lernstand in localStorage, mit Fallback ohne Speicher.

## Daten
- Schema als TS-Typen plus Vitest-Prüfung: IDs eindeutig, Ränge lückenlos und nach Wert absteigend, KI-Stationen und Quellen-IDs gültig, jede private Bewertung mit Notiz und Quelle.
- `npm run data:update` liest eine CSV mit aktuellen Börsenwerten (z.B. von companiesmarketcap.com heruntergeladen) und aktualisiert `marketCapUsdBn`, Ränge und `asOf`. Keine Netzaufrufe im Build oder in CI.
- Neue Firmen oder veraltete Fakten (z.B. neue IPOs): als Vorschlag mit Quelle in PROGRESS.md, nicht still einbauen.

## Phasen
0. Setup: Gerüst und Tooling aus Forward First, CLAUDE/PROGRESS/DECISIONS, Daten-Typen und Tests, CI. (Opus)
1. Design-System: Tokens, Karte (Vorder- und Rückseite), Grössenbalken, Fortschritt, Navigation, eine Styleguide-Seite. **Stopp:** Screenshots bei 390 px an mich, weiter erst nach meinem OK. (Fable)
2. Lernlogik: Runden, Leitner-Boxen, Undo, Filter, Speicher; Unit-Tests (Zähler wächst nie, Nochmal-Karte kommt genau einmal nach der Runde zurück). (Opus)
3. Karten-Stapel mit Wischen, Flip, Ticker-Zahlen, Marker-Animation. (Fable)
4. Übrige Modi, Übersicht mit Treemap, KI-Kette. (Fable)
5. PWA (Manifest, Icons, Service Worker, Safe Areas), GitHub-Pages-Workflow, README mit Screenshots, Lizenzen. (Opus)
6. Prüfung: `npm run check`; Playwright bei 390 × 844 (WebKit, iPhone), 820 × 1180 und 1440 × 900 inkl. axe und Wisch-Test; kein horizontaler Scroll; Daten-Konsistenz; Screenshots an mich. (Opus, xhigh)

Fang mit Phase 0 an.
