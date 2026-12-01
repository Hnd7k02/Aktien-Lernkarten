# Entscheidungen

Format: `D-xx · Datum · Herkunft`, dann Frage, Entscheid und Grund. Herkunft ist «Auftrag» (aus `docs/MASTER_PROMPT.md`), «Auftraggeber» (spätere Anweisung), «Claude» oder «Claude, bestätigt» (vom Auftraggeber bestätigt). Was änderbar sein soll, steht in `src/config.ts`.

## D-01 · 2026-12-01 · Auftrag

**Frage:** Was wird gebaut, und wie kommt es aufs iPhone?
**Entscheid:** Der «Börsen-Atlas» wird neu gebaut: eine Lern-Web-App zu 225 Firmen der Schweiz, der USA und der Welt, iPhone zuerst, iPad und Desktop sauber mit. Auslieferung als statische Seite über GitHub Pages, installierbar auf dem Homescreen (PWA) und offline nutzbar. Daten (`data/`) und Prototyp v1 (`docs/prototype/`) sind Vorarbeit: Logik und Modi aus v1 dienen als Referenz, das Design wird neu gemacht.
**Grund:** v1 funktioniert, aber Wiederholungslogik, Kopfbereich, Grössenbalken und Kartenhöhe brauchen eine neue Grundlage (Feedback im Auftrag, Punkte 1–4).

## D-02 · 2026-12-01 · Auftrag

**Frage:** Was heisst «öffentliches Repo» konkret?
**Entscheid:** Keine Logos, Farben oder Schriften von Banken, keine internen Infos, keine persönlichen Daten. UBS kommt nur als eine der Schweizer Firmen und als Vergleichsanker vor. Umsetzung (Claude): keine Personennamen in Code, Doku und Commits; die Herkunft in diesem Dokument heisst «Auftrag», «Claude» oder «Claude, bestätigt». Die Kopie des Auftrags in `docs/MASTER_PROMPT.md` ist um eine persönliche Bemerkung gekürzt. Die Feedback-Screenshots liegen ohne EXIF- und XMP-Metadaten im Repo (Pixel unverändert).
**Grund:** Das Repo ist schon öffentlich; jeder Push ist sofort sichtbar.

## D-03 · 2026-12-01 · Auftrag

**Frage:** Welcher Stack?
**Entscheid:** Wie Forward First: Astro (static), TypeScript strict, Preact-Islands, Vitest, Playwright + axe, ESLint, Prettier, Node 24. Übernommen werden die Configs, `format.ts` (de-CH), die selbst gehosteten Fonts über `@fontsource`, das Test-Setup und der CI-Aufbau. Keine schweren Libraries: Gesten mit Pointer Events und eigener Feder-Animation, Grafiken als handgeschriebenes SVG.
**Grund:** Bewährt im Schwesterprojekt; statischer Output passt zu GitHub Pages; Islands nur dort, wo Interaktion nötig ist.

## D-04 · 2026-12-01 · Claude

**Frage:** Welche Versionen?
**Entscheid:** Exakt die Versionen von Forward First: Astro 7.4.2, @astrojs/preact 6.1.1, Preact 10.29.8, TypeScript 6.0.3, Vitest 5.0.5, ESLint 10.13.0, Prettier 3.9.10, @fontsource 5.3.0 (Plus Jakarta Sans 400–800, JetBrains Mono 500–600). Zwei Abweichungen: `@playwright/test` 1.63.0 statt 1.56.1, weil das zum vorinstallierten Chromium der Build-Sandbox passt (CI installiert eigene Browser); und ohne MDX, STIX Two Text, fflate, acorn und esbuild, weil der Börsen-Atlas keine Artikel, Formeln oder Offline-Einzeldatei hat.
**Grund:** Gleiche Versionen heisst gleiche, bekannte Eigenheiten. Updates (z.B. Preact 11, TypeScript 7) später gezielt und einzeln.

## D-05 · 2026-12-01 · Claude

**Frage:** Unter welcher Adresse läuft die App?
**Entscheid:** `https://hnd7k02.github.io/Aktien-Lernkarten/`. `astro.config.mjs` setzt `site` und `base`; beide sind über die Umgebungsvariablen `SITE` und `BASE_PATH` änderbar (eigene Domain: `BASE_PATH=/`). Interne Links und Dateien nur über `import.meta.env.BASE_URL`. Die Tests laufen mit demselben Basis-Pfad wie die Live-Seite. Der Deploy-Workflow kommt in Phase 5; dann in den Repo-Einstellungen unter Pages die Quelle «GitHub Actions» wählen.
**Grund:** Projektseiten liegen auf GitHub Pages unter dem Repo-Namen. Wer den Pfad von Anfang an mittestet, findet kaputte Links vor dem Deploy.

## D-06 · 2026-12-01 · Auftrag

**Frage:** Lizenz und Hinweis?
**Entscheid:** Code unter MIT (`LICENSE`), Texte und Daten unter CC BY 4.0 (`LICENSE-DATA.md`) mit den Quellen aus `data/meta.json`. Footer und README: «Lernhilfe, keine Anlageberatung. Börsenwerte Stand 30.11.2026». Das Datum kommt aus `meta.asOf` (Format `TT.MM.JJJJ`, Claude). Im README steht es zwischen den Markern `<!-- asof -->` und `<!-- /asof -->`; `data:update` schreibt es nach, und ein Test prüft, dass es zu `meta.asOf` passt.
**Grund:** Auftrag. Der Test verhindert ein veraltetes Datum im README.

## D-07 · 2026-12-01 · Claude

**Frage:** In welcher Sprache sind Projektdateien, Code und Commits?
**Entscheid:** CLAUDE.md, PROGRESS.md, DECISIONS.md und README auf Deutsch (Schweizer Schreibweise), weil der Auftraggeber sie liest. Code-Kommentare und Commit-Texte auf Englisch wie in Forward First. Alles, was die App zeigt, auf Deutsch in Du-Form.
**Grund:** Lesbar für den Auftraggeber, im Code der Stil des Schwesterprojekts.

## D-08 · 2026-12-01 · Claude

**Frage:** Wie werden die Daten eingebunden und geprüft?
**Entscheid:** `data/companies.json` und `data/meta.json` bleiben die einzige Quelle und werden zur Build-Zeit importiert, ohne Fetch. Die TypeScript-Typen in `src/lib/data/types.ts` folgen `data/README.md`. Zwei reine Prüfungen: `checkShape` (Struktur: Felder, Typen, keine unbekannten Felder) und `validateData` (Konsistenz, D-09). Beide laufen in Vitest und in `data:update` vor dem Schreiben; der Browser bekommt die Daten ohne Laufzeitprüfung. Das kanonische Dateiformat ist `JSON.stringify(daten, null, 2)` plus Zeilenumbruch, genau wie geliefert. Prettier ignoriert `data/`, ein Test prüft das Format.
**Grund:** Fehler fallen bei `npm run check` auf, nicht beim Lernen. Das feste Format hält die Diffs von `data:update` klein.

## D-09 · 2026-12-01 · Claude

**Frage:** Welche Regeln muss der Datensatz erfüllen?
**Entscheid:** Fehler (Test rot): IDs eindeutig und als Slug; pro Deck Ränge 1 bis n lückenlos mit n = `meta.decks.<deck>.ranked`; Börsenwerte nach Rang nicht steigend, Gleichstände erlaubt (heute 7, z.B. Allwyn, PSP und Barry Callebaut mit je 8.1 Mrd. USD); nur `ranked` hat einen Rang; `ranked` und `aiBonus` haben einen Börsenwert, `private` keinen; jede private Bewertung hat eine Notiz und mindestens eine Quelle; private Firmen ohne Bewertung haben einen Umsatzhinweis und eine Quelle; KI-Stationen, Quellen, Branchen und Länder sind gültig und ohne Doppel; `aiBonus` hat eine KI-Rolle; das Deck passt zum Land (ch = CH, us = US, world = weder CH noch US); 2–3 Fakten; kein ß; die Anker aus `src/config.ts` gibt es im richtigen Deck mit Börsenwert. Warnung (im Bericht, Test bleibt grün): eine KI-Bonus-Firma ist grösser als die kleinste Firma der Rangliste ihres Decks und gehört dann vielleicht in die Rangliste.
**Grund:** Gerundete Werte können gleich sein, darum «nicht steigend» statt «fallend». Die Warnung ist eine inhaltliche Frage, kein Datenfehler.

## D-10 · 2026-12-01 · Claude

**Frage:** Wie werden die Börsenwerte aktualisiert?
**Entscheid:** `npm run data:update -- <export.csv> [weitere.csv]` liest CSV-Exporte von companiesmarketcap.com. Die Spalten erkennt das Skript an der Kopfzeile (Gross- und Kleinschreibung egal): `Name`, `Symbol`, `marketcap`, optional `country`; Werte in USD, auch in der Schreibweise «$3.9 T». Zuordnung pro Firma: (1) fester Eintrag in `DATA_UPDATE.symbols` in `src/config.ts`, (2) Symbol aus dem Ticker (z.B. «ROG · SIX» → `ROG.SW`), (3) Name oder Alias. Danach: `marketCapUsdBn` in Mrd. USD mit einer Nachkommastelle, Ränge pro Deck neu (bei Gleichstand bleibt die bisherige Reihenfolge), `asOf` (`--as-of`, sonst heute), `asOfNote` aus einer Vorlage, Datum im README, mit `--usd-chf` optional der Kurs. Geschrieben wird nur, wenn jede kotierte Firma gefunden wurde, kein Wert um mehr als Faktor 3 springt (sonst `--accept-jumps`) und `validateData` keine Fehler meldet; `--dry-run` schreibt nie. Der Bericht listet nicht gefundene Firmen, Sprünge, Warnungen und Kandidaten: Firmen aus der CSV, die nicht im Datensatz sind, aber grösser als die kleinste Firma der Rangliste ihres Decks. Kandidaten werden nie eingebaut, sondern als Vorschlag mit Quelle in `PROGRESS.md` übernommen. Bekannte Ausschlüsse (TE Connectivity: Sitz seit 2024 Irland, laut `meta.decks.ch.definition`) stehen in `DATA_UPDATE.excluded`.
**Grund:** Auftrag: CSV statt Netz, keine Netzaufrufe im Build oder in CI. Die Build-Sandbox erreicht companiesmarketcap.com nicht; das CSV-Format (Rank, Name, Symbol, marketcap, price (USD), country) ist aus öffentlichen Ableitungen bekannt, aber nicht an einer echten Datei geprüft. Der erste echte Lauf ist darum ein `--dry-run`, und der Bericht zeigt jede Zuordnung.

## D-11 · 2026-12-01 · Auftrag

**Frage:** Woran misst man die Grösse einer Firma?
**Entscheid:** Anker pro Deck in `src/config.ts` (`DECK_ANCHORS`): Schweiz UBS und Nestlé, USA Apple und JPMorgan, Welt TSMC und HSBC. Im Deck «Alle» gelten die Anker des Decks der jeweiligen Karte (Claude, änderbar).
**Grund:** Auftrag. Für «Alle» nennt der Auftrag keine Anker; eine Schweizer Karte bleibt am besten mit UBS und Nestlé vergleichbar.

## D-12 · 2026-12-01 · Claude

**Frage:** Wie und auf welchen Geräten wird getestet?
**Entscheid:** Vitest für reine Logik in `src/lib` (Coverage ≥ 90 % Zeilen) und für die Daten. Playwright gegen den gebauten Stand (`astro preview`, mit Basis-Pfad) in vier Projekten: `webkit-iphone` (390 × 844, iPhone-Profil mit Touch), `webkit-ipad` (820 × 1180), `chromium-1440` (1440 × 900) und `chromium-390` (390 × 844 mit Touch; läuft auch in der Sandbox, die kein WebKit hat). Jede Seite wird mit axe (WCAG 2.2 AA) und auf horizontalen Scroll geprüft. Traces nur in CI und nur bei Fehlern.
**Grund:** Auftrag Phase 6 (390 WebKit, 820, 1440). Die Sandbox hat nur Chromium; WebKit läuft in CI.

## D-13 · 2026-12-01 · Claude

**Frage:** Was prüft die CI?
**Entscheid:** `.github/workflows/ci.yml` auf `ubuntu-24.04`: Node aus `.nvmrc`, `npm ci`, `npm run check`, `npm run build`, Playwright mit Chromium und WebKit, Testergebnisse als Artefakt bei Fehlern. Läuft bei jedem Push auf `main` und `claude/**`, bei Pull Requests und von Hand. Netz nur für `npm ci` und den Browser-Download von Playwright.
**Grund:** Wie Forward First. Ubuntu 24.04, weil die Playwright-Browser dort sicher verfügbar sind.

## D-14 · 2026-12-01 · Claude

**Frage:** Astro schickt beim Build anonyme Nutzungsdaten (Telemetrie), auch in CI. Passt das zu «keine Netzaufrufe im Build oder in CI»?
**Entscheid:** Nein, die Telemetrie ist aus: `astro.config.mjs` setzt `ASTRO_TELEMETRY_DISABLED=1`, bevor Astro etwas senden kann (gilt für build, preview, sync, dev und check, lokal und in CI); die CI setzt die Variable zusätzlich. Netz gibt es nur für `npm ci` und den Browser-Download von Playwright in CI.
**Grund:** Auftrag («Keine Netzaufrufe im Build oder in CI»). Astro sendet die Daten erst, nachdem es die Config geladen hat; darum genügt die Zeile dort.

## D-15 · 2026-12-01 · Auftraggeber

**Frage:** Die Texte in `data/` schreiben «20%» und «100'000», die App «20 %» und «100’000». Angleichen beim Anzeigen oder in den Daten?
**Entscheid:** Einmal in den Daten. `normalizeText` (`src/lib/data/text.ts`) macht aus einem Apostroph zwischen Ziffern ein ’ und setzt vor ein % nach einer Ziffer ein geschütztes Leerzeichen (U+00A0), wie in Forward First. Es ersetzt nur vorhandene Zeichen, fügt keine Tausendertrennzeichen ein und lässt IDs, Ticker, Codes, URLs und Daten in Ruhe. `npm run data:normalize` wendet die Funktion auf alle Textfelder an (erster Lauf: 35 Texte); `data:update` wendet dieselbe Funktion auf die CSV-Namen und auf alles an, was es schreibt. `npm run check` endet mit Exit ≠ 0, solange «\d%» oder «\d'\d» in einem Textfeld steht.
**Grund:** Öffentliche JSON-Daten und App stimmen überein, und Fehler fallen beim Build auf statt beim Lernen.

## D-16 · 2026-12-01 · Auftraggeber

**Frage:** companiesmarketcap.com rechnet die chinesischen Grossbanken uneinheitlich (ICBC über `1398.HK`, CCB über `601939.SS`); bei uns ist ICBC dadurch die kleinste der vier. Wie werden ICBC, CCB, ABC und BOC bewertet?
**Entscheid:** Alle vier einheitlich: A-Aktien × A-Kurs + H-Aktien × H-Kurs, in USD zu den CFETS-Mittelkursen desselben Tages, Stichtag 30.11.2026 (USD/CNY 6.7080, HKD/CNY 0.85656, daraus USD/HKD 7.8313). Ergebnis in Mrd. USD: ICBC 447.0, ABC 391.8, CCB 351.1, BOC 324.4 (vorher 350.0, 405.3, 485.7, 353.7). Welt-Deck neu: 6 ICBC, 7 CXMT, 8 Tencent, 9 ABC, 10 CCB, 11 BOC; ab Rang 12 unverändert. Keine Kartenaussage «grösste Bank der Welt» nach Börsenwert; belegt ist nur, dass ABC am 4.9.2025 ICBC erstmals überholte und die Führung danach wechselte.
**Umsetzung (Claude):** Die Eingaben (Aktien, Kurse, Devisen, Quellen, Vorbehalte) stehen in `data/ah-listings.json`, einer dritten Eingabedatei neben `companies.json` und `meta.json` (ergänzt D-08). `npm run data:ah` rechnet, zeigt die Rechnung und ordnet neu. `validateData` prüft, dass das Datum zu `meta.asOf` passt und `companies.json` genau die gerechneten Werte enthält. `data:update` übernimmt diese Firmen nie aus der CSV: Es rechnet sie aus der Datei, wenn deren Stand zum neuen Stand passt, und sperrt sonst.
**Grund:** companiesmarketcap.com multipliziert alle Aktien mit dem Kurs einer einzigen Klasse: bei ICBC mit dem H-Kurs (ergibt genau die alten 350.0), bei CCB, ABC und BOC mit dem A-Kurs; die A-Aktien kosten hier 37–42 % mehr als die H-Aktien. Ein Vergleich ist nur fair, wenn alle Banken mit beiden Aktienklassen zum gleichen Stichtag gerechnet werden. Die eigene Datei hält die Rechnung nachvollziehbar und schützt sie vor dem nächsten CSV-Import.

## D-17 · 2026-12-01 · Auftraggeber

**Frage:** Wie geht es nach Phase 0 weiter?
**Entscheid:** Die Daten sind eingefroren, bis die App läuft; die übrigen A+H-Titel bleiben eine Notiz. Phase 1 baut das Design-System und 2–3 Kernscreens und endet mit dem einzigen Stopp: iPhone-Screenshots bei 390 × 844. Nach dem OK laufen die Phasen 2–5 am Stück, ohne Zwischenstopp und ohne Modellwechsel. Gebaut wird nur, was im Auftrag steht, ausser es macht das Lernerlebnis deutlich besser; Ideen kommen als eine Zeile in `PROGRESS.md`. Tests: Lernlogik und Datenprüfung bleiben, für die Oberfläche genügt ein Smoke-Test pro Modus; 100 % Coverage ist kein Ziel mehr (die Schwelle von 90 % Zeilen in `src/lib` bleibt). Berichte haben höchstens fünf Zeilen: was fertig ist, was offen ist, was gebraucht wird.
**Grund:** Schneller zu einer laufenden App; Prüfungen dort, wo Fehler teuer sind.

## D-18 · 2026-12-01 · Claude

**Frage:** Wie setzt Phase 1 den Auftrag gestalterisch um?
**Entscheid:** Tokens von Forward First 1:1 plus eine App-Schicht, die nur zuordnet: Schweiz teal, USA blau, Welt violett, Alle schwarz, KI orange, gewusst grün (Text `--ff-good-text-strong`, damit der Kontrast auf hellem Grün ≥ 4.5 ist), nochmal amber; Glas für Kopf- und Tab-Leiste; Federn als CSS-`linear()` (spring 680 ms mit 4 % Überschwingen, gentle 540 ms ohne), bei reduzierter Bewegung 0 ms. iPhone-Layout: oben Deck-Wahl als Segmented Control, Filter-Knopf und Rundenbalken (gewusst, nochmal, offen) mit «3 / 54»; die Karte füllt den ersten Screen (höchstens 540 px), die nächste schaut darunter hervor; Bewertungsleiste (Rückgängig, Nochmal ←, Gewusst →) fest über den sechs Modus-Tabs; Filter und Einstellungen im Sheet; der Hinweis-Footer liegt unter dem ersten Screen. Grössenbalken: Bereich pro Deck aus den Daten, auf 1-2-5 gerundet (Schweiz 5–500 Mrd., USA 20 Mrd.–10 Bio., Welt 20 Mrd.–2 Bio., Alle 5 Mrd.–10 Bio.); Beschriftung an Zehnerpotenzen und Enden, ohne Überlappung; Anker als Striche mit Namen; Vergleich mit dem grössennächsten Anker («≈ 2.8× UBS», «≈ 1/17 von UBS», innerhalb ±5 % «≈ so gross wie UBS»); private Bewertungen gestrichelt mit Datum aus der Notiz; ohne Bewertung kein Balken, sondern der Umsatzhinweis; log oder linear im Sheet (`SIZE_BAR` in `src/config.ts`). Rückseite: Wert in JetBrains Mono, bei der Schweiz zusätzlich in Franken, Rang und Vergleich als Chips, Balken, Was, Fakten, KI-Kette, Merksatz, Quellen. Styleguide unter `/styleguide/`.
**Grund:** Auftrag (Design, Feedback 2–4), Daumenzone, WCAG 2.2 AA (axe ohne Befund in allen Zuständen).

## D-19 · 2026-12-01 · Auftraggeber

**Frage:** Was ändert sich nach den Screenshots von Phase 1?
**Entscheid:** Vier kleine Änderungen, ohne eigenen Stopp, zusammen mit Phase 2: (1) Die Vorderseite nennt nur Deck und Ort, keinen Rang; Rang und Gruppe stehen auf der Rückseite. (2) Der Merksatz steht direkt unter dem Einleitungssatz, vor den Fakten. (3) Der Grössenbalken beschriftet alle 1-2-5-Werte, wo Platz ist (Schweiz 5 · 10 · 20 · 50 · 100 · 200 · 500): zuerst die Enden, dann die Zehnerpotenzen, dann 2er und 5er, solange zwei Beschriftungen mindestens 6 px auseinander liegen (Breite geschätzt: JetBrains Mono 10 px ≈ 6.2 px pro Zeichen). (4) Die Tab-Leiste ist deckender (`--glass-bg-strong`, 95 % statt 78 %).
**Grund:** OK für Phase 1 mit diesen Änderungen.

## D-20 · 2026-12-01 · Auftrag, Details Claude

**Frage:** Wie funktioniert die Lernlogik (Phase 2)?
**Entscheid:**

- **Runde:** Deck und Filter bestimmen die Karten; die Runde hat eine feste Grösse, jede Karte kommt genau einmal, der Zähler («3 / 54») wächst nie (Auftrag).
- **Wiederholung:** Nach der Runde kommen die «Nochmal»-Karten als Stapel, jede genau einmal («12 Karten nochmal üben?»). Bleiben danach Karten auf «nochmal», gibt es einen kürzeren Stapel; jederzeit geht auch «Neue Runde» (Auftrag; mehrere Stapel: Claude).
- **Leitner-Boxen 1–3** pro Firma, über Runden und Decks: eine neue Karte hat keine Box; gewusst → eine Box höher (neu → 2, höchstens 3), nochmal → Box 1. «Nur Lücken» nimmt Box 1 und 2 (Auftrag; Regeln: Claude).
- **Reihenfolge einer neuen Runde:** Box 1, neue Karten, Box 2, Box 3; innerhalb einer Box nach Rang oder, mit der Einstellung «Gemischte Reihenfolge» aus v1, gemischt (Standard aus) (Claude).
- **Rückgängig:** mehrere Schritte innerhalb des laufenden Stapels; Karte, Ergebnis und Box sind danach wie vorher. Der Verlauf wird nicht gespeichert und endet mit dem Stapel (Auftrag: «Rückgängig für den letzten Wisch»; mehrere Schritte: Claude).
- **«Nur blättern»:** vor und zurück ohne Bewertung; Boxen und Ergebnisse bleiben unberührt (Auftrag).
- **Speicher:** `localStorage`, Schlüssel `boersen-atlas`, Version 1: Deck, Filter, Einstellungen, Boxen mit Zählern pro Firma, die laufende Runde und der Rekord von «Grösser?». Beim Laden wird alles geprüft; Unbekanntes und Kaputtes fällt weg. Eine gespeicherte Runde gilt nur für dieselben Deck- und Filterwerte. Ist der Speicher gesperrt, läuft alles im Arbeitsspeicher weiter, und das Filter-Sheet sagt es. «Lernstand zurücksetzen» braucht zwei Tipps (Claude).
  **Grund:** Auftrag (Feedback 1, Filter, Lernstand). Box 1 zuerst, weil dort die Lücken liegen; neue Karten vor Box 2 und 3, damit jede Firma bald einmal kommt. Reine Funktionen in `src/lib/learn/` mit Unit-Tests: Zähler wächst nie, jede Nochmal-Karte kommt genau einmal zurück, Boxen, Undo, Blättern, Filter, Speicher mit Fallback.

## D-21 · 2026-12-01 · Claude

**Frage:** Wie fühlt sich der Karten-Stapel an (Phase 3)?
**Entscheid:**

- **Ziehen:** Pointer Events; ein Zug beginnt nach 8 px, mehr senkrecht als waagrecht heisst Scrollen (`touch-action: pan-y`). Die Karte hängt am Finger (Drehpunkt auf Fingerhöhe) und kippt mit dem Weg (16° pro Kartenbreite, höchstens 12°). Das Label erscheint mit dem Fortschritt zur Schwelle, grün «Gewusst» oder amber «Nochmal», beim Blättern «Weiter» oder «Zurück»; auf langen Rückseiten bleibt es unter dem Kopf im Blick. Die nächste Karte liegt dahinter (12 px tiefer, 94 %) und kommt beim Ziehen hoch.
- **Schwelle:** 30 % der Kartenbreite oder ein Wisch mit mindestens 550 px/s über mindestens 24 px (Tempo der letzten 100 ms; das Loslassen zählt mit, Stillhalten ist kein Wisch). Sonst federt die Karte mit dem Tempo des Loslassens zurück: eigene gedämpfte Feder (Steifigkeit 420, Dämpfung 32, Dämpfungsgrad 0.78).
- **Wegfliegen:** Die App geht sofort zur nächsten Karte; eine Kopie fliegt auf einer eigenen Ebene hinaus (mindestens 1’600 px/s, beschleunigt). Schnelle Bewertungen warten so nie auf eine Animation. Buttons und Tasten nehmen denselben Weg.
- **Rückgängig:** Die Karte kommt von der Seite zurück, auf die sie ging; die Karte davor sinkt nach hinten.
- **Tasten wie in v1:** → gewusst, ← nochmal, Leertaste oder Enter dreht, Z oder ⌫ macht rückgängig. Das Sheet nennt sie, nur bei Maus und Tastatur.
- **Ticker und Marker:** Beim ersten Umdrehen rollen die Ziffern des Werts (und des Frankenwerts) von 0 hoch, um 45 ms versetzt; Screenreader lesen den Wert als Text. Der Marker gleitet vom linken Ende an seinen Platz, die Füllung folgt; log ↔ linear gleitet ebenso.
- **Danach:** Die Seite springt nach oben, damit die nächste Karte ganz sichtbar ist; Screenreader hören «Gewusst. Nächste Karte: …».
- **Reduzierte Bewegung:** Die Karte folgt dem Finger, aber ohne Federn, Flug und Rollen.
  Alle Zahlen stehen in `SWIPE` (`src/config.ts`).
  **Grund:** Auftrag (Feedback 1, Design: Federn statt linearer Übergänge, Ticker, Marker). Die fliegende Kopie trennt Zustand und Animation: kein verschluckter Doppeltipp, keine verlorene Bewertung.

## D-22 · 2026-12-01 · Auftrag, Details Claude

**Frage:** Wie funktionieren die übrigen Modi (Phase 4)?
**Entscheid:**

- **Auswahl:** Alle Modi zeigen die Auswahl aus Deck und Filtern, auch Übersicht und KI-Kette. Falsche Antworten kommen aus dem ganzen Deck (bei «Alle» aus allen Decks), wie in v1.
- **Wer bin ich?:** Beschreibung und Fakten mit geschwärztem Namen, dazu Branche, Land und Grösse; vier Namen, aus derselben Branche zuerst. Geschwärzt werden Name und Aliasse als ganze Wörter, auch im Genitiv («Roches»); Kürzel bis drei Zeichen nur in genau dieser Schreibweise. In v1 schwärzte «ST» auch «Chiphersteller». Die Antwort verschiebt die Leitner-Box wie eine Bewertung (v1).
- **Grösser?:** Zwei Firmen mit Börsenwert oder Bewertung, 1.2× bis 40× auseinander (v1). Die Kacheln zeigen das Deck, aber keinen Rang, der die Antwort verriete. Danach rollen die Werte hoch, zwei Balken zeigen das Verhältnis, und eine Kachel öffnet ihre Karte. Die Serie gilt pro Besuch, der Rekord wird gespeichert.
- **Quiz:** Was macht …? (Gewicht 2), Hauptsitz oder bei Welt-Firmen Land (1), Grösse (2, falls bekannt), KI-Rolle (2, falls vorhanden); Gewichte aus v1. Grössen-Antworten stehen aufsteigend und sind auf zwei Stellen gerundet; v1 zeigte exakte Vielfache, die die Antwort verrieten.
- **Wiederholung:** Eine Firma kommt erst wieder, wenn acht andere dran waren, sofern genug da sind.
- **Übersicht:** Grössen-Karte als Treemap (squarified; Fläche = Börsenwert, gestrichelt = letzte Bewertung, Tippen öffnet die Karte; Firmen ohne Bewertung stehen darunter) und Liste mit Suche (ohne Akzente, alle Wörter), Sortierung nach Rang, Wert oder Name und dem Stand der Box (Lücke, Fast, Sitzt). Die Treemap ist ein Bild mit Beschreibung; mit Tastatur und Screenreader öffnet die Liste jede Karte.
- **KI-Kette:** Die 13 Stationen aus `meta.aiChain` als Weg, die Firmen als Chips nach Grösse; voll = Hauptrolle (erste Station), Umriss = weitere Rolle.
- **Karte ansehen:** Sheet mit der Rückseite; der Hintergrund ist inert, der Fokus geht danach zurück.
- **Tasten wie in v1:** 1–4 antworten, Enter oder → geht weiter.
- **Was gespeichert wird:** Punkte («Richtig 3 von 5», Serie) gelten pro Besuch; gespeichert wird nur der Rekord. Der Modus wird nicht gespeichert, die App startet immer mit den Karten.
  Zahlen in `DUEL` und `QUIZ` (`src/config.ts`).
  **Grund:** Auftrag («Modi»), Logik aus v1 mit zwei Korrekturen (Schwärzen, Grössen-Antworten). Eine Auswahl für alle Modi ist leichter zu verstehen als Ausnahmen pro Modus.

## D-23 · 2026-12-01 · Auftrag, Details Claude

**Frage:** Wie wird die App installierbar und offline nutzbar, und wie kommt sie auf GitHub Pages (Phase 5)?
**Entscheid:**

- **Manifest:** `public/manifest.webmanifest` mit relativen Pfaden, passend zu jedem Basis-Pfad: «Börsen-Atlas», `display: standalone`, Farbe der Fläche (#f4f5f7), Icons 192, 512 und maskable 512. Für iOS zusätzlich `apple-touch-icon` (180 px), `apple-mobile-web-app-capable`, Titel und eine helle Statusleiste («default»). Die Safe Areas waren schon berücksichtigt (Kopf, Tab-Leiste, Bewertungsleiste, Sheets).
- **Icons:** das Motiv des Favicons (drei Balken in Teal, Blau, Violett auf Tinte), randlos; die maskable Variante auf 80 %. Quellen in `src/pwa/*.svg`; `npm run icons` zeichnet die PNGs mit Playwright. Die PNGs sind eingecheckt, Build und CI zeichnen nichts.
- **Service Worker von Hand** (`src/pwa/sw.js`), ohne Library. Der Build schreibt `dist/sw.js` (Integration in `astro.config.mjs`, Liste aus `src/lib/pwa.ts`): alle gebauten Dateien ausser Quellkarten, `.woff` und Schrift-Teilmengen für Kyrillisch, Griechisch und Vietnamesisch, heute 28 Dateien mit 549 KB. Die Version ergibt sich aus dem Inhalt aller Dateien und des Workers.
- **Ablauf:** Bei der Installation wird alles gespeichert, bei der Aktivierung werden alte Versionen gelöscht. Seiten kommen zuerst aus dem Netz, nach 3 s oder offline aus dem Speicher. Dateien kommen aus dem Speicher (ihre Namen tragen einen Inhalts-Hash), sonst aus dem Netz und werden gespeichert. Das Nachschlagen ignoriert «Vary», weil Skripte und Schriften mit Origin-Header angefragt werden. Ohne das fand die Vorschau offline nichts. Registriert wird nur im Produktions-Build, nach dem Laden.
- **Updates:** Ein neuer Deploy ändert `sw.js`; der neue Worker übernimmt sofort (`skipWaiting`, `clients.claim`), und die nächste Seite kommt frisch aus dem Netz.
- **GitHub Pages:** `.github/workflows/pages.yml` bei jedem Push auf `main` und von Hand: `npm ci`, `npm run check`, `npm run build`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`. Die e2e-Tests laufen im selben Push in `ci.yml`. Einmalige Einstellung: Settings → Pages → Source «GitHub Actions»; die Umgebung `github-pages` veröffentlicht nur von `main`.
- **Offline-Test:** in Chromium, weil Playwright Service Worker nur dort offline steuert. Er prüft Manifest und Icons, wartet, bis der Worker die Seite übernimmt, lädt ohne Netz neu und prüft Schriften, eine Bewertung und die Übersicht.
  **Grund:** Auftrag (Phase 5: PWA mit Manifest, Icons, Service Worker und Safe Areas, GitHub Pages, keine schweren Libraries, keine Netzaufrufe im Build). Der Offline-Speicher bleibt klein, weil die Texte nur lateinische Zeichen brauchen.
