# Fortschritt

Arbeitsbranch: `claude/boersen-atlas-redesign-5411kd`. Auftrag: `docs/MASTER_PROMPT.md`. Arbeitsweise ab Phase 1 (D-17): Daten eingefroren; einziger Stopp nach Phase 1 mit iPhone-Screenshots; danach Phasen 2–5 am Stück ohne Modellwechsel; Berichte höchstens fünf Zeilen.

| Phase | Inhalt                                                                                                                                                         | Modell · Effort  | Status        |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------- |
| 0     | Setup: Gerüst und Tooling aus Forward First, CLAUDE/PROGRESS/DECISIONS, Daten-Typen und Tests, CI                                                              | Opus 5.5 · high  | erledigt      |
| 1     | Design-System: Tokens, Karte (Vorder- und Rückseite), Grössenbalken, Fortschritt, Navigation, Styleguide-Seite. **Stopp:** Screenshots bei 390 px, OK abwarten | Fable 5.2 · high | erledigt (OK) |
| 2     | Lernlogik: Runden, Leitner-Boxen, Undo, Filter, Speicher; Unit-Tests                                                                                           | Opus 5.5 · high  | erledigt      |
| 3     | Karten-Stapel mit Wischen, Flip, Ticker-Zahlen, Marker-Animation                                                                                               | Fable 5.2 · high | erledigt      |
| 4     | Übrige Modi, Übersicht mit Treemap, KI-Kette                                                                                                                   | Fable 5.2 · high | erledigt      |
| 5     | PWA, GitHub-Pages-Workflow, README mit Screenshots, Lizenzen                                                                                                   | Opus 5.5 · high  | erledigt      |
| 6     | Prüfung: `npm run check`, Playwright 390 (WebKit), 820 und 1440 inkl. axe und Wisch-Test, Daten-Konsistenz, Screenshots                                        | Opus 5.5 · xhigh | offen         |

## Nächster Schritt

Phasen 2–5 sind erledigt (am Stück, D-17; durchgehend mit Opus 5.5). Offen: Phase 6, die Schlussprüfung (Opus 5.5, xhigh). Vorher braucht es die Einstellung für GitHub Pages und einen Merge auf `main` (siehe «Repo-Einstellungen»).

## Stand Phase 5 (01.12.2026)

- Installierbar und offline (D-23): Manifest, Icons (Favicon-Motiv, maskable), Apple-Metadaten, handgeschriebener Service Worker, den der Build mit 28 Dateien (549 KB) füllt.
- GitHub Pages: `.github/workflows/pages.yml` prüft, baut und veröffentlicht bei jedem Push auf `main`.
- README mit sechs Screenshots (390 × 844, Faktor 2, ohne Personennamen), Bedienung, Installation aufs iPhone und Veröffentlichen.
- Behoben: Offline fand der Worker Skripte und Schriften nicht («Vary: Origin»); nach dem Laden ersetzte die App die oberste Karte einmal unnötig.
- Prüfungen: `npm run check` grün (159 Tests); Playwright in Chromium 390 und 1440 grün (26 Tests), mit Offline-Test.

## Stand Phase 4 (01.12.2026)

- Modi (D-22): Wer bin ich?, Grösser? (Serie, Rekord), Quiz (vier Fragearten), Übersicht mit Grössen-Karte (Treemap) und Liste (Suche, Sortierung, Box-Stand), KI-Kette mit 13 Stationen; jede Firma öffnet ihre Karte in einem Sheet.
- Korrekturen gegenüber v1: Schwärzen nur ganzer Wörter («ST» schwärzte «Chiphersteller»), Grössen-Antworten gerundet statt exakte Vielfache.
- Behoben: Eine Bewertung kurz vor dem Neuladen ging verloren (CI, WebKit iPad); das Filter-Sheet setzte den Fokus bei jedem Neuzeichnen auf «Schliessen».
- Prüfungen: `npm run check` grün (156 Tests); Playwright in Chromium 390 und 1440 grün, ein Smoke-Test pro Modus mit axe.

## Stand Phase 3 (01.12.2026)

- Karten-Stapel (D-21): Wischen mit Pointer Events und eigener Feder, Label grün oder amber, nächste Karte dahinter, Schwelle nach Weg oder Tempo, Rückfedern, Wegfliegen auf eigener Ebene, Rückgängig von der Seite, Tasten wie in v1, «Nur blättern» mit vor und zurück.
- Aufdecken: Ziffern rollen hoch (Ticker), der Marker gleitet an seinen Platz; reduzierte Bewegung ohne Animation.
- Prüfungen: `npm run check` grün (141 Tests); Playwright in Chromium 390 und 1440 grün, mit einem Wisch-Test (rechts, links, Rückfedern, Tasten, Rückgängig).

## Stand Phase 2 (01.12.2026)

- Änderungen nach dem OK zu Phase 1 (D-19): Vorderseite ohne Rang, Merksatz unter dem Einleitungssatz, Grössenbalken in 1-2-5-Schritten, Tab-Leiste deckender.
- Lernlogik (D-20) in `src/lib/learn/`: feste Runde, Wiederholungsstapel, Leitner-Boxen 1–3, Rückgängig über mehrere Schritte, «Nur blättern», Filter mit «Nur Lücken», Speicher mit Fallback. Rundenende mit Ergebnis, Angebot zur Wiederholung und Boxen des Decks.
- Prüfungen: `npm run check` grün (133 Tests); Playwright in Chromium 390 grün, mit einem Test für den ganzen Rundenablauf (Filter, Neuladen, Rundenende, Wiederholung, neue Runde).

## Stand Phase 1 (01.12.2026)

- Design-System (D-18): App-Tokens auf Forward First, Federn, Glas; Karte vorne und hinten mit eigener Höhe und 3D-Flip; Grössenbalken mit Skala pro Deck, Ankern, gestrichelter privater Bewertung, log/linear; Rundenbalken; Deck-Wahl; Bewertungsleiste; Tab-Leiste; Filter-Sheet; Styleguide unter `/styleguide/`.
- Kernscreens: Karten vorne, Karten hinten, Filter-Sheet. Die Runde ist noch eine Demo in Dateireihenfolge; die anderen Modi sind Platzhalter (Phase 2 und 4).
- Prüfungen: `npm run check` grün (119 Tests); Playwright in Chromium 390 und 1440 grün, mit axe in jedem Zustand.

Später, wenn die App läuft: A+H-Zahlen mit den HKEX-Monatsmeldungen für November 2026 gegenprüfen; die übrigen A+H-Titel im Welt-Deck bleiben eine Notiz (siehe «Offene Punkte»).

## Ideen (je eine Zeile, nicht gebaut)

Noch keine.

## Stand Phase 0 (01.12.2026)

- Eingaben übernommen: `data/`, `docs/prototype/`, `docs/feedback/` (ohne Bild-Metadaten), `docs/MASTER_PROMPT.md` (D-02).
- Gerüst wie Forward First: Astro 7.4 static mit Basis-Pfad `/Aktien-Lernkarten/`, TypeScript strict, Preact, ESLint, Prettier, Vitest mit Coverage, Playwright mit axe, Fonts selbst gehostet, Tokens 1:1 (D-03 bis D-05). Astro-Telemetrie aus (D-14).
- Daten: Typen, Strukturprüfung und Konsistenzregeln (D-08, D-09), Typografie der Texte (D-15), A+H-Bewertung der chinesischen Grossbanken (D-16); der Datensatz besteht alle Regeln ohne Warnung.
- `npm run data:update` mit Abgleich-Bericht, Sperren und Kandidatenliste (D-10); getestet mit synthetischen CSV-Dateien und einer 3-Zeilen-Beispiel-CSV (`tests/fixtures/cmc-3-rows.csv`), noch nie mit einem echten Export (die Sandbox erreicht companiesmarketcap.com nicht). Der erste echte Lauf: `--dry-run --verbose`, dann fehlende Symbole in `DATA_UPDATE.symbols` eintragen.
- Prüfungen: `npm run check` grün (105 Tests, 100 % Zeilen in `src/lib`); `npm run build` grün; Playwright in Chromium 390 und 1440 grün; CI auf GitHub grün, auch WebKit iPhone und iPad.
- CI: `.github/workflows/ci.yml` (D-13).

## Nacharbeiten zu Phase 0 (Antworten vom 01.12.2026)

- **Datenkorrekturen:** je ein Commit `fix(data): …`, Liste alt → neu unten.
- **Typografie in den Daten (D-15):** `npm run data:normalize` nach den Korrekturen über alles: 35 Texte (29 × «20 %», 6 × «100’000»). `npm run check` scheitert, solange «\d%» oder «\d'\d» in einem Textfeld steht; `data:update` wendet dieselbe Funktion an.
- **History geprüft:** Der gestrichene Satz aus dem Auftrag steht in keinem der Commits; beide Screenshots liegen in der ganzen History nur ohne Metadaten (keine eXIf-, tEXt-, iTXt-Blöcke); `main` auf GitHub enthält nur den Initial-Commit. Eine Bereinigung ist nicht nötig.
- **`data:update`:** Test mit 3-Zeilen-CSV inkl. `--dry-run` (Bericht, gesperrt, Exit-Code 1, nichts geschrieben). Der Bericht kürzt die Liste fehlender Firmen auf 30 und meldet, wenn eine CSV wohl nur einen Teil der Liste enthält.
- **Chinesische Grossbanken (D-16):** gerechnet mit den Kursen vom 30.11.2026 (unten).
- **Zweite Runde (Antworten vom 01.12.2026):** D-16 umgesetzt; CCB- und ICBC-Text nach S&P korrigiert; Verdict als zweite Quelle für OpenAI; «Umsatz nicht publiziert» bei MSC bestätigt.

## Datenkorrekturen (alt → neu)

1. **CATL** (`6fdf590`)
   - `catl.facts[1]`: «Zweitkotierung in Hongkong 2025 – grösster IPO jenes Jahres (USD 4.6 Mrd.).» → «Zweitkotierung in Hongkong im Mai 2025 (rund USD 5.3 Mrd.) – bis Dezember der grösste Börsengang des Jahres, dann von Medline (USD 6.26 Mrd.) übertroffen.»
   - Neue Quelle `medline-ipo`: [Il Sole 24 Ore, Dez. 2025](https://en.ilsole24ore.com/art/medline-raises-626-billion-largest-ipo-of-the-year-AIOoI5R).
2. **MSC** (`8a69e21`)
   - `msc.revenueNote`: «rund 21% der weltweiten Container-Kapazität» → «Umsatz nicht publiziert». Mit dem Wort «Umsatz», damit der Hinweis allein lesbar bleibt wie bei Rolex, Vitol und Trafigura (Claude; siehe Frage 2).
   - `msc.facts[2]`: «Gründer Gianluigi Aponte übergab Ende 2025 das Eigentum an seine Kinder Diego und Alexa.» → «Gründer Gianluigi Aponte übergab im 4. Quartal 2025 das Eigentum an seine Kinder Diego und Alexa (bekanntgegeben am 13.04.2026).»
   - Titel der Quelle `msc`: «MSC: Ownership transfer (April 2026)» → «MSC: Ownership transfer (4. Quartal 2025, bekanntgegeben am 13.04.2026)».
3. **Canva** (`776261d`)
   - Titel der Quelle `canva`: «Value Add VC: Canva $42B last price, $34.9B markdown (Okt. 2026)» → «… (Aug. 2026)». Wert und Notiz unverändert.
4. **SSI** (`d3fabb2`)
   - `ssi.valuation.note`: «letzte Bewertung (seit 2025)» → «Finanzierungsrunde April 2025 (USD 2 Mrd., angeführt von Greenoaks)».
   - `ssi.facts[1]`: «Nvidia stieg 2026 strategisch ein.» → «Nvidia ist seit 2025 beteiligt; im Juli 2026 kam eine Langfrist-Partnerschaft für Rechenleistung dazu.»
   - Neue Quellen `ssi-round-2025` ([TechCrunch, 12.04.2025](https://techcrunch.com/2025/04/12/openai-co-founder-ilya-sutskevers-safe-superintelligence-reportedly-valued-at-32b)) und `ssi-nvidia` ([AI Magazine, Juli 2026](https://aimagazine.com/news/safe-superintelligence-sutskever-nvidia-and-a-us-32bn-ai-b)); die bisherige Quelle `ssi` bleibt.
5. **OpenAI** (`6a9a980`)
   - `openai.valuation`: USD 852 Mrd., «Finanzierungsrunde März 2026 (USD 122 Mrd.)» → USD 1’250 Mrd., «Finanzierungsrunde November 2026 (erste Tranche; Runde noch offen)».
   - `openai.facts[1]`: «Bewertung USD 852 Mrd. nach der Rekordrunde im März 2026; vertraulicher IPO-Antrag seit Juni 2026.» → «Bewertung USD 852 Mrd. nach der Rekordrunde im März 2026 (November 2026: USD 1.25 Bio.); vertraulicher IPO-Antrag seit Juni 2026.»
   - Quelle `openai`: Dealroom (Tender Aug. 2026) → [OpenAI: Accelerating the next phase of AI](https://openai.com/en-US/index/accelerating-the-next-phase-ai/) (31.03.2026). Neue Quelle `openai-1-25t`: [SiliconANGLE, 06.11.2026](https://siliconangle.com/2026/11/06/openai-reportedly-raises-11b-in-new-funding-at-1-25t-valuation/).
6. **Typografie** (`c9f0587`, D-15): 35 Texte, z.B. `nestle.facts[2]` «Hält rund 20% an L'Oréal.» → «Hält rund 20 % an L'Oréal.», `sgs.facts[0]` «Rund 100'000 Mitarbeitende …» → «Rund 100’000 Mitarbeitende …». Alle Stellen: `git show c9f0587 -- data/companies.json`.
7. **Chinesische Grossbanken, A+H** (`5db5bb8`, D-16): `marketCapUsdBn` ICBC 350.0 → 447.0, ABC 405.3 → 391.8, CCB 485.7 → 351.1, BOC 353.7 → 324.4; Ränge im Welt-Deck ICBC 11 → 6, CCB 6 → 10, BOC 10 → 11 (ABC bleibt 9, CXMT 7, Tencent 8). Eingaben in `data/ah-listings.json`, 14 neue Quellen `ah-…` in `meta.json`.
8. **CCB** (`fea58b6`): `ccb.summary` «Zweitgrösste Bank der Welt nach Bilanzsumme – …» → «Drittgrösste Bank der Welt nach Bilanzsumme (nach ICBC und ABC) – …». Neue Quelle `sp-banks-2026` ([S&P Global, April 2026](https://www.spglobal.com/market-intelligence/en/news-insights/research/2026/04/the-worlds-largest-banks-by-assets-2026)).
9. **ICBC** (`6801a1b`): `icbc.summary` «(rund USD 7 Bio.)» → «(rund USD 7.6 Bio., Ende 2025)». Mit Komma statt einer zweiten Klammer in der Klammer (Claude). Quelle `sp-banks-2026`.
10. **OpenAI** (`f32814d`): zweite Quelle für die USD 1.25 Bio., `openai-verdict` ([Verdict, Nov. 2026](https://www.verdict.co.uk/openai-secures-11bn-funding/)).

## Chinesische Grossbanken (D-16), gerechnet

Stichtag 30.11.2026, Schlusskurse; Devisen: CFETS-Mittelkurs USD/CNY 6.7080, HKD/CNY 0.85656, daraus USD/HKD 7.8313. Börsenwert = A-Aktien × A-Kurs + H-Aktien × H-Kurs, in USD. `npm run data:ah` rechnet aus `data/ah-listings.json`; die Kontrollwerte des Auftraggebers stimmen auf die Nachkommastelle.

| Bank | A-Kurs CNY | H-Kurs HKD | A-Aktien        | H-Aktien        | A-Prämie | Wert Mrd. USD | vorher | Rang Welt |
| ---- | ---------- | ---------- | --------------- | --------------- | -------- | ------------- | ------ | --------- |
| ICBC | 9.00       | 7.69       | 269’612’212’539 | 86’794’044’550  | 37 %     | 447.0         | 350.0  | 11 → 6    |
| ABC  | 7.69       | 6.57 ¹     | 319’244’210’777 | 30’738’823’096  | 37 %     | 391.8         | 405.3  | 9         |
| CCB  | 12.33      | 10.17      | 21’183’061’579  | 240’417’319’880 | 42 %     | 351.1         | 485.7  | 6 → 10    |
| BOC  | 7.29       | 6.10       | 238’590’135’419 | 83’622’276’395  | 40 %     | 324.4         | 353.7  | 10 → 11   |

¹ Nur eine Quelle (Investing.com, Vortageskurs auf der Seite vom 01.12.2026).

- **Ursache der alten Werte:** companiesmarketcap.com multipliziert alle Aktien mit dem Kurs einer Klasse: ICBC mit dem H-Kurs (ergibt genau 350.0), CCB, ABC und BOC mit dem A-Kurs.
- **Aktienzahlen:** ICBC und ABC laut Mitteilungen vom September 2026; ihre geplanten A-Platzierungen hatten bis 30.11.2026 nur die Zustimmung der Börse (11.11.2026), die Registrierung bei der CSRC stand aus. CCB und BOC seit den Platzierungen 2025 unverändert (HKEX-Monatsmeldungen 2026).
- **Noch offen:** mit den HKEX-Monatsmeldungen für November 2026 gegenprüfen, sobald sie da sind; dann `data/ah-listings.json` anpassen und `npm run data:ah`.
- **Künftige Updates:** `data:update` übernimmt diese vier nie aus der CSV. Es rechnet sie aus `data/ah-listings.json`, wenn deren Stand zum neuen Stand passt, und sperrt sonst. Vor dem nächsten CSV-Update also zuerst die A- und H-Kurse zum neuen Stand eintragen.

## Offene Punkte

1. **Übrige A+H-Titel im Welt-Deck** haben dieselbe Schwäche: PetroChina (Rang 22), China Mobile (24), China Merchants Bank (41), China Shenhua (44), China Life (46), CATL (47) und Ping An (48). Auf den Rängen 44 bis 50 liegen die Werte nur 149 bis 162 Mrd. USD auseinander; eine einheitliche Rechnung kann die Top 50 verschieben. Vorschlag für `data:update`: A+H-Firmen markieren und beim CSV-Import warnen. Mit D-16 genügt es, sie mit Aktien und Kursen in `data/ah-listings.json` aufzunehmen; dann rechnet `data:ah` sie gleich wie die Banken.

## Notizen (gemeldet, nicht geändert)

1. **OpenAI:** Die OpenAI-Seite belegt die März-Runde (USD 852 Mrd.); die USD 1.25 Bio. stützen sich auf Berichte (SiliconANGLE nach Bloomberg, Verdict). Laut Verdict soll die Runde bis zu USD 20 Mrd. bringen; ursprünglich waren USD 30 Mrd. zu USD 1.4 Bio. geplant.
2. **SSI:** AI Magazine schreibt, Nvidia sei im Juli 2026 dazugekommen; eine Nvidia-Beteiligung meldete Reuters schon im April 2025. Die Karte passt zu beiden; die Partnerschaft selbst gab [NVIDIA am 27.07.2026](https://nvidianews.nvidia.com/news/ilya-sutskevers-safe-superintelligence-inc-and-nvidia-announce-long-term-strategic-partnership) bekannt.
3. **Aussagen, die mit den Kursen kippen können:** `apple.facts[1]` («aktuell die Nummer 1 der Welt»), `tesla.facts[2]` («Über 6× so viel wert wie Toyota», heute 6.5×), `astrazeneca.facts[2]` (AstraZeneca 284.9 und HSBC 284.8 knapp vor Shell 268.9). Heute stimmen sie. Vorschlag für später: solche Vergleiche nach jedem `data:update` automatisch prüfen und im Bericht melden.
4. **Geprüft vom Auftraggeber, unverändert:** die Bewertungen von Databricks, Stripe, Waymo, Anduril, ByteDance, Revolut, Ant Group und Mistral.

## Vorschläge: neue Firmen

Noch keine.

## Offene Fragen an den Auftraggeber

Keine.

## Repo-Einstellungen

- **Jetzt nötig:** Settings → Pages → «Build and deployment» → Source «GitHub Actions». GitHub legt dabei die Umgebung `github-pages` an, die nur vom Standard-Branch `main` deployen darf. Der erste Deploy kommt also mit dem Merge dieses Branches auf `main` (oder danach von Hand: Actions → Pages → «Run workflow»).
- Die CI läuft in öffentlichen Repos ohne Einstellung.
