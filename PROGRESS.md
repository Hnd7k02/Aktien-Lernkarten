# Fortschritt

Arbeitsbranch: `claude/boersen-atlas-redesign-5411kd`. Auftrag: `docs/MASTER_PROMPT.md`. Arbeitsweise: Phasen; vor jedem Modellwechsel stoppen; nach Phase 1 Stopp für Screenshots und OK.

| Phase | Inhalt                                                                                                                                                         | Modell · Effort  | Status   |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | -------- |
| 0     | Setup: Gerüst und Tooling aus Forward First, CLAUDE/PROGRESS/DECISIONS, Daten-Typen und Tests, CI                                                              | Opus 5.5 · high  | erledigt |
| 1     | Design-System: Tokens, Karte (Vorder- und Rückseite), Grössenbalken, Fortschritt, Navigation, Styleguide-Seite. **Stopp:** Screenshots bei 390 px, OK abwarten | Fable 5.2 · high | offen    |
| 2     | Lernlogik: Runden, Leitner-Boxen, Undo, Filter, Speicher; Unit-Tests                                                                                           | Opus 5.5 · high  | offen    |
| 3     | Karten-Stapel mit Wischen, Flip, Ticker-Zahlen, Marker-Animation                                                                                               | Fable 5.2 · high | offen    |
| 4     | Übrige Modi, Übersicht mit Treemap, KI-Kette                                                                                                                   | Fable 5.2 · high | offen    |
| 5     | PWA, GitHub-Pages-Workflow, README mit Screenshots, Lizenzen                                                                                                   | Opus 5.5 · high  | offen    |
| 6     | Prüfung: `npm run check`, Playwright 390 (WebKit), 820 und 1440 inkl. axe und Wisch-Test, Daten-Konsistenz, Screenshots                                        | Opus 5.5 · xhigh | offen    |

## Nächster Schritt

Phase 1 (Design-System) mit **Claude Fable 5.2, Effort high**. Vor dem Start das Modell wechseln. Am Ende von Phase 1: Screenshots bei 390 px, dann Stopp bis zum OK.

Grundlage für Phase 1: Tokens in `src/styles/tokens.css` (1:1 Forward First), Basis in `src/styles/base.css`, Layout `src/layouts/BaseLayout.astro`, Zahlenformate in `src/lib/format.ts` (`fmtBn`, `fmtUsdBn`, `fmtChfBn`, `fmtFactor`), Daten über `src/lib/data` (`COMPANIES`, `META`, `sizeUsdBn`), Anker in `src/config.ts`. Die Startseite ist nur ein Platzhalter.

## Stand Phase 0 (01.12.2026)

- Eingaben übernommen: `data/` unverändert, `docs/prototype/`, `docs/feedback/` (ohne Bild-Metadaten), `docs/MASTER_PROMPT.md` (D-02).
- Gerüst wie Forward First: Astro 7.4 static mit Basis-Pfad `/Aktien-Lernkarten/`, TypeScript strict, Preact, ESLint, Prettier, Vitest mit Coverage, Playwright mit axe, Fonts selbst gehostet, Tokens 1:1 (D-03 bis D-05). Astro-Telemetrie aus (D-14).
- Daten: Typen, Strukturprüfung und Konsistenzregeln (D-08, D-09); der Datensatz besteht alle Regeln ohne Warnung.
- `npm run data:update` mit Abgleich-Bericht, Sperren und Kandidatenliste (D-10); getestet mit synthetischen CSV-Dateien, noch nie mit einem echten Export (die Sandbox erreicht companiesmarketcap.com nicht). Der erste echte Lauf: `--dry-run --verbose`, dann fehlende Symbole in `DATA_UPDATE.symbols` eintragen.
- Prüfungen: `npm run check` grün (72 Tests, 100 % Zeilen in `src/lib`); `npm run build` grün; Playwright in Chromium 390 und 1440 grün (8 Tests); WebKit läuft in CI.
- CI: `.github/workflows/ci.yml` (D-13).

## Datenbefunde (gemeldet, nicht geändert)

1. **CATL, `catl.facts[1]`:** «grösster IPO jenes Jahres (USD 4.6 Mrd.)» ist überholt. Der grösste Börsengang 2025 war Medline (Nasdaq, Dezember 2025, USD 6.26 Mrd.); CATL war der grösste im ersten Halbjahr (LSEG zählt mit Mehrzuteilung USD 5.3 Mrd.). Quellen: [Invezz, 17.12.2025](https://invezz.com/news/2025/12/17/medlines-6-3b-ipo-tops-global-listings-in-2025-as-us-equity-markets-regain-momentum/), [The Star, 19.12.2025](https://www.thestar.com.my/business/business-news/2025/12/19/medline-soars-41-in-nasdaq-debut). Vorschlag: «Zweitkotierung in Hongkong 2025 – grösster IPO im ersten Halbjahr (USD 4.6 Mrd.).»
2. **MSC, `msc.revenueNote`:** kein Umsatz, sondern ein Marktanteil («rund 21% der weltweiten Container-Kapazität»), und doppelt mit `msc.facts[0]`. Der Auftrag will bei Firmen ohne Bewertung einen Umsatzhinweis (Rolex, Vitol und Trafigura haben einen). Vorschlag: Umsatz mit Quelle nachtragen, oder das Feld in der App «Grössenhinweis» nennen.
3. **MSC, `msc.facts[2]`:** «übergab Ende 2025 das Eigentum»; die Quelle `msc` ist eine Mitteilung vom April 2026. Datum prüfen.
4. **Canva, `canva.valuation.note`:** «Bewertung der Investoren Aug. 2026»; der Titel der Quelle `canva` nennt «markdown (Okt. 2026)». Datum prüfen.
5. **OpenAI, `openai.valuation.note`:** «Finanzierungsrunde März 2026 (USD 122 Mrd.)»; die Quelle `openai` belegt den Mitarbeiter-Tender vom August 2026 zum selben Wert (USD 852 Mrd.). Der Wert passt, Notiz und Quelle nennen aber verschiedene Anlässe. Evtl. eine Quelle für die März-Runde ergänzen.
6. **Ant Group, `ant.valuation`:** Bewertung von 2023 (USD 79 Mrd., «heute eher höher geschätzt»), die älteste im Datensatz. Die Karte zeigt das Datum, also nicht falsch, aber veraltet.
7. **SSI, `ssi.valuation.note`:** «letzte Bewertung (seit 2025)» ohne Monat und Anlass. Für den Marker «mit Datum» fehlt ein konkretes Datum (vermutlich die Runde vom April 2025; Quelle prüfen).
8. **Chinesische Grossbanken:** CCB (485.7) > ABC (405.3) > BOC (353.7) > ICBC (350.0) ist eine ungewöhnliche Reihenfolge; meist ist ICBC die wertvollste. Möglicher Grund: Bei A/H-Doppelkotierung rechnet companiesmarketcap je nach Zeile mit dem A- oder dem H-Kurs. Beim ersten echten `data:update` mit `--verbose` prüfen, welche Zeile zugeordnet wird.
9. **Zahlen in Texten:** 30 Prozentangaben ohne Leerschlag («20%»), die App schreibt «20 %» (de-CH wie Forward First); 6 Zahlen mit geradem Apostroph («100'000») statt ’. Die Texte bleiben, wie sie sind (siehe Frage 1).
10. **Aussagen, die mit den Kursen kippen können:** `apple.facts[1]` («aktuell die Nummer 1 der Welt»), `tesla.facts[2]` («Über 6× so viel wert wie Toyota», heute 6.5×), `astrazeneca.facts[2]` (AstraZeneca 284.9 und HSBC 284.8 knapp vor Shell 268.9). Heute stimmen sie. Vorschlag für später: Solche Vergleiche nach jedem `data:update` automatisch prüfen und im Bericht melden.

## Vorschläge: neue Firmen und veraltete Fakten

Noch keine neuen Firmen. Veraltete Fakten siehe Datenbefund 1.

## Offene Fragen an den Auftraggeber

1. Darf die App Zahlen in den Texten beim Anzeigen typografisch angleichen (geschütztes Leerzeichen vor %, ’ statt ')? Die Wörter bleiben gleich, nur die Zeichen ändern sich.
2. Datenbefunde 1 bis 7: Texte in `data/` anpassen (du oder ich mit deinem OK)?

## Repo-Einstellungen

- **Jetzt:** nichts. Die CI läuft in öffentlichen Repos ohne Einstellung.
- **Ab Phase 5:** Settings → Pages → «Build and deployment» → Source «GitHub Actions». GitHub legt dabei die Umgebung `github-pages` an, die standardmässig nur vom Standard-Branch `main` deployen darf; der Deploy kommt also nach dem Merge.
