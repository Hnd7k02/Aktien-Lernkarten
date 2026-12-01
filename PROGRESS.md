# Fortschritt

Arbeitsbranch: `claude/boersen-atlas-redesign-5411kd`. Auftrag: `docs/MASTER_PROMPT.md`. Arbeitsweise: Phasen; vor jedem Modellwechsel stoppen; nach Phase 1 Stopp für Screenshots und OK.

| Phase | Inhalt                                                                                                                                                         | Modell · Effort  | Status                        |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------- |
| 0     | Setup: Gerüst und Tooling aus Forward First, CLAUDE/PROGRESS/DECISIONS, Daten-Typen und Tests, CI                                                              | Opus 5.5 · high  | erledigt; Banken offen (D-16) |
| 1     | Design-System: Tokens, Karte (Vorder- und Rückseite), Grössenbalken, Fortschritt, Navigation, Styleguide-Seite. **Stopp:** Screenshots bei 390 px, OK abwarten | Fable 5.2 · high | offen                         |
| 2     | Lernlogik: Runden, Leitner-Boxen, Undo, Filter, Speicher; Unit-Tests                                                                                           | Opus 5.5 · high  | offen                         |
| 3     | Karten-Stapel mit Wischen, Flip, Ticker-Zahlen, Marker-Animation                                                                                               | Fable 5.2 · high | offen                         |
| 4     | Übrige Modi, Übersicht mit Treemap, KI-Kette                                                                                                                   | Fable 5.2 · high | offen                         |
| 5     | PWA, GitHub-Pages-Workflow, README mit Screenshots, Lizenzen                                                                                                   | Opus 5.5 · high  | offen                         |
| 6     | Prüfung: `npm run check`, Playwright 390 (WebKit), 820 und 1440 inkl. axe und Wisch-Test, Daten-Konsistenz, Screenshots                                        | Opus 5.5 · xhigh | offen                         |

## Nächster Schritt

Phase 1 (Design-System) mit **Claude Fable 5.2, Effort high**. Vor dem Start das Modell wechseln. Am Ende von Phase 1: Screenshots bei 390 px, dann Stopp bis zum OK.

Grundlage für Phase 1: Tokens in `src/styles/tokens.css` (1:1 Forward First), Basis in `src/styles/base.css`, Layout `src/layouts/BaseLayout.astro`, Zahlenformate in `src/lib/format.ts` (`fmtBn`, `fmtUsdBn`, `fmtChfBn`, `fmtFactor`), Daten über `src/lib/data` (`COMPANIES`, `META`, `sizeUsdBn`), Anker in `src/config.ts`. Die Startseite ist nur ein Platzhalter.

Offen für Opus (sobald die Kurse da sind, z.B. zu Beginn von Phase 2): die chinesischen Grossbanken nach D-16 rechnen, siehe unten.

## Stand Phase 0 (01.12.2026)

- Eingaben übernommen: `data/`, `docs/prototype/`, `docs/feedback/` (ohne Bild-Metadaten), `docs/MASTER_PROMPT.md` (D-02).
- Gerüst wie Forward First: Astro 7.4 static mit Basis-Pfad `/Aktien-Lernkarten/`, TypeScript strict, Preact, ESLint, Prettier, Vitest mit Coverage, Playwright mit axe, Fonts selbst gehostet, Tokens 1:1 (D-03 bis D-05). Astro-Telemetrie aus (D-14).
- Daten: Typen, Strukturprüfung und Konsistenzregeln (D-08, D-09), Typografie der Texte (D-15); der Datensatz besteht alle Regeln ohne Warnung.
- `npm run data:update` mit Abgleich-Bericht, Sperren und Kandidatenliste (D-10); getestet mit synthetischen CSV-Dateien und einer 3-Zeilen-Beispiel-CSV (`tests/fixtures/cmc-3-rows.csv`), noch nie mit einem echten Export (die Sandbox erreicht companiesmarketcap.com nicht). Der erste echte Lauf: `--dry-run --verbose`, dann fehlende Symbole in `DATA_UPDATE.symbols` eintragen.
- Prüfungen: `npm run check` grün (89 Tests, 100 % Zeilen in `src/lib`); `npm run build` grün; Playwright in Chromium 390 und 1440 grün; CI auf GitHub grün, auch WebKit iPhone und iPad.
- CI: `.github/workflows/ci.yml` (D-13).

## Nacharbeiten zu Phase 0 (Antworten vom 01.12.2026)

- **Datenkorrekturen:** je ein Commit `fix(data): …`, Liste alt → neu unten.
- **Typografie in den Daten (D-15):** `npm run data:normalize` nach den Korrekturen über alles: 35 Texte (29 × «20 %», 6 × «100’000»). `npm run check` scheitert, solange «\d%» oder «\d'\d» in einem Textfeld steht; `data:update` wendet dieselbe Funktion an.
- **History geprüft:** Der gestrichene Satz aus dem Auftrag steht in keinem der Commits; beide Screenshots liegen in der ganzen History nur ohne Metadaten (keine eXIf-, tEXt-, iTXt-Blöcke); `main` auf GitHub enthält nur den Initial-Commit. Eine Bereinigung ist nicht nötig.
- **`data:update`:** Test mit 3-Zeilen-CSV inkl. `--dry-run` (Bericht, gesperrt, Exit-Code 1, nichts geschrieben). Der Bericht kürzt die Liste fehlender Firmen auf 30 und meldet, wenn eine CSV wohl nur einen Teil der Liste enthält.
- **Chinesische Grossbanken (D-16):** offen, Kurse fehlen (unten).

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

## Offen: chinesische Grossbanken (D-16)

Die Methode steht (A-Aktien × A-Kurs + H-Aktien × H-Kurs, in USD, Stichtag 30.11.2026); umgesetzt ist sie nicht. Die Sandbox erreicht keine Kursdaten, und die Websuche findet keine Schlusskurse vom 30.11.2026. Bis dahin gelten die bisherigen Werte (CCB 485.7, ABC 405.3, BOC 353.7, ICBC 350.0).

**Gebraucht:** je Bank der Schlusskurs am 30.11.2026 der A-Aktie (CNY, Shanghai) und der H-Aktie (HKD, Hongkong), dazu USD/CNY und USD/HKD vom selben Tag.

**Aktienzahlen:**

| Bank                 | A-Aktien                     | H-Aktien                   | Total           | Stand und Quelle                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ---------------------------- | -------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ICBC (601398 / 1398) | 269’612’212’539              | 86’794’044’550             | 356’406’257’089 | 06.09.2026: [ICBC-Mitteilung vom 10.09.2026](https://v.icbc.com.cn/userfiles/resources/icbcltd/download/2026/Announcement20260910_1.pdf); Total bestätigt am [29.09.2026](https://v.icbc.com.cn/userfiles/resources/icbcltd/download/2026/Announcement20260929_1.pdf)                                                                               |
| ABC (601288 / 1288)  | 319’244’210’777              | 30’738’823’096             | 349’983’033’873 | Sept. 2026: [ABC-Mitteilung](https://www.abchina.com/en//investor-relations/corporate-announcements/Announcements/202609/W020260910563186813111.pdf); Total auch am 30.06.2026 ([Halbjahresbericht](https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0924/2026092400566.pdf))                                                                 |
| CCB (601939 / 0939)  | nicht belegt (ca. 21.2 Mrd.) | nicht belegt (240.4 Mrd.?) | nicht belegt    | Für 2026 nichts gefunden. Bekannt: Platzierung beim Finanzministerium, abgeschlossen am 24.06.2025, RMB 11.59 Mrd. als Aktienkapital verbucht (Nennwert RMB 1, also rund 11.59 Mrd. neue A-Aktien; [law.asia](https://law.asia/ccb-capital-raise-mof/)). Die Zahlen in Klammern sind Schätzungen aus älteren Geschäftsberichten, nicht nachgeprüft. |
| BOC (601988 / 3988)  | nicht belegt                 | nicht belegt               | nicht belegt    | Für 2026 nichts gefunden. Bekannt: Platzierung beim Finanzministerium über RMB 165 Mrd. im Juni 2025, die Zahl der neuen A-Aktien fehlt. Geschäftsbericht 2025 nennt nur Einzelbestände (Central Huijin 188’791’906’533 A-Aktien).                                                                                                                  |

**Achtung:** ICBC und ABC planen neue A-Aktien-Platzierungen (zusammen rund CNY 260 Mrd., [Yicai](https://www.yicaiglobal.com/news/chinese-banks-icbc-abc-move-closer-to-usd39-billion-share-sales-in-major-state-capital-injection)); ICBC hat sie am 30.10.2026 vorgeschlagen. Die Zahlen können sich also bis zum Stichtag geändert haben. Am genauesten sind die HKEX-Monatsmeldungen für November 2026 («Monthly Return of Equity Issuer on Movements in Securities»): Sie nennen die A- und H-Aktien jeder Bank genau am 30.11.2026.

**Mit der Umsetzung:** Werte und Ränge im Welt-Deck nachziehen; `data:update` muss diese vier Banken nach derselben Methode rechnen oder sperren, statt die uneinheitlichen CSV-Werte zu übernehmen.

## Notizen (gemeldet, nicht geändert)

1. **CCB, `ccb.summary`:** «Zweitgrösste Bank der Welt nach Bilanzsumme» ist überholt. Nach der Rangliste 2026 von S&P Global Market Intelligence (Bilanzsumme Ende 2025) folgen auf ICBC zuerst ABC, dann CCB; CCB ist also die drittgrösste. Quelle: [S&P Global, April 2026](https://www.spglobal.com/market-intelligence/en/news-insights/research/2026/04/the-worlds-largest-banks-by-assets-2026). Vorschlag: «Drittgrösste Bank der Welt nach Bilanzsumme – …».
2. **ICBC, `icbc.summary`:** «(rund USD 7 Bio.)»; S&P nennt USD 7.65 Bio. (Ende 2025). Vorschlag: «(rund USD 7.6 Bio.)». Die Aussage «Grösste Bank der Welt nach Bilanzsumme» stimmt; eine Aussage zur grössten Bank nach Börsenwert steht auf keiner Karte.
3. **OpenAI:** Die OpenAI-Seite belegt die März-Runde (USD 852 Mrd.); die USD 1.25 Bio. stützen sich auf Berichte (SiliconANGLE nach Bloomberg). Laut [Verdict](https://www.verdict.co.uk/openai-secures-11bn-funding/) soll die Runde bis zu USD 20 Mrd. bringen; ursprünglich waren USD 30 Mrd. zu USD 1.4 Bio. geplant.
4. **SSI:** AI Magazine schreibt, Nvidia sei im Juli 2026 dazugekommen; eine Nvidia-Beteiligung meldete Reuters schon im April 2025. Die Karte passt zu beiden; die Partnerschaft selbst gab [NVIDIA am 27.07.2026](https://nvidianews.nvidia.com/news/ilya-sutskevers-safe-superintelligence-inc-and-nvidia-announce-long-term-strategic-partnership) bekannt.
5. **Aussagen, die mit den Kursen kippen können:** `apple.facts[1]` («aktuell die Nummer 1 der Welt»), `tesla.facts[2]` («Über 6× so viel wert wie Toyota», heute 6.5×), `astrazeneca.facts[2]` (AstraZeneca 284.9 und HSBC 284.8 knapp vor Shell 268.9). Heute stimmen sie. Vorschlag für später: solche Vergleiche nach jedem `data:update` automatisch prüfen und im Bericht melden.
6. **Geprüft vom Auftraggeber, unverändert:** die Bewertungen von Databricks, Stripe, Waymo, Anduril, ByteDance, Revolut, Ant Group und Mistral.

## Vorschläge: neue Firmen

Noch keine.

## Offene Fragen an den Auftraggeber

1. Kurse vom 30.11.2026 für ICBC, CCB, ABC und BOC (A und H) samt USD/CNY und USD/HKD, am besten mit den Aktienzahlen aus den HKEX-Monatsmeldungen für November.
2. MSC: «Umsatz nicht publiziert» so lassen oder nur «nicht publiziert»?
3. Notizen 1 und 2 (CCB drittgrösste, ICBC USD 7.6 Bio.): korrigieren?

## Repo-Einstellungen

- **Jetzt:** nichts. Die CI läuft in öffentlichen Repos ohne Einstellung.
- **Ab Phase 5:** Settings → Pages → «Build and deployment» → Source «GitHub Actions». GitHub legt dabei die Umgebung `github-pages` an, die standardmässig nur vom Standard-Branch `main` deployen darf; der Deploy kommt also nach dem Merge.
