# Börsen-Atlas

Lernkarten fürs iPhone zu den grössten Firmen der Schweiz, der USA und der Welt: was sie machen, wie gross sie sind und wo sie in der KI-Kette sitzen. 225 Karten, Wischen ist die Hauptbedienung.

> Lernhilfe, keine Anlageberatung. Börsenwerte Stand <!-- asof -->30.11.2026<!-- /asof -->.

**Status:** im Aufbau, Phase 0 von 6 (siehe [PROGRESS.md](PROGRESS.md)). Ab Phase 5 läuft die App unter <https://hnd7k02.github.io/Aktien-Lernkarten/> und lässt sich auf dem iPhone-Homescreen installieren.

## Entwickeln

Node 24 (`.nvmrc`).

```sh
npm ci
npm run dev      # http://localhost:4321/Aktien-Lernkarten/
npm run check    # Typen, ESLint, Prettier, Unit-Tests mit Coverage
npm run build    # nach dist/
npm run e2e      # Playwright nach dem Build: WebKit iPhone und iPad, Chromium 1440 und 390, mit axe
```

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

## Projektdateien

[CLAUDE.md](CLAUDE.md) (Regeln und Befehle) · [PROGRESS.md](PROGRESS.md) (Stand) · [DECISIONS.md](DECISIONS.md) (Entscheidungen) · [docs/MASTER_PROMPT.md](docs/MASTER_PROMPT.md) (Auftrag)
